import { Calendar, Clock, MapPin, Ticket, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../api/client';
import { ConfirmModal } from '../components/ConfirmModal';
import { useToast } from '../context/ToastContext';
import type { BookingItem } from '../types';

export function MyBookingsPage() {
  const { showToast } = useToast();

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingBooking, setCancellingBooking] = useState<BookingItem | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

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

  const handleConfirmCancel = async () => {
    if (!cancellingBooking) return;
    setIsCancelling(true);
    try {
      const updated = await bookingsApi.cancel(cancellingBooking.id);
      setBookings((prev) =>
        prev.map((b) => (b.id === updated.id ? { ...b, status: updated.status } : b)),
      );
      showToast(`Cancelled booking for "${cancellingBooking.event.name}"`, 'info');
      setCancellingBooking(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cancellation failed', 'error');
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-400">
            View your confirmed tickets and manage upcoming reservations.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors self-start"
        >
          Browse Events
        </Link>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="mt-8 space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-600" />
          <h2 className="mt-3 text-lg font-semibold text-white">No bookings yet</h2>
          <p className="mt-1 text-sm text-slate-400">
            Explore upcoming events and reserve your seats.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {bookings.map((booking) => {
            const eventStarted = new Date(booking.event.dateTime) <= new Date();
            const canCancel = booking.status === 'CONFIRMED' && !eventStarted;

            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
                      {booking.event.eventCode}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        booking.status === 'CONFIRMED'
                          ? 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                          : 'border border-slate-600 bg-slate-800 text-slate-400'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-white">{booking.event.name}</h2>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      Event:{' '}
                      {new Date(booking.event.dateTime).toLocaleString(undefined, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      Booked:{' '}
                      {new Date(booking.bookedAt).toLocaleString(undefined, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-6 border-t border-slate-800 pt-4 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-400">
                      {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                    </p>
                    <p className="text-lg font-bold text-white">${booking.totalPrice.toFixed(2)}</p>
                  </div>

                  <button
                    type="button"
                    disabled={!canCancel}
                    onClick={() => setCancellingBooking(booking)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-slate-900 disabled:text-slate-600 transition-colors cursor-pointer"
                  >
                    <XCircle className="h-4 w-4" />
                    Cancel Booking
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(cancellingBooking)}
        title="Cancel Booking"
        message={`Cancel your ${cancellingBooking?.tickets} ticket(s) for "${cancellingBooking?.event.name}"? Your seats will be released immediately.`}
        confirmLabel="Yes, Cancel Booking"
        isSubmitting={isCancelling}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancellingBooking(null)}
      />
    </main>
  );
}
