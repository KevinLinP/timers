// Pure state transitions. Each returns the fields to write, or null when the
// action does not apply in the timer's current state.

import { addPause, closePause } from './pauses';
import type { DurationTimer, TargetTimer, Timer } from './types';
import { timerView } from './view';

export type TimerPatch = Partial<Omit<DurationTimer, 'kind' | 'id'>> &
	Partial<Omit<TargetTimer, 'kind' | 'id'>>;

/** Start an idle duration timer. */
export function start(timer: Timer, now: number): TimerPatch | null {
	if (timer.kind !== 'duration' || timer.startedAt !== null) return null;
	return { startedAt: now, pauses: [] };
}

/** Back to idle; clears pauses. */
export function reset(timer: Timer): TimerPatch | null {
	if (timer.kind !== 'duration' || timer.startedAt === null) return null;
	return { startedAt: null, pauses: [] };
}

/** Pause a timer that is counting down (not allowed in overtime). */
export function pause(timer: Timer, now: number): TimerPatch | null {
	if (timerView(timer, now).status !== 'running') return null;
	return { pauses: addPause(timer.pauses, now) };
}

/** Resume a paused timer; its end moves later by the paused time. */
export function resume(timer: Timer, now: number): TimerPatch | null {
	if (timerView(timer, now).status !== 'paused') return null;
	return { pauses: closePause(timer.pauses, now) };
}

/**
 * Dismiss a target timer in overtime. Repeating timers roll to the next
 * occurrence after now; one-off timers become done. Clears pauses.
 */
export function dismiss(timer: Timer, now: number): TimerPatch | null {
	if (timer.kind !== 'target' || timerView(timer, now).status !== 'overtime') return null;
	return { acknowledgedAt: now, pauses: [] };
}
