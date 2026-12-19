import { describe, expect, it } from 'vitest';
import { HOUR, MIN, T0, durationTimer, targetTimer } from './test-helpers';
import { timerView } from './view';

describe('timerView: duration', () => {
	it('is idle before start', () => {
		expect(timerView(durationTimer(), T0)).toEqual({
			status: 'idle',
			baseEnd: null,
			actualEnd: null,
			remainingMs: null
		});
	});

	it('counts down while running', () => {
		const v = timerView(durationTimer({ startedAt: T0 }), T0 + 3 * MIN);
		expect(v.status).toBe('running');
		expect(v.actualEnd).toBe(T0 + 10 * MIN);
		expect(v.remainingMs).toBe(7 * MIN);
	});

	it('is in overtime at and after zero', () => {
		const t = durationTimer({ startedAt: T0 });
		expect(timerView(t, T0 + 10 * MIN).status).toBe('overtime');
		expect(timerView(t, T0 + 12 * MIN).remainingMs).toBe(-2 * MIN);
	});

	it('freezes remaining time while paused and pushes the end later', () => {
		const t = durationTimer({
			startedAt: T0,
			pauses: [{ pausedAt: T0 + 2 * MIN, resumedAt: null }]
		});
		const a = timerView(t, T0 + 5 * MIN);
		const b = timerView(t, T0 + 50 * MIN);
		expect(a.status).toBe('paused');
		expect(a.remainingMs).toBe(8 * MIN);
		expect(b.remainingMs).toBe(8 * MIN);
		expect(b.actualEnd).toBe(T0 + 58 * MIN);
	});

	it('adds every closed pause to the end', () => {
		const t = durationTimer({
			startedAt: T0,
			pauses: [
				{ pausedAt: T0 + MIN, resumedAt: T0 + 3 * MIN },
				{ pausedAt: T0 + 4 * MIN, resumedAt: T0 + 5 * MIN }
			]
		});
		const v = timerView(t, T0 + 6 * MIN);
		expect(v.status).toBe('running');
		expect(v.baseEnd).toBe(T0 + 10 * MIN);
		expect(v.actualEnd).toBe(T0 + 13 * MIN);
		expect(v.remainingMs).toBe(7 * MIN);
	});
});

describe('timerView: target', () => {
	it('counts down to a one-off time', () => {
		const v = timerView(targetTimer(), T0);
		expect(v.status).toBe('running');
		expect(v.remainingMs).toBe(HOUR);
	});

	it('pauses push a target time later too', () => {
		const t = targetTimer({ pauses: [{ pausedAt: T0, resumedAt: T0 + 10 * MIN }] });
		const v = timerView(t, T0 + 30 * MIN);
		expect(v.actualEnd).toBe(T0 + 70 * MIN);
		expect(v.remainingMs).toBe(40 * MIN);
	});

	it('is in overtime after the time passes, until dismissed', () => {
		expect(timerView(targetTimer(), T0 + 2 * HOUR).status).toBe('overtime');
	});

	it('is done after a one-off is dismissed', () => {
		const t = targetTimer({ acknowledgedAt: T0 + 2 * HOUR });
		expect(timerView(t, T0 + 3 * HOUR).status).toBe('done');
	});

	it('becomes active again when a done one-off is moved to a later time', () => {
		const t = targetTimer({
			acknowledgedAt: T0 + 2 * HOUR,
			schedule: { mode: 'once', at: T0 + 5 * HOUR }
		});
		expect(timerView(t, T0 + 3 * HOUR).status).toBe('running');
	});

	it('repeating: counts from acknowledgedAt, rolling to the next occurrence', () => {
		const t = targetTimer({
			schedule: { mode: 'repeat', hour: 8, minute: 0, days: [0, 1, 2, 3, 4, 5, 6] },
			acknowledgedAt: Date.UTC(2026, 5, 1, 8, 5)
		});
		const v = timerView(t, T0);
		expect(v.status).toBe('running');
		expect(v.actualEnd).toBe(Date.UTC(2026, 5, 2, 8, 0));
	});

	it('repeating: stays in overtime past the next day until dismissed', () => {
		const t = targetTimer({
			schedule: { mode: 'repeat', hour: 8, minute: 0, days: [0, 1, 2, 3, 4, 5, 6] },
			createdAt: Date.UTC(2026, 5, 1, 7, 0)
		});
		const v = timerView(t, Date.UTC(2026, 5, 2, 9, 0));
		expect(v.status).toBe('overtime');
		expect(v.actualEnd).toBe(Date.UTC(2026, 5, 1, 8, 0));
	});

	it('repeating with no days is idle', () => {
		const t = targetTimer({ schedule: { mode: 'repeat', hour: 8, minute: 0, days: [] } });
		expect(timerView(t, T0).status).toBe('idle');
	});
});
