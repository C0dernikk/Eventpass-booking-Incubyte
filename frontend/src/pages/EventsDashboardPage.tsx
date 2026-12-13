import {
  Calendar,
  Edit3,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { bookingsApi, eventsApi } from '../api/client';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { EventFormModal } from '../components/EventFormModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { CreateEventPayload, EventItem, EventSearchParams } from '../types';

const CATEGORY_OPTIONS = ['All', 'Concert', 'Conference', 'Sports', 'Theatre'];

interface EventsDashboardPageProps {
  createModalOpen: boolean;
  onOpenCreateModal: () => void;
  onCloseCreateModal: () => void;
}

export function EventsDashboardPage({
  createModalOpen,
  onOpenCreateModal,
  onCloseCreateModal,
}: EventsDashboardPageProps) {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter state
  const [nameFilter, setNameFilter] = useState('');
  const [venueFilter, setVenueFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');
  const [minPriceFilter, setMinPriceFilter] = useState('');
  const [maxPriceFilter, setMaxPriceFilter] = useState('');

  // Per-card ticket quantities & booking loading
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [bookingEventId, setBookingEventId] = useState<string | null>(null);

  // Admin modal state
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [addingSeatsEvent, setAddingSeatsEvent] = useState<EventItem | null>(null);

  const loadUpcoming = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await eventsApi.getUpcoming();
      setEvents(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load events';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUpcoming();
  }, [loadUpcoming]);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const params: EventSearchParams = {
      name: nameFilter,
      venue: venueFilter,
      category: categoryFilter === 'All' ? undefined : categoryFilter,
      startDate: startDateFilter ? new Date(startDateFilter).toISOString() : undefined,
      endDate: endDateFilter ? new Date(`${endDateFilter}T23:59:59`).toISOString() : undefined,
      minPrice: minPriceFilter,
      maxPrice: maxPriceFilter,
    };

    const hasAnyFilter = Object.values(params).some((v) => v !== undefined && v.trim() !== '');

    try {
      const data = hasAnyFilter ? await eventsApi.search(params) : await eventsApi.getUpcoming();
      setEvents(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Search failed';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetFilters = async () => {
    setNameFilter('');
    setVenueFilter('');
    setCategoryFilter('All');
    setStartDateFilter('');
    setEndDateFilter('');
    setMinPriceFilter('');
    setMaxPriceFilter('');
    await loadUpcoming();
  };

  const getQuantity = (eventId: string) => quantities[eventId] ?? 1;

  const handleQuantityChange = (eventId: string, val: number, maxSeats: number) => {
    const clamped = Math.max(1, Math.min(maxSeats, Math.floor(val) || 1));
    setQuantities((prev) => ({ ...prev, [eventId]: clamped }));
  };

  const handleBook = async (event: EventItem) => {
    const qty = getQuantity(event.id);
    setBookingEventId(event.id);
    try {
      const booking = await bookingsApi.book(event.id, qty);
      showToast(
        `Booked ${booking.tickets} ticket${booking.tickets > 1 ? 's' : ''} for ${event.name}!`,
        'success',
      );
      setEvents((prev) =>
        prev.map((item) =>
          item.id === event.id
            ? { ...item, seatsAvailable: Math.max(0, item.seatsAvailable - qty) }
            : item,
        ),
      );
      setQuantities((prev) => ({ ...prev, [event.id]: 1 }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Booking failed';
      showToast(msg, 'error');
    } finally {
      setBookingEventId(null);
    }
  };

  const handleCreateOrEdit = async (payload: CreateEventPayload) => {
    if (editingEvent) {
      const updated = await eventsApi.update(editingEvent.id, payload);
      setEvents((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)));
      showToast(`Updated "${updated.name}"`, 'success');
      setEditingEvent(null);
    } else {
      const created = await eventsApi.create(payload);
      showToast(`Created "${created.name}"`, 'success');
      await loadUpcoming();
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingEvent) return;
    setIsDeleting(true);
    try {
      await eventsApi.remove(deletingEvent.id);
      setEvents((prev) => prev.filter((ev) => ev.id !== deletingEvent.id));
      showToast(`Deleted "${deletingEvent.name}"`, 'info');
      setDeletingEvent(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete event', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    const updated = await eventsApi.addSeats(eventId, seats);
    setEvents((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)));
    showToast(`Added ${seats} seats to "${updated.name}"`, 'success');
  };

  const filterInputClass =
    'w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500';

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Browse live concerts, conferences, sports, and theatre shows.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:bg-indigo-500 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </button>
        )}
      </div>

      {/* Search & Filter Bar */}
      <form
        onSubmit={handleSearch}
        className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5 shadow-lg"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Event Name</label>
            <input
              type="text"
              value={nameFilter}
              onChange={(e) => setNameFilter(e.target.value)}
              placeholder="Search by name..."
              className={filterInputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Venue</label>
            <input
              type="text"
              value={venueFilter}
              onChange={(e) => setVenueFilter(e.target.value)}
              placeholder="Search by venue..."
              className={filterInputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className={filterInputClass}
            >
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Min Price ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={minPriceFilter}
                onChange={(e) => setMinPriceFilter(e.target.value)}
                placeholder="0"
                className={filterInputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Max Price ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={maxPriceFilter}
                onChange={(e) => setMaxPriceFilter(e.target.value)}
                placeholder="500"
                className={filterInputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Start Date</label>
            <input
              type="date"
              value={startDateFilter}
              onChange={(e) => setStartDateFilter(e.target.value)}
              className={filterInputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">End Date</label>
            <input
              type="date"
              value={endDateFilter}
              onChange={(e) => setEndDateFilter(e.target.value)}
              className={filterInputClass}
            />
          </div>

          <div className="sm:col-span-2 flex items-end justify-end gap-2">
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Filters
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4" />
              Search
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div className="mt-6 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Events Grid */}
      {isLoading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-72 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-600" />
          <h2 className="mt-3 text-lg font-semibold text-white">No events found</h2>
          <p className="mt-1 text-sm text-slate-400">
            Try adjusting your search filters or check back later for new events.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => {
            const hasStarted = new Date(event.dateTime) <= new Date();
            const isSoldOut = event.seatsAvailable === 0;
            const isUnavailable = hasStarted || isSoldOut;
            const formattedDate = new Date(event.dateTime).toLocaleString(undefined, {
              dateStyle: 'medium',
              timeStyle: 'short',
            });

            return (
              <article
                key={event.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg transition-all hover:border-slate-700"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
                      {event.eventCode}
                    </span>
                    <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-300">
                      {event.category}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-white leading-snug">{event.name}</h2>

                  <div className="mt-3 space-y-2 text-sm text-slate-300">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                      <span className="truncate">{event.venue}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
                      <span>{formattedDate}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 shrink-0 text-slate-400" />
                      <span>
                        <strong className="text-white">{event.seatsAvailable}</strong> seats
                        available
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-800 pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-400 block">Ticket Price</span>
                      <span className="text-xl font-bold text-white">
                        ${event.ticketPrice.toFixed(2)}
                      </span>
                    </div>

                    {hasStarted ? (
                      <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
                        Event Started
                      </span>
                    ) : isSoldOut ? (
                      <span className="rounded-full border border-rose-500/40 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-300">
                        Sold Out
                      </span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          max={event.seatsAvailable}
                          value={getQuantity(event.id)}
                          onChange={(e) =>
                            handleQuantityChange(
                              event.id,
                              Number(e.target.value),
                              event.seatsAvailable,
                            )
                          }
                          aria-label={`Ticket quantity for ${event.name}`}
                          className="w-16 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-center text-sm text-white focus:border-indigo-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={isUnavailable || bookingEventId === event.id}
                          onClick={() => handleBook(event)}
                          className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          {bookingEventId === event.id ? 'Booking...' : 'Book'}
                        </button>
                      </div>
                    )}
                  </div>

                  {isAdmin && (
                    <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-800/70 pt-3">
                      <button
                        type="button"
                        onClick={() => setAddingSeatsEvent(event)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-indigo-500/40 hover:text-indigo-300 transition-colors cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Seats
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingEvent(event)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-sky-500/40 hover:text-sky-300 transition-colors cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingEvent(event)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:border-rose-500/40 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Admin Modals */}
      <EventFormModal
        isOpen={createModalOpen || Boolean(editingEvent)}
        initialEvent={editingEvent}
        onSubmit={handleCreateOrEdit}
        onClose={() => {
          onCloseCreateModal();
          setEditingEvent(null);
        }}
      />

      <AddSeatsModal
        event={addingSeatsEvent}
        onAddSeats={handleAddSeats}
        onClose={() => setAddingSeatsEvent(null)}
      />

      <ConfirmModal
        isOpen={Boolean(deletingEvent)}
        title="Delete Event"
        message={`Are you sure you want to delete "${deletingEvent?.name}"? This will also remove any associated bookings.`}
        confirmLabel="Delete Event"
        isSubmitting={isDeleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeletingEvent(null)}
      />
    </main>
  );
}
