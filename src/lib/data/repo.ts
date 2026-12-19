import type { TimerPatch } from '../timers/actions';
import type { Timer } from '../timers/types';

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** A timer before it is saved: the repo assigns id and timestamps. */
export type NewTimer = DistributiveOmit<Timer, 'id' | 'createdAt' | 'updatedAt'>;

/**
 * Storage for the signed-in user's timers.
 *
 * Writes apply locally right away (subscribers see them at once), so callers
 * should not await them before updating the UI: offline, the promises only
 * settle once the write reaches the server.
 */
export interface TimerRepo {
	/** Live list of timers; returns an unsubscribe function. */
	subscribe(onChange: (timers: Timer[]) => void, onError?: (error: Error) => void): () => void;
	/** Returns the new id at once; `written` settles when the server confirms. */
	create(timer: NewTimer): { id: string; written: Promise<void> };
	update(id: string, patch: TimerPatch): Promise<void>;
	remove(id: string): Promise<void>;
}
