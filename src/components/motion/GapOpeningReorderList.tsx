import {
  useLayoutEffect,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

export interface GapOpeningReorderListProps<T extends { id: string }> {
  items: readonly T[];
  onReorder: (nextIds: string[]) => void;
  renderItem: (
    item: T,
    options: {
      index: number;
      isDragging: boolean;
      isDropTarget: boolean;
      dragHandleProps: {
        draggable: boolean;
        onDragStart: (event: DragEvent<HTMLElement>) => void;
        onDragEnd: () => void;
      };
    },
  ) => ReactNode;
  className?: string;
  itemClassName?: string;
  /** Accessible label describing the sortable collection. */
  ariaLabel?: string;
}

/**
 * 9. Gap-Opening Reorder:
 * Drag-and-drop sortable grid/list using FLIP layout transitions so sibling
 * items smoothly slide aside to open an empty gap before dropping.
 * Also supports Alt+ArrowUp / Alt+ArrowDown keyboard reordering.
 */
export function GapOpeningReorderList<T extends { id: string }>({
  items,
  onReorder,
  renderItem,
  className,
  itemClassName,
  ariaLabel = 'Daftar yang dapat diurutkan ulang',
}: GapOpeningReorderListProps<T>) {
  const reducedMotion = useReducedMotion();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [previewOrder, setPreviewOrder] = useState<string[] | null>(null);

  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());

  const effectiveItems = (() => {
    if (!previewOrder) return items;
    const byId = new Map(items.map((item) => [item.id, item]));
    const ordered: T[] = [];
    for (const id of previewOrder) {
      const found = byId.get(id);
      if (found) ordered.push(found);
    }
    for (const item of items) {
      if (!previewOrder.includes(item.id)) ordered.push(item);
    }
    return ordered;
  })();

  const captureRects = () => {
    const map = new Map<string, DOMRect>();
    for (const [id, el] of itemRefs.current.entries()) {
      map.set(id, el.getBoundingClientRect());
    }
    prevRectsRef.current = map;
  };

  useLayoutEffect(() => {
    if (reducedMotion || prevRectsRef.current.size === 0) return;

    const prevRects = prevRectsRef.current;
    prevRectsRef.current = new Map();

    for (const [id, el] of itemRefs.current.entries()) {
      if (id === draggingId) continue;
      const oldRect = prevRects.get(id);
      if (!oldRect) continue;
      const newRect = el.getBoundingClientRect();
      const dx = oldRect.left - newRect.left;
      const dy = oldRect.top - newRect.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;

      if (typeof el.animate === 'function') {
        el.animate(
          [
            { transform: `translate3d(${dx}px, ${dy}px, 0)` },
            { transform: 'translate3d(0, 0, 0)' },
          ],
          {
            duration: 280,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          },
        );
      }
    }
  }, [previewOrder, items, draggingId, reducedMotion]);

  const computeReorderedIds = (sourceId: string, targetId: string): string[] => {
    const currentIds = (previewOrder ?? items.map((i) => i.id)).filter((id) =>
      items.some((item) => item.id === id),
    );
    const fromIndex = currentIds.indexOf(sourceId);
    const toIndex = currentIds.indexOf(targetId);
    if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) {
      return currentIds;
    }
    const next = [...currentIds];
    const [moved] = next.splice(fromIndex, 1);
    if (!moved) return currentIds;
    next.splice(toIndex, 0, moved);
    return next;
  };

  const handleDragStart = (id: string, event: DragEvent<HTMLElement>) => {
    captureRects();
    setDraggingId(id);
    setOverId(id);
    setPreviewOrder(items.map((item) => item.id));
    event.dataTransfer.effectAllowed = 'move';
    try {
      event.dataTransfer.setData('text/plain', id);
    } catch {
      // Ignore synthetic events
    }
  };

  const handleDragOverItem = (targetId: string, event: DragEvent<HTMLDivElement>) => {
    if (!draggingId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (targetId === draggingId || targetId === overId) return;

    captureRects();
    setOverId(targetId);
    setPreviewOrder(computeReorderedIds(draggingId, targetId));
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (draggingId && previewOrder) {
      onReorder(previewOrder);
    }
    setDraggingId(null);
    setOverId(null);
    setPreviewOrder(null);
  };

  const handleDragEnd = () => {
    if (draggingId && previewOrder) {
      onReorder(previewOrder);
    }
    setDraggingId(null);
    setOverId(null);
    setPreviewOrder(null);
  };

  const handleKeyDown = (id: string, index: number, event: KeyboardEvent<HTMLDivElement>) => {
    if (!event.altKey) return;
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown' && event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }
    event.preventDefault();
    const delta = event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 1;
    const targetIndex = Math.max(0, Math.min(items.length - 1, index + delta));
    if (targetIndex === index) return;

    captureRects();
    const currentIds = items.map((item) => item.id);
    const [moved] = currentIds.splice(index, 1);
    if (!moved) return;
    currentIds.splice(targetIndex, 0, moved);
    onReorder(currentIds);
  };

  return (
    <div
      role="list"
      aria-label={ariaLabel}
      onDragOver={(event) => {
        if (draggingId) event.preventDefault();
      }}
      onDrop={handleDrop}
      className={className}
    >
      {effectiveItems.map((item, index) => {
        const isDragging = draggingId === item.id;
        const isDropTarget = Boolean(draggingId && overId === item.id && !isDragging);

        return (
          <div
            key={item.id}
            ref={(el) => {
              if (el) itemRefs.current.set(item.id, el);
              else itemRefs.current.delete(item.id);
            }}
            role="listitem"
            data-dragging={isDragging ? 'true' : 'false'}
            data-drop-target={isDropTarget ? 'true' : 'false'}
            onDragOver={(event) => handleDragOverItem(item.id, event)}
            onKeyDown={(event) => handleKeyDown(item.id, index, event)}
            className={cn(
              'tls-reorder-item relative min-w-0 rounded-2xl',
              isDragging && 'ring-2 ring-[#5D2BFF] dark:ring-[#EEFF73] scale-[0.98]',
              isDropTarget && 'ring-2 ring-dashed ring-[#5D2BFF]/60 dark:ring-[#EEFF73]/60',
              itemClassName,
            )}
          >
            {renderItem(item, {
              index,
              isDragging,
              isDropTarget,
              dragHandleProps: {
                draggable: true,
                onDragStart: (event) => handleDragStart(item.id, event),
                onDragEnd: handleDragEnd,
              },
            })}
          </div>
        );
      })}
    </div>
  );
}
