import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronRight,
  MapPin,
  QrCode,
  ShieldAlert,
  Ticket,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useStore } from '../context/StoreContext';
import { Booking } from '../types/booking';
import { formatEventDate, formatMoney, t } from '../utils/i18n';
import { ConfirmDialog } from './ConfirmDialog';

interface MyBookingsViewProps {
  onBack: () => void;
  onExploreEvents: () => void;
}

export function MyBookingsView({ onBack, onExploreEvents }: MyBookingsViewProps) {
  const { currentUser, bookings, events, currency, language, cancelBooking } = useStore();
  const [statusFilter, setStatusFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all');
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [scanVerification, setScanVerification] = useState<string | null>(null);
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const userBookings = useMemo(() => {
    if (!currentUser) return [];
    return bookings
      .filter((b) => b.userId === currentUser.id)
      .filter((b) => statusFilter === 'all' || b.status === statusFilter);
  }, [bookings, currentUser, statusFilter]);

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.id === selectedBookingId) || null,
    [bookings, selectedBookingId]
  );

  const qrPayload = useMemo(() => {
    if (!selectedBooking || !currentUser) return '';
    const seats = selectedBooking.seatIds?.join(',') || `${selectedBooking.ticketCount}-SEATS`;
    return [
      'STAGEPASS-VERIFY',
      `REF:${selectedBooking.id}`,
      `EVENT:${selectedBooking.eventCode}`,
      `HOLDER:${currentUser.name}`,
      `SEATS:${seats}`,
      `QTY:${selectedBooking.ticketCount}`,
      `STATUS:${selectedBooking.status.toUpperCase()}`,
    ].join('|');
  }, [selectedBooking, currentUser]);

  useEffect(() => {
    let active = true;
    if (!qrPayload) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(qrPayload, {
      width: 220,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [qrPayload]);

  const handleConfirmCancel = () => {
    if (!bookingToCancel) return;
    const res = cancelBooking(bookingToCancel.id);
    setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
    setBookingToCancel(null);
    setScanVerification(null);
  };

  // Detail View for a single clicked booking + Scannable Volunteer QR Code
  if (selectedBooking) {
    const linkedEvent = events.find((e) => e.id === selectedBooking.eventId);
    const eventTime = linkedEvent ? linkedEvent.dateTime : selectedBooking.eventDateTime;
    const isUpcoming = new Date(eventTime).getTime() > Date.now();
    const canCancel = selectedBooking.status === 'confirmed' && isUpcoming;

    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setSelectedBookingId(null);
              setScanVerification(null);
              setFeedback(null);
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 -ml-2.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t(language, 'back')}</span>
          </button>
          <span className="text-xs font-mono-tabular text-slate-500">
            Pass Ref: {selectedBooking.id}
          </span>
        </div>

        {feedback && (
          <div
            role="alert"
            className={`p-3.5 rounded-xl border text-sm font-medium ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
          {/* Left: Event & Ticket Details */}
          <div className="md:col-span-7 p-6 sm:p-8 space-y-6 border-b md:border-b-0 md:border-r border-slate-200">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                <span>{selectedBooking.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{selectedBooking.eventCode}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    selectedBooking.status === 'confirmed'
                      ? 'text-emerald-700 font-semibold'
                      : 'text-red-700 font-semibold'
                  }
                >
                  {selectedBooking.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
                </span>
              </div>

              <h1 className="text-2xl font-bold text-slate-900 font-display">
                {selectedBooking.eventName}
              </h1>
            </div>

            <div className="space-y-2.5 text-sm text-slate-700">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="font-mono-tabular">{formatEventDate(eventTime, language)}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{selectedBooking.venue}</span>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Ticket Holder</span>
                <span className="font-semibold text-slate-900">{currentUser?.name}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Seats Reserved</span>
                <span className="font-mono-tabular font-semibold text-slate-900 text-right">
                  {selectedBooking.seatSummary ||
                    selectedBooking.seatIds?.join(', ') ||
                    `${selectedBooking.ticketCount} ticket(s)`}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Quantity</span>
                <span className="font-mono-tabular text-slate-900">
                  {selectedBooking.ticketCount} ticket(s)
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Payment Method</span>
                <span className="text-slate-900">{selectedBooking.paymentDetail}</span>
              </div>
              {selectedBooking.couponCode && (
                <div className="flex justify-between gap-4 text-emerald-700">
                  <span>Promo Coupon ({selectedBooking.couponCode})</span>
                  <span className="font-mono-tabular">
                    -{formatMoney(selectedBooking.discountAmount, currency)}
                  </span>
                </div>
              )}
              {selectedBooking.cardOfferCode && (selectedBooking.cardOfferDiscount || 0) > 0 && (
                <div className="flex justify-between gap-4 text-emerald-700">
                  <span>Card Offer ({selectedBooking.cardOfferCode})</span>
                  <span className="font-mono-tabular">
                    -{formatMoney(selectedBooking.cardOfferDiscount || 0, currency)}
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-100 flex justify-between font-bold text-slate-900">
                <span>Total Paid</span>
                <span className="font-mono-tabular">
                  {formatMoney(selectedBooking.totalPrice, currency)}
                </span>
              </div>
            </div>

            {canCancel && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setBookingToCancel(selectedBooking)}
                  className="px-4 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl transition-colors cursor-pointer"
                >
                  {t(language, 'cancelBooking')}
                </button>
              </div>
            )}
          </div>

          {/* Right: Volunteer Scannable QR Code */}
          <div className="md:col-span-5 p-6 sm:p-8 bg-slate-50/80 flex flex-col items-center justify-center text-center space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Venue Entry Pass
              </p>
              <h2 className="text-base font-bold text-slate-900 font-display">
                Volunteer Scan QR Code
              </h2>
            </div>

            <div className="p-3 bg-white border border-slate-200 rounded-2xl shadow-xs">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR pass for ${selectedBooking.eventName}`}
                  className="w-44 h-44 block"
                />
              ) : (
                <div className="w-44 h-44 flex items-center justify-center text-slate-400">
                  <QrCode className="w-12 h-12" />
                </div>
              )}
            </div>

            <p className="text-xs text-slate-600 max-w-xs leading-relaxed">
              Venue volunteers can scan this QR code at the gate to verify seat numbers and booking
              status instantly.
            </p>

            <button
              type="button"
              onClick={() => {
                if (selectedBooking.status === 'confirmed' && isUpcoming) {
                  setScanVerification(
                    `VALID PASS · Admit ${selectedBooking.ticketCount} guest(s) (${
                      selectedBooking.seatIds?.join(', ') || 'General'
                    }) for ${selectedBooking.eventCode}.`
                  );
                } else {
                  setScanVerification(
                    `INVALID ENTRY · Booking status is ${selectedBooking.status.toUpperCase()}.`
                  );
                }
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer"
            >
              Verify QR at Volunteer Gate
            </button>

            {scanVerification && (
              <div
                className={`w-full p-3 rounded-xl border text-xs font-semibold flex items-start gap-2 text-left ${
                  selectedBooking.status === 'confirmed' && isUpcoming
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {selectedBooking.status === 'confirmed' && isUpcoming ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{scanVerification}</span>
              </div>
            )}
          </div>
        </div>

        <ConfirmDialog
          open={Boolean(bookingToCancel)}
          title="Cancel Booking?"
          message={
            bookingToCancel
              ? `Are you sure you want to cancel ${bookingToCancel.ticketCount} ticket(s) for "${bookingToCancel.eventName}"? Released seats will return to public availability.`
              : ''
          }
          confirmLabel="Yes, Cancel Booking"
          cancelLabel="No, Keep Tickets"
          danger
          onConfirm={handleConfirmCancel}
          onCancel={() => setBookingToCancel(null)}
        />
      </main>
    );
  }

  // Default My Bookings List: Displays Booked Event Name Only (Clickable)
  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 -ml-2.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t(language, 'back')}</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
            {t(language, 'myBookingsTitle')}
          </h1>
          <p className="text-sm text-slate-600">
            Click any booked event below to view pass details and your venue check-in QR code.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-end">
          {(['all', 'confirmed', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          role="alert"
          className={`p-3.5 rounded-xl border text-sm font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {userBookings.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-4">
          <Ticket className="w-9 h-9 text-slate-400 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 font-display">No bookings found</h2>
            <p className="text-sm text-slate-500">
              Reserve tickets from the upcoming events catalog to view your passes here.
            </p>
          </div>
          <button
            type="button"
            onClick={onExploreEvents}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer"
          >
            {t(language, 'exploreEvents')}
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-200 overflow-hidden">
          {userBookings.map((booking) => (
            <button
              key={booking.id}
              type="button"
              onClick={() => {
                setSelectedBookingId(booking.id);
                setScanVerification(null);
              }}
              className="w-full px-6 py-5 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors text-left cursor-pointer"
            >
              <span className="text-base sm:text-lg font-bold text-slate-900 font-display">
                {booking.eventName}
              </span>
              <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
