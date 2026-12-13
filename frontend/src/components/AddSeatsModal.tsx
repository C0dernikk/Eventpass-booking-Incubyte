import { Plus, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { EventItem } from '../types';

interface AddSeatsModalProps {
  event: EventItem | null;
  onAddSeats: (eventId: string, seats: number) => Promise<void>;
  onClose: () => void;
}

export function AddSeatsModal({ event, onAddSeats, onClose }: AddSeatsModalProps) {
  const [seatsInput, setSeatsInput] = useState('50');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!event) return null;

  const submitSeats = async (seats: number) => {
    setError(null);
    if (!Number.isInteger(seats) || seats <= 0) {
      setError('Please enter a positive whole number of seats.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onAddSeats(event.id, seats);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await submitSeats(Number(seatsInput));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Add Seats</h2>
            <p className="text-xs text-slate-400 mt-0.5">{event.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm text-slate-300">
          Current seats available:{' '}
          <span className="font-semibold text-white">{event.seatsAvailable}</span>
        </p>

        {error && (
          <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="mt-4 flex gap-2">
          {[10, 25, 50].map((quickCount) => (
            <button
              key={quickCount}
              type="button"
              disabled={isSubmitting}
              onClick={() => submitSeats(quickCount)}
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/10 py-2 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/20 transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {quickCount}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-300">Custom Seat Count</label>
            <input
              type="number"
              min="1"
              step="1"
              value={seatsInput}
              onChange={(e) => setSeatsInput(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isSubmitting ? 'Adding...' : 'Add Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
