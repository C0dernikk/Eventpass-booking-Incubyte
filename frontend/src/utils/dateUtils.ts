export function getCalendarBadge(isoDate: string): { month: string; day: string; time: string } {
  const date = new Date(isoDate);
  const month = date.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  const day = String(date.getDate()).padStart(2, '0');
  const time = date.toLocaleString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return { month, day, time };
}

export function getCountdownLabel(isoDate: string): string {
  const target = new Date(isoDate);
  const now = new Date();
  const diffMs = target.getTime() - now.getTime();

  if (diffMs <= 0) {
    return 'Event Started';
  }

  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 1) {
    return 'Tomorrow';
  }
  return `In ${diffDays} days`;
}
