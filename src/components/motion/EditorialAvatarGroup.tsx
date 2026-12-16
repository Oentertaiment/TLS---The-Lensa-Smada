import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../data/navigation';
import { editorialService } from '../../services/editorialService';
import type { EditorialMember } from '../../types/editorial';
import { cn } from '../../utils/cn';

export interface EditorialAvatarGroupProps {
  tone?: 'dark' | 'light';
  maxCount?: number;
  members?: readonly EditorialMember[];
  className?: string;
}

export function EditorialAvatarGroup({
  tone = 'dark',
  maxCount = 5,
  members: providedMembers,
  className,
}: EditorialAvatarGroupProps) {
  const [fetchedMembers, setFetchedMembers] = useState<EditorialMember[]>([]);

  useEffect(() => {
    if (providedMembers !== undefined) {
      return;
    }
    const controller = new AbortController();
    let active = true;
    editorialService
      .fetchEditorialTeam(undefined, controller.signal)
      .then((list) => {
        if (active) setFetchedMembers(list);
      })
      .catch(() => {
        if (active) setFetchedMembers(editorialService.getEditorialTeam());
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [providedMembers]);

  const members = (providedMembers ?? fetchedMembers).slice(0, maxCount);

  return (
    <div
      data-avatar-group="true"
      className={cn('inline-flex items-center gap-3 min-w-0', className)}
    >
      <div className="group/avatars flex items-center -space-x-2.5 hover:space-x-1 transition-all duration-300">
        {members.map((member) => (
          <Link
            key={member.id}
            to={ROUTES.TIM_REDAKSI}
            aria-label={`${member.name} — ${member.role}`}
            className={cn(
              'group/avatar relative block w-9 h-9 rounded-full border-2 overflow-visible shrink-0 transition-transform duration-200 hover:-translate-y-1.5 hover:scale-110 hover:z-20 focus-visible:z-20',
              tone === 'dark'
                ? 'border-[#0A0A0C] hover:border-[#EEFF73] bg-[#141418]'
                : 'border-[#FFFFFF] dark:border-[#0A0A0C] hover:border-[#5D2BFF] dark:hover:border-[#EEFF73] bg-[#F4F4F6]',
            )}
          >
            <img
              src={member.photoUrl}
              alt={member.photoAlt}
              width={64}
              height={64}
              className="w-full h-full object-cover rounded-full"
            />
            <span
              role="tooltip"
              className="pointer-events-none opacity-0 translate-y-1 group-hover/avatar:opacity-100 group-hover/avatar:translate-y-0 group-focus-visible/avatar:opacity-100 group-focus-visible/avatar:translate-y-0 transition-all duration-150 absolute left-1/2 -translate-x-1/2 -top-9 whitespace-nowrap px-2.5 py-1 rounded-full bg-[#0A0A0C] text-[#EEFF73] border border-white/20 text-[10px] font-black uppercase tracking-wider shadow-lg z-30"
            >
              {member.name}
            </span>
          </Link>
        ))}
      </div>

      <Link
        to={ROUTES.TIM_REDAKSI}
        className={cn(
          'text-[11px] font-extrabold uppercase tracking-wider hover:underline underline-offset-4 whitespace-nowrap',
          tone === 'dark'
            ? 'text-white/85 hover:text-[#EEFF73]'
            : 'text-[#5C5C66] dark:text-[#A1A1AA] hover:text-[#5D2BFF] dark:hover:text-[#EEFF73]',
        )}
      >
        Tim Redaksi TLS
      </Link>
    </div>
  );
}
