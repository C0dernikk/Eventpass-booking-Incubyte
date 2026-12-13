import {
  Check,
  Edit3,
  Flame,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Ticket,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { bookingsApi, eventsApi } from '../api/client';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { EventDetailDrawer } from '../components/EventDetailDrawer';
import { EventFormModal } from '../components/EventFormModal';
import { TicketLoader } from '../components/TicketLoader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { CreateEventPayload, EventItem, EventSearchParams } from '../types';
import { getCalendarBadge, getCountdownLabel } from '../utils/dateUtils';

const CATEGORIES = ['All Events', 'Concert', 'Conference', 'Sports', 'Theatre'] as const;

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
  const [allUpcoming, setAllUpcoming] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter & Search state
  const [activeCategory, setActiveCategory] = useState<string>('All Events');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [nameFilter, setNameFilter] = useState('');
  const [venueFilter, setVenueFilter] = useState('');
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');
  const [minPriceFilter, setMinPriceFilter] = useState('');
  const [maxPriceFilter, setMaxPriceFilter] = useState('');

  // Per-card ticket quantities & booking micro-states
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [bookingEventId, setBookingEventId] = useState<string | null>(null);
  const [bookedSuccessId, setBookedSuccessId] = useState<string | null>(null);

  // Detail preview drawer & Admin modals
  const [previewEvent, setPreviewEvent] = useState<EventItem | null>(null);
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
      setAllUpcoming(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUpcoming();
  }, [loadUpcoming]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { 'All Events': allUpcoming.length };
    for (const ev of allUpcoming) {
      counts[ev.category] = (counts[ev.category] || 0) + 1;
    }
    return counts;
  }, [allUpcoming]);

  const runSearch = useCallback(
    async (overrides?: { category?: string }) => {
      setIsLoading(true);
      setError(null);
      const selectedCat = overrides?.category ?? activeCategory;

      const params: EventSearchParams = {
        name: nameFilter.trim() || undefined,
        venue: venueFilter.trim() || undefined,
        category: selectedCat === 'All Events' ? undefined : selectedCat,
        startDate: startDateFilter ? new Date(startDateFilter).toISOString() : undefined,
        endDate: endDateFilter ? new Date(`${endDateFilter}T23:59:59`).toISOString() : undefined,
        minPrice: minPriceFilter.trim() || undefined,
        maxPrice: maxPriceFilter.trim() || undefined,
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
    },
    [
      activeCategory,
      endDateFilter,
      maxPriceFilter,
      minPriceFilter,
      nameFilter,
      showToast,
      startDateFilter,
      venueFilter,
    ],
  );

  const handleCategoryClick = async (category: string) => {
    setActiveCategory(category);
    await runSearch({ category });
  };

  const handleSearchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await runSearch();
  };

  const handleResetFilters = async () => {
    setActiveCategory('All Events');
    setNameFilter('');
    setVenueFilter('');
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
      setBookedSuccessId(event.id);
      showToast(
        `Booked ${booking.tickets} ticket${booking.tickets > 1 ? 's' : ''} for ${event.name}`,
        'success',
      );
      const updateSeats = (list: EventItem[]) =>
        list.map((item) =>
          item.id === event.id
            ? { ...item, seatsAvailable: Math.max(0, item.seatsAvailable - qty) }
            : item,
        );
      setEvents(updateSeats);
      setAllUpcoming(updateSeats);
      setPreviewEvent((prev) =>
        prev && prev.id === event.id
          ? { ...prev, seatsAvailable: Math.max(0, prev.seatsAvailable - qty) }
          : prev,
      );
      setQuantities((prev) => ({ ...prev, [event.id]: 1 }));

      setTimeout(() => {
        setBookedSuccessId((current) => (current === event.id ? null : current));
      }, 1500);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Booking failed', 'error');
    } finally {
      setBookingEventId(null);
    }
  };

  const handleCreateOrEdit = async (payload: CreateEventPayload) => {
    if (editingEvent) {
      const updated = await eventsApi.update(editingEvent.id, payload);
      const applyUpdate = (list: EventItem[]) =>
        list.map((ev) => (ev.id === updated.id ? updated : ev));
      setEvents(applyUpdate);
      setAllUpcoming(applyUpdate);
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
      setAllUpcoming((prev) => prev.filter((ev) => ev.id !== deletingEvent.id));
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
    const applyUpdate = (list: EventItem[]) =>
      list.map((ev) => (ev.id === updated.id ? updated : ev));
    setEvents(applyUpdate);
    setAllUpcoming(applyUpdate);
    showToast(`Added ${seats} seats to "${updated.name}"`, 'success');
  };

  const inputClass =
    'w-full rounded-xl border border-zinc-800 bg-[#0B0B0F] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-[#FF5A36] focus:outline-none focus:ring-1 focus:ring-[#FF5A36] tabular-nums';

  const hasActiveAdvancedFilters = Boolean(
    venueFilter || startDateFilter || endDateFilter || minPriceFilter || maxPriceFilter,
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Upcoming Events</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Curated concerts, conferences, sports, and theatre.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF5A36] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF6B4A] active:scale-95 transition-all cursor-pointer self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </button>
        )}
      </div>

      {/* Category Pill Bar & Search Row */}
      <div className="mt-6 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Interactive Category Pill Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((category) => {
              const isActive = activeCategory === category;
              const count = categoryCounts[category] ?? 0;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategoryClick(category)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#FF5A36] text-white shadow-sm'
                      : 'border border-zinc-800 bg-[#141419] text-zinc-400 hover:border-zinc-700 hover:text-zinc-100'
                  }`}
                >
                  <span>{category}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                      isActive ? 'bg-black/20 text-white' : 'bg-[#0B0B0F] text-zinc-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search + Collapsible Advanced Filters Trigger */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
              <input
                type="text"
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
                placeholder="Search events..."
                className="w-full rounded-xl border border-zinc-800 bg-[#141419] py-2 pl-9 pr-3 text-sm text-white placeholder-zinc-500 focus:border-[#FF5A36] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowAdvancedFilters((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                showAdvancedFilters || hasActiveAdvancedFilters
                  ? 'border-[#FF5A36]/50 bg-[#1C1C24] text-white'
                  : 'border-zinc-800 bg-[#141419] text-zinc-300 hover:border-zinc-700'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Filters</span>
            </button>

            <button
              type="submit"
              className="rounded-xl bg-[#1C1C24] border border-zinc-700/80 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>

        {/* Collapsible Advanced Filters */}
        {showAdvancedFilters && (
          <form
            onSubmit={handleSearchSubmit}
            className="animate-fade-slide-up rounded-2xl border border-zinc-800/80 bg-[#141419] p-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1">Venue</label>
                <input
                  type="text"
                  value={venueFilter}
                  onChange={(e) => setVenueFilter(e.target.value)}
                  placeholder="e.g. Royal Albert Hall"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDateFilter}
                  onChange={(e) => setStartDateFilter(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1">End Date</label>
                <input
                  type="date"
                  value={endDateFilter}
                  onChange={(e) => setEndDateFilter(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                    Min ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={minPriceFilter}
                    onChange={(e) => setMinPriceFilter(e.target.value)}
                    placeholder="0"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                    Max ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={maxPriceFilter}
                    onChange={(e) => setMaxPriceFilter(e.target.value)}
                    placeholder="500"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex items-end justify-end gap-2">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-[#0B0B0F] px-3 py-2 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#FF5A36] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF6B4A] transition-colors cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Events Grid */}
      {isLoading ? (
        <div className="mt-8 flex min-h-[320px] items-center justify-center rounded-2xl border border-zinc-800/50 bg-[#141419]/40">
          <TicketLoader size="lg" label="Fetching live events..." />
        </div>
      ) : events.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-zinc-800/70 bg-[#141419]/60 p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-zinc-600" />
          <h2 className="mt-3 text-lg font-semibold text-white">No events match your filters</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Reset filters or try another category to explore upcoming shows.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-[#1C1C24] px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event, idx) => {
            const hasStarted = new Date(event.dateTime) <= new Date();
            const isSoldOut = event.seatsAvailable === 0;
            const isSellingFast = !hasStarted && !isSoldOut && event.seatsAvailable < 25;
            const isUnavailable = hasStarted || isSoldOut;
            const qty = getQuantity(event.id);
            const totalAmount = (event.ticketPrice * qty).toFixed(2);
            const { month, day, time } = getCalendarBadge(event.dateTime);
            const countdown = getCountdownLabel(event.dateTime);
            const capacityPct = Math.min(100, Math.round((event.seatsAvailable / 400) * 100));
            const isBookingThis = bookingEventId === event.id;
            const isBookedThis = bookedSuccessId === event.id;

            return (
              <article
                key={event.id}
                style={{ animationDelay: `${idx * 60}ms` }}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty('--card-x', `${e.clientX - rect.left}px`);
                  e.currentTarget.style.setProperty('--card-y', `${e.clientY - rect.top}px`);
                }}
                className="animate-fade-slide-up group/card relative flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800/70 bg-[#141419]/90 p-5 backdrop-blur-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-zinc-700 hover:bg-[#1C1C24]/95"
              >
                {/* Cursor-tracking spotlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/card:opacity-100"
                  style={{
                    background:
                      'radial-gradient(350px circle at var(--card-x, -200px) var(--card-y, -200px), rgba(255, 90, 54, 0.12), transparent 80%)',
                  }}
                />
                <div className="relative z-10">
                  {/* Top Row: Stacked Calendar Badge + Meta Tags */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-xl border border-zinc-800 bg-[#0B0B0F] tabular-nums">
                        <span className="text-[9px] font-bold tracking-wider text-[#FF5A36]">
                          {month}
                        </span>
                        <span className="text-base font-bold leading-none text-white mt-0.5">
                          {day}
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-[#0B0B0F] border border-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                            {event.category}
                          </span>
                          {isSellingFast ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                              <Flame className="h-3 w-3" />
                              Selling Fast
                            </span>
                          ) : (
                            <span className="text-[11px] font-medium text-zinc-400 tabular-nums">
                              {countdown}
                            </span>
                          )}
                        </div>
                        <span className="mt-1 block font-mono text-xs text-zinc-500">
                          {event.eventCode}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Clickable Event Title */}
                  <button
                    type="button"
                    onClick={() => setPreviewEvent(event)}
                    className="mt-4 block text-left group cursor-pointer"
                  >
                    <h2 className="text-lg font-bold text-white leading-snug group-hover:text-[#FF5A36] transition-colors">
                      {event.name}
                    </h2>
                  </button>

                  {/* Venue & Time */}
                  <div className="mt-2.5 space-y-1.5 text-xs text-zinc-400">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <span className="truncate">{event.venue}</span>
                    </div>
                    <div className="tabular-nums text-zinc-500">Doors · {time}</div>
                  </div>

                  {/* Thin Seat Capacity Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[11px] tabular-nums mb-1.5">
                      <span className="text-zinc-400">Availability</span>
                      <span className="font-medium text-zinc-200">
                        {event.seatsAvailable} seats left
                      </span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isSoldOut
                            ? 'bg-rose-500 w-0'
                            : isSellingFast
                              ? 'bg-amber-400'
                              : 'bg-emerald-500'
                        }`}
                        style={{ width: isSoldOut ? '0%' : `${Math.max(8, capacityPct)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Bottom Action Row */}
                <div className="relative z-10 mt-5 border-t border-zinc-800/70 pt-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] text-zinc-500 block">Per ticket</span>
                      <span className="text-lg font-bold text-white tabular-nums">
                        ${event.ticketPrice.toFixed(2)}
                      </span>
                    </div>

                    {hasStarted ? (
                      <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
                        Event Started
                      </span>
                    ) : isSoldOut ? (
                      <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-300">
                        Sold Out
                      </span>
                    ) : (
                      <div className="flex items-center gap-2">
                        {/* Tactile Stepper */}
                        <div className="inline-flex items-center rounded-xl border border-zinc-800 bg-[#0B0B0F] p-0.5">
                          <button
                            type="button"
                            disabled={qty <= 1 || isBookingThis}
                            onClick={() =>
                              handleQuantityChange(event.id, qty - 1, event.seatsAvailable)
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-[#1C1C24] hover:text-white active:scale-95 disabled:opacity-35 transition-all cursor-pointer"
                            aria-label={`Decrease quantity for ${event.name}`}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold text-white tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            disabled={qty >= event.seatsAvailable || isBookingThis}
                            onClick={() =>
                              handleQuantityChange(event.id, qty + 1, event.seatsAvailable)
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-[#1C1C24] hover:text-white active:scale-95 disabled:opacity-35 transition-all cursor-pointer"
                            aria-label={`Increase quantity for ${event.name}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={isUnavailable || isBookingThis}
                          onClick={() => handleBook(event)}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white active:scale-95 disabled:opacity-60 transition-all cursor-pointer tabular-nums ${
                            isBookedThis
                              ? 'bg-emerald-600'
                              : 'bg-[#FF5A36] hover:bg-[#FF6B4A]'
                          }`}
                        >
                          {isBookingThis ? (
                            <>
                              <TicketLoader size="sm" />
                              <span>Booking...</span>
                            </>
                          ) : isBookedThis ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>Booked</span>
                            </>
                          ) : (
                            <span>
                              Book {qty} · ${totalAmount}
                            </span>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {isAdmin && (
                    <div className="mt-3.5 flex items-center justify-end gap-2 border-t border-zinc-800/60 pt-3">
                      <button
                        type="button"
                        onClick={() => setAddingSeatsEvent(event)}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-[#0B0B0F] px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:border-zinc-700 hover:text-white transition-colors cursor-pointer"
                      >
                        <Plus className="h-3 w-3 text-[#FF5A36]" />
                        Add Seats
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingEvent(event)}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-[#0B0B0F] px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:border-zinc-700 hover:text-white transition-colors cursor-pointer"
                      >
                        <Edit3 className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingEvent(event)}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-[#0B0B0F] px-2.5 py-1 text-[11px] font-medium text-rose-300 hover:border-rose-500/40 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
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

      {/* Quick-View Slide-Over Drawer */}
      <EventDetailDrawer
        event={previewEvent}
        quantity={previewEvent ? getQuantity(previewEvent.id) : 1}
        isBooking={Boolean(previewEvent && bookingEventId === previewEvent.id)}
        isBookedSuccess={Boolean(previewEvent && bookedSuccessId === previewEvent.id)}
        onQuantityChange={(nextQty) => {
          if (previewEvent) {
            handleQuantityChange(previewEvent.id, nextQty, previewEvent.seatsAvailable);
          }
        }}
        onBook={handleBook}
        onClose={() => setPreviewEvent(null)}
      />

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
