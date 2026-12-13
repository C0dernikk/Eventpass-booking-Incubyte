import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { CreateEventPayload, EventItem } from '../types';

interface EventFormModalProps {
  isOpen: boolean;
  initialEvent?: EventItem | null;
  onSubmit: (payload: CreateEventPayload) => Promise<void>;
  onClose: () => void;
}

const CATEGORIES = ['Concert', 'Conference', 'Sports', 'Theatre'];

function toLocalDateTimeInput(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function EventFormModal({ isOpen, initialEvent, onSubmit, onClose }: EventFormModalProps) {
  const isEditing = Boolean(initialEvent);

  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('Concert');
  const [dateTime, setDateTime] = useState('');
  const [ticketPrice, setTicketPrice] = useState('');
  const [seatsAvailable, setSeatsAvailable] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (initialEvent) {
      setEventCode(initialEvent.eventCode);
      setName(initialEvent.name);
      setVenue(initialEvent.venue);
      setCategory(initialEvent.category);
      setDateTime(toLocalDateTimeInput(initialEvent.dateTime));
      setTicketPrice(String(initialEvent.ticketPrice));
      setSeatsAvailable(String(initialEvent.seatsAvailable));
    } else {
      setEventCode('');
      setName('');
      setVenue('');
      setCategory('Concert');
      setDateTime('');
      setTicketPrice('');
      setSeatsAvailable('');
    }
  }, [isOpen, initialEvent]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const price = Number(ticketPrice);
    const seats = Number(seatsAvailable);

    if (!eventCode.trim() || !name.trim() || !venue.trim() || !category.trim() || !dateTime) {
      setError('All fields are required.');
      return;
    }
    if (Number.isNaN(price) || price < 0) {
      setError('Ticket price must be 0 or greater.');
      return;
    }
    if (!Number.isInteger(seats) || seats < 0) {
      setError('Seats available must be a non-negative whole number.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        eventCode: eventCode.trim(),
        name: name.trim(),
        venue: venue.trim(),
        category: category.trim(),
        dateTime: new Date(dateTime).toISOString(),
        ticketPrice: price,
        seatsAvailable: seats,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'mt-1 w-full rounded-lg border border-zinc-800 bg-[#0B0B0F] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-[#FF5A36] focus:outline-none focus:ring-1 focus:ring-[#FF5A36] tabular-nums';

  return (
    <div className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="animate-modal-in w-full max-w-lg rounded-2xl border border-zinc-800 bg-[#141419] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <h2 className="text-lg font-semibold text-white">
            {isEditing ? 'Edit Event' : 'Create New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-[#1C1C24] hover:text-white transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-zinc-400">Event Code</label>
              <input
                type="text"
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                placeholder="EVT-2027-01"
                className={`${inputClass} font-mono`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={inputClass}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400">Event Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Summer Symphony Live"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-zinc-400">Venue</label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Grand Symphony Hall"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400">Date & Time</label>
              <input
                type="datetime-local"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-zinc-400">Ticket Price ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                placeholder="49.99"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400">Seats Available</label>
              <input
                type="number"
                min="0"
                step="1"
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(e.target.value)}
                placeholder="150"
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-zinc-800 bg-[#1C1C24] px-4 py-2 text-sm font-medium text-zinc-300 hover:border-zinc-700 hover:text-white transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-[#FF5A36] px-4 py-2 text-sm font-semibold text-white hover:bg-[#FF6B4A] active:scale-95 disabled:opacity-50 transition-all cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
