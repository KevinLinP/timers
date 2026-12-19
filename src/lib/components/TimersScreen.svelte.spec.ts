import { render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { memoryTimerRepo } from '../data/memory';
import { TimersState } from '../state/timers.svelte';
import { MIN, T0, durationTimer } from '../timers/test-helpers';
import type { Timer } from '../timers/types';
import TimersScreen from './TimersScreen.svelte';

function setup(initial: Timer[] = [], confirmDelete = vi.fn(() => true)) {
	const repo = memoryTimerRepo(initial, () => T0);
	const timers = new TimersState(repo, () => T0);
	render(TimersScreen, { timers, now: T0, timeZone: 'UTC', confirmDelete });
	return { repo, timers, confirmDelete };
}

const card = (name: string) => screen.getByRole('article', { name });

describe('TimersScreen', () => {
	it('shows an empty state', () => {
		setup();
		expect(screen.getByText('No timers yet.')).toBeInTheDocument();
	});

	it('creates a timer from the form', async () => {
		const { repo } = setup();

		await userEvent.click(screen.getByRole('button', { name: '+ New timer' }));
		await userEvent.type(screen.getByRole('textbox', { name: 'Label' }), 'Pasta');
		await userEvent.click(screen.getByRole('button', { name: 'Create' }));

		expect(within(card('Pasta')).getByRole('timer')).toHaveTextContent('5:00');
		expect(repo.snapshot()).toEqual([
			expect.objectContaining({ kind: 'duration', label: 'Pasta', pauses: [], startedAt: null })
		]);
	});

	it('starts a timer from its card', async () => {
		setup([durationTimer()]);

		await userEvent.click(within(card('Tea')).getByRole('button', { name: 'Start' }));

		expect(within(card('Tea')).getByRole('button', { name: 'Pause' })).toBeInTheDocument();
	});

	it('edits a timer', async () => {
		const { repo } = setup([durationTimer()]);

		await userEvent.click(within(card('Tea')).getByRole('button', { name: 'Edit' }));
		const label = screen.getByRole('textbox', { name: 'Label' });
		await userEvent.clear(label);
		await userEvent.type(label, 'Green tea');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		expect(card('Green tea')).toBeInTheDocument();
		expect(repo.snapshot()[0]).toMatchObject({ id: 'd1', label: 'Green tea' });
	});

	it('deletes a timer after confirming', async () => {
		const { confirmDelete } = setup([durationTimer()]);

		await userEvent.click(within(card('Tea')).getByRole('button', { name: 'Delete' }));

		expect(confirmDelete).toHaveBeenCalledOnce();
		expect(screen.queryByRole('article')).not.toBeInTheDocument();
	});

	it('keeps a timer when delete is not confirmed', async () => {
		setup(
			[durationTimer()],
			vi.fn(() => false)
		);

		await userEvent.click(within(card('Tea')).getByRole('button', { name: 'Delete' }));

		expect(card('Tea')).toBeInTheDocument();
	});

	it('lists timers with the least time left first', () => {
		setup([
			durationTimer({ id: 'a', label: 'Long', startedAt: T0, durationMs: 30 * MIN }),
			durationTimer({ id: 'b', label: 'Idle' }),
			durationTimer({ id: 'c', label: 'Short', startedAt: T0, durationMs: 2 * MIN })
		]);

		const names = screen.getAllByRole('article').map((a) => a.getAttribute('aria-label'));
		expect(names).toEqual(['Short', 'Long', 'Idle']);
	});
});
