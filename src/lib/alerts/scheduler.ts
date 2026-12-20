import type { Timer } from '../timers/types';
import { timerView } from '../timers/view';

/** setTimeout can't take delays past 2^31 − 1 ms (~24.8 days). */
const MAX_DELAY = 2 ** 31 - 1;

type Armed = {
	/** identifies one occurrence: timer id + planned end before pauses */
	key: string;
	/** actual end (with pauses) the timeout is aiming at */
	end: number;
	timer: Timer;
	handle: ReturnType<typeof setTimeout>;
};

export type AlertScheduler = {
	/** Call with the latest timers on every change (and when the page becomes visible). */
	sync(timers: readonly Timer[]): void;
	dispose(): void;
};

/**
 * One timeout per running timer, aimed at its next zero-crossing and re-aimed on every sync.
 * Each occurrence alerts once. Timers already past zero when first seen stay silent, so
 * reloading the page never replays old alerts.
 */
export function createAlertScheduler(
	onAlert: (timer: Timer) => void,
	now: () => number = Date.now
): AlertScheduler {
	const armed = new Map<string, Armed>();
	/** last occurrence that alerted, per timer */
	const fired = new Map<string, string>();

	function disarm(id: string): void {
		const entry = armed.get(id);
		if (!entry) return;
		clearTimeout(entry.handle);
		armed.delete(id);
	}

	function fire(id: string): void {
		const entry = armed.get(id);
		if (!entry) return;
		disarm(id);
		fired.set(id, entry.key);
		onAlert(entry.timer);
	}

	function wake(id: string): void {
		const entry = armed.get(id);
		if (!entry) return;
		// A timeout can wake a hair early; wait out the rest.
		if (now() < entry.end) entry.handle = setTimeout(() => wake(id), delayTo(entry.end));
		else fire(id);
	}

	function delayTo(end: number): number {
		return Math.min(Math.max(end - now(), 0), MAX_DELAY);
	}

	return {
		sync(timers) {
			const t = now();
			const live = new Set<string>();
			for (const timer of timers) {
				live.add(timer.id);
				const view = timerView(timer, t);
				if (view.baseEnd === null || view.actualEnd === null) {
					disarm(timer.id);
					continue;
				}
				const key = `${timer.id}:${view.baseEnd}`;
				const entry = armed.get(timer.id);

				if (view.status === 'running' && fired.get(timer.id) !== key) {
					if (entry && entry.key === key && entry.end === view.actualEnd) {
						entry.timer = timer;
						continue;
					}
					disarm(timer.id);
					const end = view.actualEnd;
					armed.set(timer.id, {
						key,
						end,
						timer,
						handle: setTimeout(() => wake(timer.id), delayTo(end))
					});
				} else if (view.status === 'overtime' && entry && entry.key === key) {
					// Its timeout never ran (suspended tab): alert now that we're back.
					entry.timer = timer;
					fire(timer.id);
				} else {
					disarm(timer.id);
				}
			}
			for (const id of [...armed.keys()]) if (!live.has(id)) disarm(id);
			for (const id of [...fired.keys()]) if (!live.has(id)) fired.delete(id);
		},
		dispose() {
			for (const id of [...armed.keys()]) disarm(id);
			fired.clear();
		}
	};
}
