import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Moon, Sun, Sunrise, Volume2, VolumeX } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeMode } from '../../types/editorial';
import { cn } from '../../utils/cn';
import { readStorageItem, writeStorageItem } from '../../utils/storage';

const SOUND_KEY = 'tls_mood_sound';
const MOODS: readonly ThemeMode[] = ['light', 'sunset', 'dark'];

const MOOD_META: Record<
  ThemeMode,
  { label: string; ariaLabel: string; pitchHz: number }
> = {
  light: {
    label: 'Terang',
    ariaLabel: 'Aktifkan mode terang (Siang)',
    pitchHz: 620,
  },
  sunset: {
    label: 'Senja',
    ariaLabel: 'Aktifkan mode senja (Twilight)',
    pitchHz: 460,
  },
  dark: {
    label: 'Gelap',
    ariaLabel: 'Aktifkan mode gelap (Malam)',
    pitchHz: 320,
  },
};

function playMoodClick(pitchHz: number): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitchHz, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(pitchHz * 1.18, ctx.currentTime + 0.055);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.095);
    osc.onended = () => {
      void ctx.close().catch(() => {});
    };
  } catch {
    // Ignore autoplay/Web Audio restrictions gracefully
  }
}

export interface ThemeMoodToggleProps {
  compact?: boolean;
  showSoundToggle?: boolean;
  className?: string;
}

/**
 * 3-Way Day / Sunset / Night Animated Mood Toggle (Video 1)
 * paired with Toggle Squash thumb physics (Video 2 #01).
 */
export function ThemeMoodToggle({
  compact = false,
  showSoundToggle = false,
  className,
}: ThemeMoodToggleProps) {
  const { theme, setTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const [soundOn, setSoundOn] = useState<boolean>(
    () => readStorageItem(SOUND_KEY) === 'on',
  );
  const [squashDir, setSquashDir] = useState<'none' | 'stretch'>('none');
  const stopRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const squashTimerRef = useRef<number | null>(null);

  const activeIndex = Math.max(0, MOODS.indexOf(theme));

  useEffect(() => {
    return () => {
      if (squashTimerRef.current !== null) {
        window.clearTimeout(squashTimerRef.current);
      }
    };
  }, []);

  const triggerSquash = useCallback(() => {
    if (reducedMotion) return;
    setSquashDir('stretch');
    if (squashTimerRef.current !== null) {
      window.clearTimeout(squashTimerRef.current);
    }
    squashTimerRef.current = window.setTimeout(() => {
      setSquashDir('none');
      squashTimerRef.current = null;
    }, 240);
  }, [reducedMotion]);

  const selectMood = useCallback(
    (nextMood: ThemeMode, focusBtn = false) => {
      if (nextMood !== theme) {
        triggerSquash();
        setTheme(nextMood);
        if (soundOn) {
          playMoodClick(MOOD_META[nextMood].pitchHz);
        }
      }
      if (focusBtn) {
        const idx = MOODS.indexOf(nextMood);
        stopRefs.current[idx]?.focus();
      }
    },
    [setTheme, soundOn, theme, triggerSquash],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const i = MOODS.indexOf(theme);
    const keyMap: Record<string, number> = {
      ArrowRight: i + 1,
      ArrowDown: i + 1,
      ArrowLeft: i - 1,
      ArrowUp: i - 1,
      Home: 0,
      End: MOODS.length - 1,
    };
    const rawNext = keyMap[event.key];
    if (rawNext === undefined) return;
    event.preventDefault();
    const wrapped = (rawNext + MOODS.length) % MOODS.length;
    const nextMood = MOODS[wrapped];
    if (nextMood) {
      selectMood(nextMood, true);
    }
  };

  const toggleSound = () => {
    setSoundOn((prev) => {
      const next = !prev;
      writeStorageItem(SOUND_KEY, next ? 'on' : 'off');
      if (next) {
        playMoodClick(540);
      }
      return next;
    });
  };

  return (
    <div className={cn('inline-flex items-center gap-1.5', className)}>
      <div
        role="radiogroup"
        aria-label="Pilih suasana tema"
        data-mood={theme}
        onKeyDown={handleKeyDown}
        className={cn(
          'tls-mood-track relative inline-grid grid-cols-3 items-center rounded-full border p-0.5 select-none',
          compact ? 'h-[32px] w-[98px]' : 'h-[38px] w-[124px]',
        )}
      >
        <span
          aria-hidden="true"
          data-squash={squashDir}
          style={{
            transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
          }}
          className="tls-mood-thumb pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-full"
        />

        {MOODS.map((mood, idx) => {
          const isActive = mood === theme;
          const Icon =
            mood === 'light' ? Sun : mood === 'sunset' ? Sunrise : Moon;
          return (
            <button
              key={mood}
              ref={(el) => {
                stopRefs.current[idx] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isActive}
              aria-label={MOOD_META[mood].ariaLabel}
              tabIndex={isActive ? 0 : -1}
              data-tooltip={`Mode ${MOOD_META[mood].label}`}
              data-tooltip-placement="bottom"
              onClick={() => selectMood(mood, false)}
              className={cn(
                'relative z-10 inline-flex h-full w-full items-center justify-center rounded-full cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EEFF73]',
                isActive
                  ? mood === 'light'
                    ? 'text-[#E06D1F]'
                    : mood === 'sunset'
                      ? 'text-[#FFB37A]'
                      : 'text-[#F5F3FF]'
                  : theme === 'light'
                    ? 'text-[#4B4478]/75 hover:text-[#2D2561]'
                    : 'text-white/55 hover:text-white/90',
              )}
            >
              <Icon
                className={cn(
                  compact ? 'w-3.5 h-3.5' : 'w-4 h-4',
                  'transition-transform duration-300',
                  isActive && 'scale-110',
                )}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      {showSoundToggle && (
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={soundOn}
          aria-label={soundOn ? 'Matikan suara tombol tema' : 'Nyalakan suara tombol tema'}
          data-tooltip={soundOn ? 'Suara aktif' : 'Suara nonaktif'}
          data-tooltip-placement="bottom"
          className="tls-pressable cursor-pointer hidden md:inline-flex items-center justify-center w-7 h-7 rounded-full border border-white/15 bg-[#141418] text-white/70 hover:text-[#EEFF73] hover:border-[#EEFF73]/60"
        >
          {soundOn ? (
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
}
