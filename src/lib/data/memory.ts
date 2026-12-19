import type { Timer } from '../timers/types';
import type { TimerRepo } from './repo';

/**
 * In-memory TimerRepo for tests. Like Firestore, writes notify subscribers
 * synchronously (optimistic local update).
 */
export function memoryTimerRepo(
	initial: Timer[] = [],
	now: () => number = Date.now
): TimerRepo & { snapshot(): Timer[] } {
	const timers = new Map(initial.map((t) => [t.id, t]));
	const listeners = new Set<(timers: Timer[]) => void>();
	let nextId = 1;

	const snapshot = () => [...timers.values()];
	const emit = () => {
		const list = snapshot();
		for (const l of listeners) l(list);
	};

	return {
		snapshot,

		subscribe(onChange) {
			listeners.add(onChange);
			onChange(snapshot());
			return () => listeners.delete(onChange);
		},

		create(timer) {
			const id = `mem-${nextId++}`;
			const t = now();
			timers.set(id, { ...timer, id, createdAt: t, updatedAt: t });
			emit();
			return { id, written: Promise.resolve() };
		},

		update(id, patch) {
			const current = timers.get(id);
			if (!current) return Promise.reject(new Error(`No timer ${id}`));
			timers.set(id, { ...current, ...patch, updatedAt: now() });
			emit();
			return Promise.resolve();
		},

		remove(id) {
			timers.delete(id);
			emit();
			return Promise.resolve();
		}
	};
}
