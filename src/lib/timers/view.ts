import { isPaused, pausedMs } from './pauses';
import { nextOccurrence } from './target';
import type { Timer, TimerStatus } from './types';

export type TimerView = {
	status: TimerStatus;
	/** planned end before pauses; null when idle / done / no schedule */
	baseEnd: number | null;
	/** baseEnd + paused time (moves later while paused) */
	actualEnd: number | null;
	/** actualEnd − now; negative = overtime; frozen while paused */
	remainingMs: number | null;
};

/** Planned end before pauses. */
export function baseEnd(timer: Timer): number | null {
	if (timer.kind === 'duration') {
		return timer.startedAt === null ? null : timer.startedAt + timer.durationMs;
	}
	return nextOccurrence(timer.schedule, timer.timeZone, timer.acknowledgedAt ?? timer.createdAt);
}

function isDone(timer: Timer): boolean {
	return (
		timer.kind === 'target' &&
		timer.schedule.mode === 'once' &&
		timer.acknowledgedAt !== null &&
		timer.acknowledgedAt >= timer.schedule.at
	);
}

/** Everything the UI needs to show a timer at `now`. */
export function timerView(timer: Timer, now: number): TimerView {
	if (isDone(timer)) {
		return { status: 'done', baseEnd: null, actualEnd: null, remainingMs: null };
	}
	const base = baseEnd(timer);
	if (base === null) {
		return { status: 'idle', baseEnd: null, actualEnd: null, remainingMs: null };
	}
	const actualEnd = base + pausedMs(timer.pauses, now);
	const remainingMs = actualEnd - now;
	let status: TimerStatus;
	if (isPaused(timer.pauses)) status = 'paused';
	else if (remainingMs <= 0) status = 'overtime';
	else status = 'running';
	return { status, baseEnd: base, actualEnd, remainingMs };
}
