import type { TargetSchedule } from './types';

function pad(n: number): string {
	return String(n).padStart(2, '0');
}

function hms(totalSeconds: number): string {
	const h = Math.floor(totalSeconds / 3600);
	const m = Math.floor((totalSeconds % 3600) / 60);
	const s = totalSeconds % 60;
	return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/**
 * Remaining time as `H:MM:SS` / `M:SS`. Counting down rounds up (so 0.4s shows
 * 0:01 and 0:00 appears only at zero); overtime shows `+M:SS`, rounded down.
 */
export function formatRemaining(ms: number): string {
	if (ms > 0) return hms(Math.ceil(ms / 1000));
	return '+' + hms(Math.floor(-ms / 1000));
}

/** Weekday short names, indexed 0 = Sunday … 6 = Saturday. */
export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** Display order for weekdays: Monday first. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

function describeDays(days: readonly number[]): string {
	const set = new Set(days);
	if (set.size === 7) return 'Daily';
	if (set.size === 5 && [1, 2, 3, 4, 5].every((d) => set.has(d))) return 'Weekdays';
	if (set.size === 2 && set.has(0) && set.has(6)) return 'Weekends';
	return WEEK_ORDER.filter((d) => set.has(d))
		.map((d) => WEEKDAY_SHORT[d])
		.join(', ');
}

/** e.g. "Weekdays at 8:00 AM" or "Mon, Jun 1, 8:00 AM". */
export function describeSchedule(
	schedule: TargetSchedule,
	timeZone: string,
	locale?: string
): string {
	if (schedule.mode === 'once') {
		return new Intl.DateTimeFormat(locale, {
			timeZone,
			weekday: 'short',
			month: 'short',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit'
		}).format(schedule.at);
	}
	const time = formatClockTime(Date.UTC(2000, 0, 1, schedule.hour, schedule.minute), 'UTC', locale);
	return `${describeDays(schedule.days)} at ${time}`;
}

/** Clock time of an instant, e.g. "8:10 AM", in the given time zone. */
export function formatClockTime(instant: number, timeZone?: string, locale?: string): string {
	return new Intl.DateTimeFormat(locale, { timeZone, hour: 'numeric', minute: '2-digit' }).format(
		instant
	);
}
