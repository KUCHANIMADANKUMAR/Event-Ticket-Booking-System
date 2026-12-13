import { useState } from 'react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AuthView } from './components/AuthView';
import { BookingModal } from './components/BookingModal';
import { EventsView } from './components/EventsView';
import { MyBookingsView } from './components/MyBookingsView';
import { Navbar } from './components/Navbar';
import { ProfileView } from './components/ProfileView';
import { StoreProvider, useStore } from './context/StoreContext';
import { ActivePage, EventItem } from './types/booking';

function AppShell() {
  const { currentUser } = useStore();
  const [activePage, setActivePage] = useState<ActivePage>('events');
  const [pageHistory, setPageHistory] = useState<ActivePage[]>([]);
  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);

  const navigateTo = (nextPage: ActivePage) => {
    if (nextPage === activePage) return;
    setPageHistory((prev) => [...prev, activePage]);
    setActivePage(nextPage);
  };

  const goBack = () => {
    if (pageHistory.length > 0) {
      const prevPage = pageHistory[pageHistory.length - 1];
      setPageHistory((prev) => prev.slice(0, -1));
      setActivePage(prevPage);
    } else {
      setActivePage('events');
    }
  };

  // Auth-first gate: Register -> Sign In -> Home Events
  if (!currentUser || currentUser.needsPasswordSetup) {
    return (
      <AuthView
        initialMode="register"
        onAuthenticated={() => {
          setPageHistory([]);
          setActivePage('events');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-slate-900">
      <Navbar activePage={activePage} onNavigate={navigateTo} />

      <div className="flex-1">
        {activePage === 'events' && (
          <EventsView onSelectEventForBooking={(ev) => setBookingEvent(ev)} />
        )}
        {activePage === 'bookings' && (
          <MyBookingsView
            onBack={goBack}
            onExploreEvents={() => navigateTo('events')}
          />
        )}
        {activePage === 'profile' && (
          <ProfileView onBack={goBack} onNavigate={navigateTo} />
        )}
        {activePage === 'admin' && <AdminDashboardView onBack={goBack} />}
      </div>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>Stagepass Event Box Office</span>
          <span>Reserved seating · Instant digital passes</span>
        </div>
      </footer>

      {bookingEvent && (
        <BookingModal
          key={bookingEvent.id}
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
          onViewBookings={() => {
            setBookingEvent(null);
            navigateTo('bookings');
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
