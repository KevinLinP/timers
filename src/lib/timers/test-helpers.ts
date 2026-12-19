import type { DurationTimer, TargetTimer } from './types';

export const SEC = 1000;
export const MIN = 60 * SEC;
export const HOUR = 60 * MIN;

/** Fixed reference instant: 2026-06-01T12:00:00Z (a Monday). */
export const T0 = Date.UTC(2026, 5, 1, 12, 0, 0);

export function durationTimer(overrides: Partial<DurationTimer> = {}): DurationTimer {
	return {
		id: 'd1',
		kind: 'duration',
		label: 'Tea',
		color: null,
		icon: null,
		pinned: false,
		pauses: [],
		createdAt: T0 - HOUR,
		updatedAt: T0 - HOUR,
		durationMs: 10 * MIN,
		startedAt: null,
		...overrides
	};
}

export function targetTimer(overrides: Partial<TargetTimer> = {}): TargetTimer {
	return {
		id: 't1',
		kind: 'target',
		label: 'Leave',
		color: null,
		icon: null,
		pinned: false,
		pauses: [],
		createdAt: T0 - HOUR,
		updatedAt: T0 - HOUR,
		timeZone: 'UTC',
		schedule: { mode: 'once', at: T0 + HOUR },
		acknowledgedAt: null,
		...overrides
	};
}
