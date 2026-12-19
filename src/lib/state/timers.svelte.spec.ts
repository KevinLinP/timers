import { describe, expect, it, vi } from 'vitest';
import { memoryTimerRepo } from '../data/memory';
import type { TimerRepo } from '../data/repo';
import { MIN, T0, durationTimer, targetTimer } from '../timers/test-helpers';
import type { Timer } from '../timers/types';
import { timerView } from '../timers/view';
import { TimersState } from './timers.svelte';

function setup(initial: Timer[] = [durationTimer()]) {
	let now = T0;
	const repo = memoryTimerRepo(initial, () => now);
	const state = new TimersState(repo, () => now);
	return {
		repo,
		state,
		advance: (ms: number) => {
			now += ms;
		},
		now: () => now
	};
}

describe('TimersState', () => {
	it('loads the live list from the repo', () => {
		const { state } = setup();
		expect(state.loaded).toBe(true);
		expect(state.timers.map((t) => t.id)).toEqual(['d1']);
	});

	it('is not loaded until the first snapshot', () => {
		const repo: TimerRepo = { ...memoryTimerRepo(), subscribe: () => () => {} };
		expect(new TimersState(repo).loaded).toBe(false);
	});

	it('creates timers and returns the id', () => {
		const { state, repo } = setup([]);
		const id = state.create({
			kind: 'duration',
			label: 'Eggs',
			color: null,
			icon: null,
			pinned: false,
			pauses: [],
			durationMs: 7 * MIN,
			startedAt: null
		});
		expect(state.get(id)?.label).toBe('Eggs');
		expect(repo.snapshot()).toHaveLength(1);
	});

	it('runs start → pause → resume through the repo', () => {
		const { state, advance, now } = setup();
		expect(state.act('d1', 'start')).toBe(true);
		advance(2 * MIN);
		expect(state.act('d1', 'pause')).toBe(true);
		advance(5 * MIN);
		expect(state.act('d1', 'resume')).toBe(true);

		const timer = state.get('d1')!;
		expect(timer.pauses).toEqual([{ pausedAt: T0 + 2 * MIN, resumedAt: T0 + 7 * MIN }]);
		expect(timerView(timer, now()).actualEnd).toBe(T0 + 15 * MIN);
	});

	it('returns false for actions that do not apply', () => {
		const { state } = setup([durationTimer(), targetTimer()]);
		expect(state.act('d1', 'pause')).toBe(false); // idle
		expect(state.act('t1', 'dismiss')).toBe(false); // not in overtime
		expect(state.act('missing', 'start')).toBe(false);
	});

	it('removes timers', () => {
		const { state } = setup();
		state.remove('d1');
		expect(state.timers).toEqual([]);
	});

	it('shows an error when a write fails', async () => {
		const repo = memoryTimerRepo([durationTimer()]);
		repo.update = () => Promise.reject(new Error('offline'));
		const state = new TimersState(repo);
		vi.spyOn(console, 'error').mockImplementation(() => {});

		state.update('d1', { label: 'x' });
		await vi.waitFor(() => expect(state.error).toBe('Could not save changes.'));
	});

	it('shows an error when the subscription fails', () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const repo: TimerRepo = {
			...memoryTimerRepo(),
			subscribe: (_onChange, onError) => {
				onError?.(new Error('permission-denied'));
				return () => {};
			}
		};
		expect(new TimersState(repo).error).toBe('Could not load timers.');
	});

	it('stops updating after dispose', () => {
		const { state, repo } = setup();
		state.dispose();
		void repo.remove('d1');
		expect(state.timers).toHaveLength(1);
	});
});
