import { Calendar, Clock, MapPin, Ticket } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../api/client';
import { TicketLoader } from '../components/TicketLoader';
import { useToast } from '../context/ToastContext';
import type { BookingItem } from '../types';
import { getCalendarBadge, getCountdownLabel } from '../utils/dateUtils';

export function MyBookingsPage() {
  const { showToast } = useToast();

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Two-step inline cancel confirmation
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await bookingsApi.getMyBookings();
      setBookings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async (booking: BookingItem) => {
    setCancellingId(booking.id);
    try {
      const updated = await bookingsApi.cancel(booking.id);
      setBookings((prev) =>
        prev.map((b) => (b.id === updated.id ? { ...b, status: updated.status } : b)),
      );
      showToast(`Cancelled pass for "${booking.event.name}"`, 'info');
      setConfirmingId(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cancellation failed', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">My Bookings</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Your digital passes and upcoming reservations.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-[#141419] px-4 py-2 text-xs font-semibold text-zinc-200 hover:border-zinc-700 hover:bg-[#1C1C24] transition-colors self-start"
        >
          Browse Events
        </Link>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="mt-8 flex min-h-[280px] items-center justify-center rounded-2xl border border-zinc-800/50 bg-[#141419]/40">
          <TicketLoader size="lg" label="Loading your passes..." />
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-zinc-800 bg-[#141419]/60 p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-zinc-600" />
          <h2 className="mt-3 text-lg font-semibold text-white">No passes yet</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Explore upcoming events and reserve your digital tickets.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center rounded-xl bg-[#FF5A36] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF6B4A] transition-colors"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {bookings.map((booking, idx) => {
            const eventStarted = new Date(booking.event.dateTime) <= new Date();
            const canCancel = booking.status === 'CONFIRMED' && !eventStarted;
            const { month, day, time } = getCalendarBadge(booking.event.dateTime);
            const countdown = getCountdownLabel(booking.event.dateTime);
            const bookingRef = `#BK-${booking.id.slice(0, 8).toUpperCase()}`;
            const isConfirming = confirmingId === booking.id;
            const isCancelling = cancellingId === booking.id;

            return (
              <div
                key={booking.id}
                style={{ animationDelay: `${idx * 60}ms` }}
                className="animate-fade-slide-up relative flex flex-col overflow-hidden rounded-2xl border border-zinc-800/70 bg-[#141419]/90 backdrop-blur-sm shadow-lg sm:flex-row"
              >
                {/* Left Ticket Main Section */}
                <div className="flex flex-1 gap-4 p-5 sm:p-6">
                  <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-zinc-800 bg-[#0B0B0F] tabular-nums">
                    <span className="text-[10px] font-bold tracking-wider text-[#FF5A36]">
                      {month}
                    </span>
                    <span className="text-xl font-bold leading-tight text-white">{day}</span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-zinc-500">{bookingRef}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ${
                          booking.status === 'CONFIRMED'
                            ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                            : 'border border-zinc-700 bg-zinc-800/80 text-zinc-400'
                        }`}
                      >
                        {booking.status}
                      </span>
                      {booking.status === 'CONFIRMED' && (
                        <span className="text-[11px] font-medium text-zinc-400 tabular-nums">
                          · {countdown}
                        </span>
                      )}
                    </div>

                    <h2 className="mt-1.5 text-lg font-bold text-white truncate">
                      {booking.event.name}
                    </h2>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-400">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                        {booking.event.venue}
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                        {time}
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-zinc-500" />
                        Booked{' '}
                        {new Date(booking.bookedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Perforated Divider with Side Circular Notches */}
                <div className="relative flex items-center justify-center border-t border-dashed border-zinc-800 sm:border-t-0 sm:border-l">
                  <span className="hidden sm:block absolute -top-2.5 -left-2.5 h-5 w-5 rounded-full border border-zinc-800 bg-[#0B0B0F]" />
                  <span className="hidden sm:block absolute -bottom-2.5 -left-2.5 h-5 w-5 rounded-full border border-zinc-800 bg-[#0B0B0F]" />
                </div>

                {/* Right Ticket Stub Section */}
                <div className="flex flex-row items-center justify-between gap-4 bg-[#111116] p-5 sm:w-56 sm:flex-col sm:items-end sm:justify-center">
                  <div className="text-left sm:text-right tabular-nums">
                    <p className="text-[11px] text-zinc-400">
                      ${booking.event.ticketPrice.toFixed(2)} × {booking.tickets}
                    </p>
                    <p className="text-xl font-bold text-white">${booking.totalPrice.toFixed(2)}</p>
                  </div>

                  {canCancel && (
                    <div className="flex items-center gap-2">
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => handleConfirmCancel(booking)}
                            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 active:scale-95 disabled:opacity-50 transition-all cursor-pointer"
                          >
                            {isCancelling ? 'Cancelling...' : 'Confirm Cancel?'}
                          </button>
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => setConfirmingId(null)}
                            className="rounded-lg border border-zinc-700 bg-[#1C1C24] px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
                          >
                            Keep
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmingId(booking.id)}
                          className="rounded-lg border border-zinc-800 bg-[#141419] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200 active:scale-95 transition-all cursor-pointer"
                        >
                          Cancel Pass
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
