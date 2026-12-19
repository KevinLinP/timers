import { describe, expect, it } from 'vitest';
import { formatClockTime, formatRemaining } from './format';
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
