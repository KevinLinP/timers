import { describe, expect, it } from 'vitest';
import { nextOccurrence } from './target';
import { T0 } from './test-helpers';
import { zonedTimeToInstant } from './zoned';

const NY = 'America/New_York';
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];

describe('nextOccurrence', () => {
	it('returns the fixed time for a one-off schedule', () => {
		expect(nextOccurrence({ mode: 'once', at: T0 }, 'UTC', T0 + 1)).toBe(T0);
	});

	it('returns null for a repeat with no days', () => {
		expect(nextOccurrence({ mode: 'repeat', hour: 8, minute: 0, days: [] }, 'UTC', T0)).toBeNull();
	});

	it('picks later today when the time has not passed', () => {
		// T0 is 12:00 UTC Monday 2026-06-01
		const s = { mode: 'repeat' as const, hour: 22, minute: 0, days: ALL_DAYS };
		expect(nextOccurrence(s, 'UTC', T0)).toBe(Date.UTC(2026, 5, 1, 22, 0));
	});

	it('picks tomorrow when today has passed', () => {
		const s = { mode: 'repeat' as const, hour: 8, minute: 0, days: ALL_DAYS };
		expect(nextOccurrence(s, 'UTC', T0)).toBe(Date.UTC(2026, 5, 2, 8, 0));
	});

	it('is strictly after the given time', () => {
		const s = { mode: 'repeat' as const, hour: 12, minute: 0, days: ALL_DAYS };
		expect(nextOccurrence(s, 'UTC', T0)).toBe(Date.UTC(2026, 5, 2, 12, 0));
	});

	it('skips days not selected (Friday evening → Monday)', () => {
		const friday = Date.UTC(2026, 5, 5, 20, 0);
		const s = { mode: 'repeat' as const, hour: 8, minute: 0, days: WEEKDAYS };
		expect(nextOccurrence(s, 'UTC', friday)).toBe(Date.UTC(2026, 5, 8, 8, 0));
	});

	it('wraps to the same weekday next week', () => {
		const s = { mode: 'repeat' as const, hour: 8, minute: 0, days: [1] }; // Mondays
		expect(nextOccurrence(s, 'UTC', T0)).toBe(Date.UTC(2026, 5, 8, 8, 0));
	});

	it('crosses month and year ends', () => {
		const s = { mode: 'repeat' as const, hour: 8, minute: 0, days: ALL_DAYS };
		expect(nextOccurrence(s, 'UTC', Date.UTC(2026, 11, 31, 9, 0))).toBe(Date.UTC(2027, 0, 1, 8, 0));
	});

	it('uses the timer time zone, not UTC', () => {
		// 8:00 in New York (EDT, UTC−4) on 2026-06-02
		const s = { mode: 'repeat' as const, hour: 8, minute: 0, days: ALL_DAYS };
		expect(nextOccurrence(s, NY, T0)).toBe(Date.UTC(2026, 5, 2, 12, 0));
	});

	it('uses the local date in the time zone', () => {
		// 2026-06-02 02:00 UTC is still 2026-06-01 22:00 in New York
		const s = { mode: 'repeat' as const, hour: 23, minute: 0, days: [1] }; // Mondays
		expect(nextOccurrence(s, NY, Date.UTC(2026, 5, 2, 2, 0))).toBe(Date.UTC(2026, 5, 2, 3, 0));
	});

	it('keeps wall-clock time across DST start', () => {
		// US DST starts 2026-03-08. 8:00 EST = 13:00 UTC, 8:00 EDT = 12:00 UTC.
		const s = { mode: 'repeat' as const, hour: 8, minute: 0, days: ALL_DAYS };
		const sat = nextOccurrence(s, NY, Date.UTC(2026, 2, 7, 0, 0));
		expect(sat).toBe(Date.UTC(2026, 2, 7, 13, 0));
		expect(nextOccurrence(s, NY, sat!)).toBe(Date.UTC(2026, 2, 8, 12, 0));
	});

	it('keeps wall-clock time across DST end', () => {
		// US DST ends 2026-11-01.
		const s = { mode: 'repeat' as const, hour: 8, minute: 0, days: ALL_DAYS };
		const sat = nextOccurrence(s, NY, Date.UTC(2026, 9, 31, 0, 0));
		expect(sat).toBe(Date.UTC(2026, 9, 31, 12, 0));
		expect(nextOccurrence(s, NY, sat!)).toBe(Date.UTC(2026, 10, 1, 13, 0));
	});
});

describe('zonedTimeToInstant', () => {
	it('moves a time in the DST gap to after the gap', () => {
		// 2:30 does not exist on 2026-03-08 in New York; becomes 3:30 EDT = 07:30 UTC
		const t = zonedTimeToInstant({ year: 2026, month: 3, day: 8, hour: 2, minute: 30 }, NY);
		expect(t).toBe(Date.UTC(2026, 2, 8, 7, 30));
	});

	it('picks the earlier of a repeated hour', () => {
		// 1:30 happens twice on 2026-11-01 in New York; first is 1:30 EDT = 05:30 UTC
		const t = zonedTimeToInstant({ year: 2026, month: 11, day: 1, hour: 1, minute: 30 }, NY);
		expect(t).toBe(Date.UTC(2026, 10, 1, 5, 30));
	});

	it('handles a half-hour offset zone', () => {
		// India is UTC+5:30
		const t = zonedTimeToInstant(
			{ year: 2026, month: 6, day: 1, hour: 8, minute: 0 },
			'Asia/Kolkata'
		);
		expect(t).toBe(Date.UTC(2026, 5, 1, 2, 30));
	});
});
