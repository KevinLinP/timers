// Core timer types. All times are epoch milliseconds; the data layer converts
// to/from Firestore Timestamps so this module stays free of Firebase.

export type Pause = {
	pausedAt: number;
	/** null while the timer is paused right now */
	resumedAt: number | null;
};

export type TimerBase = {
	id: string;
	/** required, non-empty */
	label: string;
	/** palette key, e.g. 'blue' */
	color: string | null;
	/** emoji */
	icon: string | null;
	/** future: which timer the watch complication shows */
	pinned: boolean;
	/** oldest first; cleared on reset / dismiss */
	pauses: Pause[];
	createdAt: number;
	updatedAt: number;
};

export type TargetSchedule =
	| { mode: 'once'; at: number }
	| {
			mode: 'repeat';
			hour: number;
			minute: number;
			/** 0 = Sunday … 6 = Saturday */
			days: number[];
	  };

export type TargetTimer = TimerBase & {
	kind: 'target';
	/** IANA time zone, captured at creation */
	timeZone: string;
	schedule: TargetSchedule;
	/** last dismiss; the next occurrence is computed after this */
	acknowledgedAt: number | null;
};

export type DurationTimer = TimerBase & {
	kind: 'duration';
	durationMs: number;
	/** null = idle (not started) */
	startedAt: number | null;
};

export type Timer = TargetTimer | DurationTimer;

export type TimerStatus =
	/** duration timer not started */
	| 'idle'
	/** counting down */
	| 'running'
	| 'paused'
	/** past zero, counting up until reset / dismissed */
	| 'overtime'
	/** one-off target timer that was dismissed */
	| 'done';
