import { UserCircle2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ActivePage } from '../types/booking';
import { t } from '../utils/i18n';

interface NavbarProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
}

export function Navbar({ activePage, onNavigate }: NavbarProps) {
  const { currentUser, language } = useStore();
  const isAdmin = currentUser?.role === 'admin';

  const linkClass = (page: ActivePage) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
      activePage === page
        ? 'text-slate-900 border-slate-900'
        : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('events')}
          className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0 cursor-pointer"
        >
          Stagepass
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => onNavigate('events')}
            className={linkClass('events')}
          >
            {t(language, 'navEvents')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('bookings')}
            className={linkClass('bookings')}
          >
            {t(language, 'navBookings')}
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className={linkClass('admin')}
            >
              {t(language, 'navAdmin')}
            </button>
          )}
        </nav>

        {/* Zone 3: Primary Profile action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            aria-label="Open profile and account menu"
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'profile'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <UserCircle2 className="w-4 h-4" />
            <span>{currentUser ? currentUser.name.split(' ')[0] : t(language, 'navProfile')}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
