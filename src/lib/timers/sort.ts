import type { Timer, TimerStatus } from './types';
import { timerView } from './view';

const GROUP: Record<TimerStatus, number> = {
	overtime: 0,
	running: 1,
	paused: 1,
	idle: 2,
	done: 3
};

/**
 * Overtime first, then active timers by least time left, then idle and done
 * timers by label.
 */
export function sortTimers(timers: readonly Timer[], now: number): Timer[] {
	const keyed = timers.map((timer) => {
		const view = timerView(timer, now);
		return { timer, group: GROUP[view.status], remaining: view.remainingMs ?? 0 };
	});
	keyed.sort(
		(a, b) =>
			a.group - b.group ||
			a.remaining - b.remaining ||
			a.timer.label.localeCompare(b.timer.label) ||
			a.timer.id.localeCompare(b.timer.id)
	);
	return keyed.map((k) => k.timer);
}
