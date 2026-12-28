import { formatIndonesianDate } from '../../utils/date';
import { SearchExpand } from '../motion/SearchExpand';
import { ThemeMoodToggle } from '../motion/ThemeMoodToggle';
import { PageContainer } from './PageContainer';

function formatLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function TopInfoBar() {
  const now = new Date();
  const todayLabel = formatIndonesianDate(now);
  const localIsoDate = formatLocalIsoDate(now);

  return (
    <div className="bg-[#0A0A0C] text-[#FFFFFF] border-b border-white/10 pt-[env(safe-area-inset-top,0px)]">
      <PageContainer>
        <div className="py-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[11px]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
            <time
              dateTime={localIsoDate}
              className="text-[#A1A1AA] font-semibold uppercase tracking-wider tabular-nums"
            >
              {todayLabel}
            </time>
            <span className="text-[#EEFF73]" aria-hidden="true">
              •
            </span>
            <span className="font-bold uppercase tracking-wider text-[#FFFFFF]">
              Official Student Journalism Media.
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SearchExpand enableHotkey />
            <ThemeMoodToggle compact showSoundToggle />
          </div>
        </div>
      </PageContainer>
    </div>
  );
}
