import type { SlaClockDto } from '../model/ticket.types';

/** Local date and time of a backend UTC timestamp; an unparsable value is shown as received. */
export function formatSlaDateTime(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

/** "2 giờ 15 phút", "45 phút", "3 ngày 2 giờ": minutes in, rounded to the whole minute. */
export function formatSlaDuration(minutes: number) {
  const total = Math.round(Math.abs(minutes));
  if (total < 1) return 'dưới 1 phút';
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const mins = total % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} ngày`);
  if (hours > 0) parts.push(`${hours} giờ`);
  // Past a day the minutes are noise.
  if (mins > 0 && days === 0) parts.push(`${mins} phút`);
  return parts.join(' ');
}

/** "Còn 2 giờ" before the deadline, "Quá hạn 10 phút" after it; null when the backend sent no remaining time. */
export function slaRemainingText(clock: SlaClockDto) {
  if (clock.remainingMinutes === null) return null;
  return clock.remainingMinutes >= 0
    ? `Còn ${formatSlaDuration(clock.remainingMinutes)}`
    : `Quá hạn ${formatSlaDuration(clock.remainingMinutes)}`;
}
