import { describe, expect, it } from 'vitest';
import { describeSchedule, formatClockTime, formatRemaining } from './format';
import { HOUR, MIN, SEC } from './test-helpers';

describe('formatRemaining', () => {
	it('shows M:SS under an hour', () => {
		expect(formatRemaining(5 * MIN + 7 * SEC)).toBe('5:07');
	});

	it('shows H:MM:SS from an hour', () => {
		expect(formatRemaining(26 * HOUR + 3 * MIN + 4 * SEC)).toBe('26:03:04');
	});

	it('rounds up while counting down', () => {
		expect(formatRemaining(400)).toBe('0:01');
		expect(formatRemaining(59 * SEC + 1)).toBe('1:00');
	});

	it('shows zero as +0:00 and overtime with a plus', () => {
		expect(formatRemaining(0)).toBe('+0:00');
		expect(formatRemaining(-(3 * MIN + 12 * SEC + 900))).toBe('+3:12');
	});
});

describe('formatClockTime', () => {
	it('formats in the given time zone', () => {
		const instant = Date.UTC(2026, 5, 1, 12, 10);
		expect(formatClockTime(instant, 'America/New_York', 'en-US')).toBe('8:10 AM');
	});
});

describe('describeSchedule', () => {
	const at = (hour: number, minute: number, days: number[]) =>
		describeSchedule({ mode: 'repeat', hour, minute, days }, 'UTC', 'en-US');

	it('names common day sets', () => {
		expect(at(8, 0, [0, 1, 2, 3, 4, 5, 6])).toBe('Daily at 8:00 AM');
		expect(at(8, 0, [1, 2, 3, 4, 5])).toBe('Weekdays at 8:00 AM');
		expect(at(22, 30, [0, 6])).toBe('Weekends at 10:30 PM');
	});

	it('lists other days Monday first', () => {
		expect(at(7, 5, [0, 3, 1])).toBe('Mon, Wed, Sun at 7:05 AM');
	});

	it('describes a one-off in its time zone', () => {
		const s = { mode: 'once' as const, at: Date.UTC(2026, 5, 1, 12, 10) };
		expect(describeSchedule(s, 'America/New_York', 'en-US')).toBe('Mon, Jun 1, 8:10 AM');
	});
});
