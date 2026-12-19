import type { NewTimer, TimerRepo } from '../data/repo';
import * as actions from '../timers/actions';
import type { TimerPatch } from '../timers/actions';
import type { Timer } from '../timers/types';

export type TimerAction = 'start' | 'reset' | 'pause' | 'resume' | 'dismiss';

const ACTIONS: Record<TimerAction, (timer: Timer, now: number) => TimerPatch | null> = {
	start: actions.start,
	reset: (timer) => actions.reset(timer),
	pause: actions.pause,
	resume: actions.resume,
	dismiss: actions.dismiss
};

/** Live list of the user's timers plus the writes the UI needs. */
export class TimersState {
	timers = $state<Timer[]>([]);
	/** false until the first snapshot arrives */
	loaded = $state(false);
	error = $state<string | null>(null);

	#repo: TimerRepo;
	#now: () => number;
	#unsubscribe: () => void;

	constructor(repo: TimerRepo, now: () => number = Date.now) {
		this.#repo = repo;
		this.#now = now;
		this.#unsubscribe = repo.subscribe(
			(timers) => {
				this.timers = timers;
				this.loaded = true;
			},
			(error) => {
				this.error = 'Could not load timers.';
				console.error(error);
			}
		);
	}

	get(id: string): Timer | undefined {
		return this.timers.find((t) => t.id === id);
	}

	/** Returns the new timer's id. */
	create(timer: NewTimer): string {
		const { id, written } = this.#repo.create(timer);
		this.#track(written);
		return id;
	}

	update(id: string, patch: TimerPatch): void {
		this.#track(this.#repo.update(id, patch));
	}

	remove(id: string): void {
		this.#track(this.#repo.remove(id));
	}

	/** Runs a state transition; returns false if it doesn't apply right now. */
	act(id: string, action: TimerAction): boolean {
		const timer = this.get(id);
		if (!timer) return false;
		const patch = ACTIONS[action]($state.snapshot(timer), this.#now());
		if (!patch) return false;
		this.update(id, patch);
		return true;
	}

	dispose(): void {
		this.#unsubscribe();
	}

	#track(write: Promise<void>): void {
		write.catch((error: unknown) => {
			this.error = 'Could not save changes.';
			console.error(error);
		});
	}
}
