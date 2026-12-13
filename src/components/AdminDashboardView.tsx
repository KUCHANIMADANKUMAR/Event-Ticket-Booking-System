import { useState } from 'react';
import { ArrowLeft, Edit3, Plus, PlusCircle, Trash2, X } from 'lucide-react';
import { CreateEventInput, useStore } from '../context/StoreContext';
import { EventCategory, EventItem } from '../types/booking';
import { formatEventDate, formatMoney, t } from '../utils/i18n';
import { ConfirmDialog } from './ConfirmDialog';

interface AdminDashboardViewProps {
  onBack: () => void;
}

const CATEGORIES: EventCategory[] = ['Concert', 'Conference', 'Sports', 'Theatre'];

function toLocalInputValue(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function AdminDashboardView({ onBack }: AdminDashboardViewProps) {
  const {
    currentUser,
    events,
    bookings,
    currency,
    language,
    createEvent,
    updateEvent,
    deleteEvent,
    addSeats,
  } = useStore();

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState<EventCategory>('Concert');
  const [dateTime, setDateTime] = useState('');
  const [price, setPrice] = useState('1500');
  const [availableSeats, setAvailableSeats] = useState('100');
  const [description, setDescription] = useState('');

  const [seatTargetEvent, setSeatTargetEvent] = useState<EventItem | null>(null);
  const [extraSeatsInput, setExtraSeatsInput] = useState('25');

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    danger?: boolean;
    action: () => void;
  } | null>(null);

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <main className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t(language, 'back')}</span>
          </button>
          <p className="text-base font-semibold text-red-700">
            Administrator privileges are required to view this console.
          </p>
        </div>
      </main>
    );
  }

  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const totalRevenue = confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0);
  const totalSeatsLeft = events.reduce((sum, e) => sum + e.availableSeats, 0);

  const openCreateModal = () => {
    setEditingEvent(null);
    setCode('');
    setName('');
    setVenue('');
    setCategory('Concert');
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 10);
    nextWeek.setHours(19, 0, 0, 0);
    setDateTime(toLocalInputValue(nextWeek.toISOString()));
    setPrice('1500');
    setAvailableSeats('100');
    setDescription('');
    setFormOpen(true);
  };

  const openEditModal = (ev: EventItem) => {
    setEditingEvent(ev);
    setCode(ev.code);
    setName(ev.name);
    setVenue(ev.venue);
    setCategory(ev.category);
    setDateTime(toLocalInputValue(ev.dateTime));
    setPrice(String(ev.price));
    setAvailableSeats(String(ev.availableSeats));
    setDescription(ev.description || '');
    setFormOpen(true);
  };

  const handleEventFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: CreateEventInput = {
      code,
      name,
      venue,
      category,
      dateTime: new Date(dateTime).toISOString(),
      price: Number(price),
      availableSeats: Number(availableSeats),
      description,
    };

    if (editingEvent) {
      setPendingConfirm({
        title: 'Confirm Event Update?',
        message: `Apply these edits to "${editingEvent.name}" (${payload.code.toUpperCase()})?`,
        confirmLabel: 'Yes, Save Changes',
        action: () => {
          const res = updateEvent(editingEvent.id, payload);
          setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
          if (res.ok) setFormOpen(false);
        },
      });
    } else {
      setPendingConfirm({
        title: 'Create New Event?',
        message: `Publish "${payload.name}" (${payload.code.toUpperCase()}) to the live catalog with ${payload.availableSeats} seats?`,
        confirmLabel: 'Yes, Create Event',
        action: () => {
          const res = createEvent(payload);
          setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
          if (res.ok) setFormOpen(false);
        },
      });
    }
  };

  const handleAddSeatsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!seatTargetEvent) return;
    const count = Number(extraSeatsInput);
    setPendingConfirm({
      title: 'Confirm Adding Seats?',
      message: `Add ${count} seat(s) to "${seatTargetEvent.name}"?`,
      confirmLabel: 'Yes, Add Seats',
      action: () => {
        const res = addSeats(seatTargetEvent.id, count);
        setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
        if (res.ok) setSeatTargetEvent(null);
      },
    });
  };

  const requestDeleteEvent = (ev: EventItem) => {
    setPendingConfirm({
      title: 'Delete Event?',
      message: `Are you sure you want to permanently delete "${ev.name}" (${ev.code})?`,
      confirmLabel: 'Yes, Delete Event',
      danger: true,
      action: () => {
        const res = deleteEvent(ev.id);
        setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
      },
    });
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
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
            Event Management Console
          </h1>
          <p className="text-sm text-slate-600">
            Create upcoming events, adjust ticket inventory, or update venue schedules.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer self-start sm:self-end whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add Event</span>
        </button>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500">Published Events</p>
          <p className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
            {events.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500">Remaining Inventory</p>
          <p className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
            {totalSeatsLeft} seats
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500">Confirmed Revenue</p>
          <p className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
            {formatMoney(totalRevenue, currency)}
          </p>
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

      {/* High-Density Events Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-4">Code</th>
                <th className="py-3.5 px-4">Event & Venue</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Date & Time</th>
                <th className="py-3.5 px-4 text-right">Price</th>
                <th className="py-3.5 px-4 text-right">Seats</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50/60">
                  <td className="py-3.5 px-4 font-mono-tabular text-xs font-semibold text-slate-700 whitespace-nowrap">
                    {ev.code}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900">{ev.name}</div>
                    <div className="text-xs text-slate-500">{ev.venue}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {ev.category}
                  </td>
                  <td className="py-3.5 px-4 font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
                    {formatEventDate(ev.dateTime, language)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                    {formatMoney(ev.price, currency)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-tabular text-slate-700 whitespace-nowrap">
                    {ev.availableSeats} / {ev.totalSeats}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSeatTargetEvent(ev);
                          setExtraSeatsInput('25');
                        }}
                        title="Add Seats"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Seats</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(ev)}
                        title="Edit Event"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => requestDeleteEvent(ev)}
                        title="Delete Event"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Event Modal with Back (<-) Button */}
      {formOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 px-2 py-1 -ml-2 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <span className="text-sm font-bold text-slate-900 font-display">
                {editingEvent ? 'Edit Event' : 'Create New Event'}
              </span>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close"
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEventFormSubmit} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Event Code
                  </label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="CON-2026-09"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-mono-tabular uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as EventCategory)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Event Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Acoustic Evening Live"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Venue</label>
                <input
                  type="text"
                  required
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="Grand Opera House, Mumbai"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Date & Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-mono-tabular"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ticket Price (INR)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Available Seats
                  </label>
                  <input
                    type="number"
                    min={editingEvent ? '0' : '1'}
                    required
                    value={availableSeats}
                    onChange={(e) => setAvailableSeats(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-mono-tabular"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  {editingEvent ? 'Review & Save' : 'Review & Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Seats Modal with Back (<-) Button */}
      {seatTargetEvent && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSeatTargetEvent(null)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 px-2 py-1 -ml-2 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <span className="text-xs font-mono-tabular text-slate-500">
                {seatTargetEvent.code}
              </span>
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 font-display">Add Seats</h3>
              <p className="text-xs text-slate-500 mt-0.5">{seatTargetEvent.name}</p>
            </div>

            <form onSubmit={handleAddSeatsSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Additional Seats to Release
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={extraSeatsInput}
                  onChange={(e) => setExtraSeatsInput(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-mono-tabular"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSeatTargetEvent(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl cursor-pointer"
                >
                  Add Seats
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingConfirm)}
        title={pendingConfirm?.title || ''}
        message={pendingConfirm?.message || ''}
        confirmLabel={pendingConfirm?.confirmLabel || 'Yes'}
        cancelLabel="No, Go Back"
        danger={pendingConfirm?.danger}
        onConfirm={() => {
          pendingConfirm?.action();
          setPendingConfirm(null);
        }}
        onCancel={() => setPendingConfirm(null)}
      />
    </main>
  );
}
