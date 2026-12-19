import { describe, expect, it } from 'vitest';
import { addPause, closePause, isPaused, pausedMs } from './pauses';
import { MIN, T0 } from './test-helpers';

describe('pauses', () => {
	it('is not paused with no pauses', () => {
		expect(isPaused([])).toBe(false);
		expect(pausedMs([], T0)).toBe(0);
	});

	it('sums closed pauses', () => {
		const pauses = [
			{ pausedAt: T0, resumedAt: T0 + 2 * MIN },
			{ pausedAt: T0 + 5 * MIN, resumedAt: T0 + 6 * MIN }
		];
		expect(isPaused(pauses)).toBe(false);
		expect(pausedMs(pauses, T0 + 10 * MIN)).toBe(3 * MIN);
	});

	it('counts an open pause up to now', () => {
		const pauses = [
			{ pausedAt: T0, resumedAt: T0 + MIN },
			{ pausedAt: T0 + 5 * MIN, resumedAt: null }
		];
		expect(isPaused(pauses)).toBe(true);
		expect(pausedMs(pauses, T0 + 8 * MIN)).toBe(4 * MIN);
	});

	it('addPause appends an open pause, once', () => {
		const once = addPause([], T0);
		expect(once).toEqual([{ pausedAt: T0, resumedAt: null }]);
		expect(addPause(once, T0 + MIN)).toEqual(once);
	});

	it('closePause closes the open pause without mutating', () => {
		const open = addPause([], T0);
		const closed = closePause(open, T0 + MIN);
		expect(closed).toEqual([{ pausedAt: T0, resumedAt: T0 + MIN }]);
		expect(open[0].resumedAt).toBeNull();
		expect(closePause(closed, T0 + 2 * MIN)).toEqual(closed);
	});
});
