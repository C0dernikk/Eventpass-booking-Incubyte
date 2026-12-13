import { useId } from 'react';

interface TicketLoaderProps {
  size?: 'sm' | 'lg';
  label?: string;
  className?: string;
}

const TICKET_PATH =
  'M5 7.5C5 6.11929 6.11929 5 7.5 5H20.5C21.8807 5 23 6.11929 23 7.5V10.8C21.6193 10.8 20.5 11.9193 20.5 13.3V14.7C20.5 16.0807 21.6193 17.2 23 17.2V20.5C23 21.8807 21.8807 23 20.5 23H7.5C6.11929 23 5 21.8807 5 20.5V17.2C6.38071 17.2 7.5 16.0807 7.5 14.7V13.3C7.5 11.9193 6.38071 10.8 5 10.8V7.5Z';

export function TicketLoader({ size = 'lg', label, className = '' }: TicketLoaderProps) {
  const clipId = useId();
  const isCompact = size === 'sm';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex flex-col items-center justify-center ${
        isCompact ? '' : 'gap-4 py-12'
      } ${className}`}
    >
      <div className="relative flex items-center justify-center">
        {/* Soft warm coral ambient glow underneath */}
        {!isCompact && (
          <div
            aria-hidden="true"
            className="animate-ticket-glow absolute -bottom-2 h-6 w-12 rounded-full bg-[#FF5A36]/30 blur-xl"
          />
        )}

        <svg
          viewBox="0 0 28 28"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className={`${isCompact ? 'h-5 w-5' : 'h-14 w-14'} animate-ticket-float`}
        >
          <defs>
            <clipPath id={clipId}>
              <path d={TICKET_PATH} />
            </clipPath>
          </defs>

          {/* Coral Ticket Stub Body */}
          <path d={TICKET_PATH} fill="#FF5A36" />

          {/* Diagonal Light-Sheen Sweep */}
          <g clipPath={`url(#${clipId})`}>
            <rect
              x="0"
              y="0"
              width="10"
              height="28"
              fill="rgba(255, 255, 255, 0.28)"
              className="animate-ticket-sheen"
            />
          </g>

          {/* Sequential Vertical Perforation Dashes */}
          <line
            x1="11"
            y1="9.5"
            x2="11"
            y2="11.5"
            stroke="#0B0B0F"
            strokeWidth="1.75"
            strokeLinecap="round"
            className="animate-ticket-dash-1"
          />
          <line
            x1="11"
            y1="13"
            x2="11"
            y2="15"
            stroke="#0B0B0F"
            strokeWidth="1.75"
            strokeLinecap="round"
            className="animate-ticket-dash-2"
          />
          <line
            x1="11"
            y1="16.5"
            x2="11"
            y2="18.5"
            stroke="#0B0B0F"
            strokeWidth="1.75"
            strokeLinecap="round"
            className="animate-ticket-dash-3"
          />

          {/* Pulsing Center Punch Hole */}
          <circle
            cx="16.5"
            cy="14"
            r="1.75"
            fill="#0B0B0F"
            className="animate-ticket-punch"
          />
        </svg>
      </div>

      {label && !isCompact && (
        <p className="text-xs font-medium uppercase tracking-widest text-zinc-400">{label}</p>
      )}
    </div>
  );
}
