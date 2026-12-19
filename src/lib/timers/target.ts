import type { TargetSchedule } from './types';
import { localParts, zonedTimeToInstant } from './zoned';

/**
 * First scheduled time strictly after `after`.
 * Returns null for a repeating schedule with no days selected.
 */
export function nextOccurrence(
	schedule: TargetSchedule,
	timeZone: string,
	after: number
): number | null {
	if (schedule.mode === 'once') return schedule.at;
	if (schedule.days.length === 0) return null;

	const start = localParts(after, timeZone);
	// 8 days covers "same weekday next week" when today's time has passed.
	for (let i = 0; i <= 7; i++) {
		const weekday = new Date(Date.UTC(start.year, start.month - 1, start.day + i)).getUTCDay();
		if (!schedule.days.includes(weekday)) continue;
		const instant = zonedTimeToInstant(
			{
				year: start.year,
				month: start.month,
				day: start.day + i,
				hour: schedule.hour,
				minute: schedule.minute
			},
			timeZone
		);
		if (instant > after) return instant;
	}
	return null;
}
