import { Calendar, Check, MapPin, Minus, Plus, ShieldCheck, Users, X } from 'lucide-react';
import type { EventItem } from '../types';
import { getCalendarBadge, getCountdownLabel } from '../utils/dateUtils';
import { TicketLoader } from './TicketLoader';

interface EventDetailDrawerProps {
  event: EventItem | null;
  quantity: number;
  isBooking: boolean;
  isBookedSuccess: boolean;
  onQuantityChange: (nextQty: number) => void;
  onBook: (event: EventItem) => void;
  onClose: () => void;
}

export function EventDetailDrawer({
  event,
  quantity,
  isBooking,
  isBookedSuccess,
  onQuantityChange,
  onBook,
  onClose,
}: EventDetailDrawerProps) {
  if (!event) return null;

  const { month, day, time } = getCalendarBadge(event.dateTime);
  const countdown = getCountdownLabel(event.dateTime);
  const hasStarted = new Date(event.dateTime) <= new Date();
  const isSoldOut = event.seatsAvailable === 0;
  const isUnavailable = hasStarted || isSoldOut;
  const totalAmount = (event.ticketPrice * quantity).toFixed(2);

  return (
    <div className="animate-backdrop-in fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm">
      <div className="flex-1" onClick={onClose} />
      <aside className="animate-drawer-in flex h-full w-full max-w-md flex-col justify-between border-l border-zinc-800 bg-[#141419] p-6 shadow-2xl overflow-y-auto">
        <div>
          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
            <span className="font-mono text-xs text-zinc-500">{event.eventCode}</span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-[#1C1C24] hover:text-white transition-colors cursor-pointer"
              aria-label="Close event preview"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-5 flex items-start gap-4">
            <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-zinc-800 bg-[#0B0B0F] tabular-nums">
              <span className="text-[10px] font-bold tracking-wider text-[#FF5A36]">{month}</span>
              <span className="text-xl font-bold leading-tight text-white">{day}</span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-zinc-700 bg-[#1C1C24] px-2.5 py-0.5 text-[11px] font-medium text-zinc-200">
                  {event.category}
                </span>
                <span className="text-xs font-medium text-zinc-400 tabular-nums">{countdown}</span>
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white leading-snug">
                {event.name}
              </h2>
            </div>
          </div>

          <div className="mt-6 space-y-3 rounded-2xl border border-zinc-800/80 bg-[#0B0B0F] p-4 text-sm">
            <div className="flex items-center gap-3 text-zinc-300">
              <MapPin className="h-4 w-4 shrink-0 text-[#FF5A36]" />
              <span>{event.venue}</span>
            </div>
            <div className="flex items-center gap-3 text-zinc-300 tabular-nums">
              <Calendar className="h-4 w-4 shrink-0 text-[#FF5A36]" />
              <span>
                {new Date(event.dateTime).toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}{' '}
                · {time}
              </span>
            </div>
            <div className="flex items-center gap-3 text-zinc-300 tabular-nums">
              <Users className="h-4 w-4 shrink-0 text-[#FF5A36]" />
              <span>
                <strong className="text-white">{event.seatsAvailable}</strong> seats remaining
              </span>
            </div>
          </div>

          <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 text-xs text-emerald-200/90">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            <div>
              <p className="font-semibold text-emerald-300">Flexible Cancellation Policy</p>
              <p className="mt-0.5 text-zinc-400">
                Free cancellation anytime before event start. Seats are released immediately upon
                cancellation.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-zinc-800 pt-5">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Price per ticket
            </span>
            <span className="text-xl font-bold text-white tabular-nums">
              ${event.ticketPrice.toFixed(2)}
            </span>
          </div>

          {hasStarted ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 py-3 text-center text-sm font-semibold text-amber-300">
              Event Started
            </div>
          ) : isSoldOut ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 py-3 text-center text-sm font-semibold text-rose-300">
              Sold Out
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-xl border border-zinc-800 bg-[#0B0B0F] p-1">
                <button
                  type="button"
                  disabled={quantity <= 1 || isBooking}
                  onClick={() => onQuantityChange(quantity - 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-300 hover:bg-[#1C1C24] hover:text-white active:scale-95 disabled:opacity-40 transition-all cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-8 text-center text-sm font-semibold text-white tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={quantity >= event.seatsAvailable || isBooking}
                  onClick={() => onQuantityChange(quantity + 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-300 hover:bg-[#1C1C24] hover:text-white active:scale-95 disabled:opacity-40 transition-all cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={isUnavailable || isBooking}
                onClick={() => onBook(event)}
                className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl py-2.5 px-4 text-sm font-semibold text-white active:scale-95 disabled:opacity-60 transition-all cursor-pointer tabular-nums ${
                  isBookedSuccess
                    ? 'bg-emerald-600'
                    : 'bg-[#FF5A36] hover:bg-[#FF6B4A]'
                }`}
              >
                {isBooking ? (
                  <>
                    <TicketLoader size="sm" />
                    <span>Booking...</span>
                  </>
                ) : isBookedSuccess ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Booked</span>
                  </>
                ) : (
                  <span>
                    Book {quantity} · ${totalAmount}
                  </span>
                )}
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
