import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MIN, SEC, T0, durationTimer, targetTimer } from '../timers/test-helpers';
import type { Timer } from '../timers/types';
import { createAlertScheduler } from './scheduler';

/** A duration timer started at T0 that ends 10 minutes later. */
const running = (overrides = {}) => durationTimer({ startedAt: T0, ...overrides });

describe('createAlertScheduler', () => {
	const onAlert = vi.fn<(timer: Timer) => void>();

	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(T0);
		onAlert.mockClear();
	});
	afterEach(() => vi.useRealTimers());

	function setup() {
		return createAlertScheduler(onAlert);
	}

	it('alerts once when a running timer reaches zero', () => {
		const s = setup();
		s.sync([running()]);

		vi.advanceTimersByTime(10 * MIN - 1);
		expect(onAlert).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		expect(onAlert).toHaveBeenCalledTimes(1);
		expect(onAlert).toHaveBeenCalledWith(expect.objectContaining({ id: 'd1' }));

		// Later syncs while in overtime don't repeat it.
		s.sync([running()]);
		vi.advanceTimersByTime(MIN);
		expect(onAlert).toHaveBeenCalledTimes(1);
	});

	it('stays silent for timers that are idle or already in overtime', () => {
		const s = setup();
		s.sync([durationTimer(), running({ id: 'late', startedAt: T0 - 20 * MIN })]);
		vi.advanceTimersByTime(60 * MIN);
		expect(onAlert).not.toHaveBeenCalled();
	});

	it('does not alert while paused, and re-aims after resume', () => {
		const s = setup();
		s.sync([running()]);

		vi.advanceTimersByTime(4 * MIN);
		const pausedAt = T0 + 4 * MIN;
		s.sync([running({ pauses: [{ pausedAt, resumedAt: null }] })]);
		vi.advanceTimersByTime(30 * MIN);
		expect(onAlert).not.toHaveBeenCalled();

		// Paused for 30 min, so the timer now ends at T0 + 40 min.
		const resumedAt = T0 + 34 * MIN;
		s.sync([running({ pauses: [{ pausedAt, resumedAt }] })]);
		vi.advanceTimersByTime(6 * MIN - 1);
		expect(onAlert).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		expect(onAlert).toHaveBeenCalledTimes(1);
	});

	it('re-aims when the duration is edited', () => {
		const s = setup();
		s.sync([running()]);
		s.sync([running({ durationMs: 2 * MIN })]);

		vi.advanceTimersByTime(2 * MIN);
		expect(onAlert).toHaveBeenCalledTimes(1);
	});

	it('cancels when the timer is reset or deleted', () => {
		const s = setup();
		s.sync([running()]);
		s.sync([durationTimer()]);
		vi.advanceTimersByTime(20 * MIN);
		expect(onAlert).not.toHaveBeenCalled();

		s.sync([running({ startedAt: Date.now() })]);
		s.sync([]);
		vi.advanceTimersByTime(20 * MIN);
		expect(onAlert).not.toHaveBeenCalled();
	});

	it('alerts again after a repeating timer is dismissed and rolls over', () => {
		const schedule = { mode: 'repeat' as const, hour: 12, minute: 5, days: [0, 1, 2, 3, 4, 5, 6] };
		const timer = (acknowledgedAt: number | null) => targetTimer({ schedule, acknowledgedAt });
		const s = setup();

		s.sync([timer(null)]);
		vi.advanceTimersByTime(5 * MIN);
		expect(onAlert).toHaveBeenCalledTimes(1);

		// Dismiss: the next occurrence is tomorrow at 12:05.
		s.sync([timer(Date.now())]);
		vi.advanceTimersByTime(24 * 60 * MIN);
		expect(onAlert).toHaveBeenCalledTimes(2);
	});

	it('alerts for a timer whose timeout was lost once it is synced again', () => {
		const s = setup();
		s.sync([running()]);
		// Simulate a suspended tab: time jumps without timeouts running.
		vi.setSystemTime(T0 + 11 * MIN);
		vi.clearAllTimers();

		s.sync([running()]);
		expect(onAlert).toHaveBeenCalledTimes(1);
	});

	it('waits out a timeout that wakes early', () => {
		const s = setup();
		s.sync([running({ durationMs: 10 * SEC })]);
		vi.advanceTimersByTime(10 * SEC);
		expect(onAlert).toHaveBeenCalledTimes(1);
	});

	it('handles targets farther away than the largest timeout delay', () => {
		const days = 40;
		const s = setup();
		s.sync([targetTimer({ schedule: { mode: 'once', at: T0 + days * 24 * 60 * MIN } })]);

		vi.advanceTimersByTime((days * 24 * 60 - 1) * MIN);
		expect(onAlert).not.toHaveBeenCalled();
		vi.advanceTimersByTime(MIN);
		expect(onAlert).toHaveBeenCalledTimes(1);
	});

	it('dispose cancels everything', () => {
		const s = setup();
		s.sync([running()]);
		s.dispose();
		vi.advanceTimersByTime(20 * MIN);
		expect(onAlert).not.toHaveBeenCalled();
	});
});
