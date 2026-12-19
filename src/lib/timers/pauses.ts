import type { Pause } from './types';

/** True when the last pause has not been resumed yet. */
export function isPaused(pauses: readonly Pause[]): boolean {
	const last = pauses.at(-1);
	return last !== undefined && last.resumedAt === null;
}

/** Total paused time; an open pause counts up to `now`. */
export function pausedMs(pauses: readonly Pause[], now: number): number {
	let total = 0;
	for (const p of pauses) {
		total += Math.max(0, (p.resumedAt ?? now) - p.pausedAt);
	}
	return total;
}

/** Returns a new list with an open pause appended (unchanged if already paused). */
export function addPause(pauses: readonly Pause[], now: number): Pause[] {
	if (isPaused(pauses)) return [...pauses];
	return [...pauses, { pausedAt: now, resumedAt: null }];
}

/** Returns a new list with the open pause closed (unchanged if not paused). */
export function closePause(pauses: readonly Pause[], now: number): Pause[] {
	if (!isPaused(pauses)) return [...pauses];
	const last = pauses[pauses.length - 1];
	return [...pauses.slice(0, -1), { pausedAt: last.pausedAt, resumedAt: now }];
}
