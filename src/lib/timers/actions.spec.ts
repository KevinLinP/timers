import { describe, expect, it } from 'vitest';
import { dismiss, pause, reset, resume, start } from './actions';
import { HOUR, MIN, T0, durationTimer, targetTimer } from './test-helpers';
import { timerView } from './view';

describe('actions: duration', () => {
	it('start sets startedAt and clears pauses', () => {
		expect(start(durationTimer(), T0)).toEqual({ startedAt: T0, pauses: [] });
	});

	it('start does nothing when already started', () => {
		expect(start(durationTimer({ startedAt: T0 }), T0)).toBeNull();
	});

	it('reset returns to idle and clears pauses', () => {
		const t = durationTimer({ startedAt: T0, pauses: [{ pausedAt: T0, resumedAt: null }] });
		expect(reset(t)).toEqual({ startedAt: null, pauses: [] });
		expect(reset(durationTimer())).toBeNull();
	});

	it('pause then resume pushes the end back by the paused time', () => {
		let t = durationTimer({ startedAt: T0 });
		t = { ...t, ...pause(t, T0 + 2 * MIN) };
		expect(timerView(t, T0 + 3 * MIN).status).toBe('paused');
		t = { ...t, ...resume(t, T0 + 7 * MIN) };
		const v = timerView(t, T0 + 7 * MIN);
		expect(v.status).toBe('running');
		expect(v.actualEnd).toBe(T0 + 15 * MIN);
		expect(t.pauses).toEqual([{ pausedAt: T0 + 2 * MIN, resumedAt: T0 + 7 * MIN }]);
	});

	it('cannot pause when idle, paused, or in overtime', () => {
		expect(pause(durationTimer(), T0)).toBeNull();
		const paused = durationTimer({ startedAt: T0, pauses: [{ pausedAt: T0, resumedAt: null }] });
		expect(pause(paused, T0 + MIN)).toBeNull();
		expect(pause(durationTimer({ startedAt: T0 }), T0 + 11 * MIN)).toBeNull();
	});

	it('cannot resume when not paused', () => {
		expect(resume(durationTimer({ startedAt: T0 }), T0 + MIN)).toBeNull();
	});

	it('dismiss does not apply to duration timers', () => {
		expect(dismiss(durationTimer({ startedAt: T0 }), T0 + HOUR)).toBeNull();
	});
});

describe('actions: target', () => {
	it('can pause and resume a target timer', () => {
		let t = targetTimer();
		t = { ...t, ...pause(t, T0) };
		t = { ...t, ...resume(t, T0 + 10 * MIN) };
		expect(timerView(t, T0 + 10 * MIN).actualEnd).toBe(T0 + 70 * MIN);
	});

	it('dismiss only applies in overtime', () => {
		expect(dismiss(targetTimer(), T0)).toBeNull();
		expect(dismiss(targetTimer(), T0 + 2 * HOUR)).toEqual({
			acknowledgedAt: T0 + 2 * HOUR,
			pauses: []
		});
	});

	it('dismissing a repeating timer rolls it to the next occurrence and clears pauses', () => {
		let t = targetTimer({
			schedule: { mode: 'repeat', hour: 8, minute: 0, days: [0, 1, 2, 3, 4, 5, 6] },
			createdAt: Date.UTC(2026, 5, 1, 6, 0),
			pauses: [{ pausedAt: Date.UTC(2026, 5, 1, 7, 0), resumedAt: Date.UTC(2026, 5, 1, 7, 30) }]
		});
		const now = Date.UTC(2026, 5, 1, 8, 45);
		expect(timerView(t, now).status).toBe('overtime');
		t = { ...t, ...dismiss(t, now) };
		const v = timerView(t, now);
		expect(v.status).toBe('running');
		expect(v.actualEnd).toBe(Date.UTC(2026, 5, 2, 8, 0));
		expect(t.pauses).toEqual([]);
	});

	it('skips an occurrence that pauses pushed past', () => {
		// Paused 25 hours: actual end lands after the next day's 8:00.
		let t = targetTimer({
			schedule: { mode: 'repeat', hour: 8, minute: 0, days: [0, 1, 2, 3, 4, 5, 6] },
			createdAt: Date.UTC(2026, 5, 1, 6, 0),
			pauses: [{ pausedAt: Date.UTC(2026, 5, 1, 7, 0), resumedAt: Date.UTC(2026, 5, 2, 8, 0) }]
		});
		const now = Date.UTC(2026, 5, 2, 9, 30);
		expect(timerView(t, now).status).toBe('overtime');
		t = { ...t, ...dismiss(t, now) };
		expect(timerView(t, now).actualEnd).toBe(Date.UTC(2026, 5, 3, 8, 0));
	});
});
