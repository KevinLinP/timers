import { describe, expect, it } from 'vitest';
import { sortTimers } from './sort';
import { HOUR, MIN, T0, durationTimer, targetTimer } from './test-helpers';

describe('sortTimers', () => {
	it('orders overtime, then least time left, then idle, then done', () => {
		const timers = [
			durationTimer({ id: 'idle', label: 'B idle' }),
			targetTimer({ id: 'done', acknowledgedAt: T0 + 2 * HOUR }),
			durationTimer({ id: 'later', startedAt: T0, durationMs: 30 * MIN }),
			durationTimer({ id: 'over', startedAt: T0 - HOUR }),
			durationTimer({
				id: 'paused-soon',
				startedAt: T0,
				pauses: [{ pausedAt: T0 + MIN, resumedAt: null }]
			}),
			durationTimer({ id: 'idle2', label: 'A idle' })
		];
		const ids = sortTimers(timers, T0 + 3 * HOUR - 50 * MIN).map((t) => t.id);
		// At T0+2h10m: 'later' is in overtime too, by less than 'over'.
		expect(ids).toEqual(['over', 'later', 'paused-soon', 'idle2', 'idle', 'done']);
	});

	it('does not mutate the input', () => {
		const timers = [durationTimer({ id: 'b', label: 'B' }), durationTimer({ id: 'a', label: 'A' })];
		sortTimers(timers, T0);
		expect(timers.map((t) => t.id)).toEqual(['b', 'a']);
	});
});
