import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HOUR, MIN, T0, durationTimer, targetTimer } from '../timers/test-helpers';
import type { Timer } from '../timers/types';
import TimerCard from './TimerCard.svelte';

function setup(timer: Timer, now = T0) {
	const props = { timer, now, onAction: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn() };
	const result = render(TimerCard, props);
	const buttons = () =>
		screen
			.getAllByRole('button')
			.map((b) => b.textContent?.trim())
			.filter((t) => t !== 'Edit' && t !== 'Delete');
	return { ...props, ...result, buttons, card: () => screen.getByRole('article') };
}

describe('TimerCard: duration', () => {
	it('shows the full duration and Start when idle', async () => {
		const { buttons, onAction } = setup(durationTimer({ icon: '🍵' }));

		expect(screen.getByRole('heading')).toHaveTextContent('🍵Tea');
		expect(screen.getByRole('timer')).toHaveTextContent('10:00');
		expect(screen.getByText('Ready')).toBeInTheDocument();
		expect(buttons()).toEqual(['Start']);

		await userEvent.click(screen.getByRole('button', { name: 'Start' }));
		expect(onAction).toHaveBeenCalledWith('start');
	});

	it('counts down with Pause and Reset while running', () => {
		const { buttons, card } = setup(durationTimer({ startedAt: T0 }), T0 + 3 * MIN);

		expect(screen.getByRole('timer')).toHaveTextContent('7:00');
		expect(card()).toHaveTextContent(/Ends /);
		expect(buttons()).toEqual(['Pause', 'Reset']);
	});

	it('updates when now changes', async () => {
		const timer = durationTimer({ startedAt: T0 });
		const { rerender } = setup(timer, T0);
		await rerender({ timer, now: T0 + 61_000 });

		expect(screen.getByRole('timer')).toHaveTextContent('8:59');
	});

	it('shows Paused with Resume and Reset', async () => {
		const { buttons, onAction } = setup(
			durationTimer({ startedAt: T0, pauses: [{ pausedAt: T0 + MIN, resumedAt: null }] }),
			T0 + 5 * MIN
		);

		expect(screen.getByRole('timer')).toHaveTextContent('9:00');
		expect(screen.getByText('Paused')).toBeInTheDocument();
		expect(buttons()).toEqual(['Resume', 'Reset']);

		await userEvent.click(screen.getByRole('button', { name: 'Resume' }));
		expect(onAction).toHaveBeenCalledWith('resume');
	});

	it('shows overtime with a plus and only Reset', () => {
		const { buttons, card } = setup(durationTimer({ startedAt: T0 }), T0 + 12 * MIN);

		expect(screen.getByRole('timer')).toHaveTextContent('+2:00');
		expect(card()).toHaveAttribute('data-status', 'overtime');
		expect(card()).toHaveTextContent(/Ended /);
		expect(buttons()).toEqual(['Reset']);
	});
});

describe('TimerCard: target', () => {
	it('shows the schedule and only Pause while counting down', () => {
		const { buttons, card } = setup(
			targetTimer({ schedule: { mode: 'repeat', hour: 13, minute: 0, days: [1, 2, 3, 4, 5] } })
		);

		expect(screen.getByRole('timer')).toHaveTextContent('1:00:00');
		expect(card()).toHaveTextContent('Weekdays at 1:00 PM');
		expect(card()).not.toHaveTextContent(/Ends /);
		expect(buttons()).toEqual(['Pause']);
	});

	it('shows the pushed-back end once pauses moved it', () => {
		const { card } = setup(
			targetTimer({ pauses: [{ pausedAt: T0, resumedAt: T0 + 10 * MIN }] }),
			T0 + 10 * MIN
		);

		expect(card()).toHaveTextContent(/Ends /);
	});

	it('offers Dismiss in overtime', async () => {
		const { buttons, onAction } = setup(targetTimer(), T0 + 2 * HOUR);

		expect(buttons()).toEqual(['Dismiss']);
		await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
		expect(onAction).toHaveBeenCalledWith('dismiss');
	});

	it('shows Done with no actions after a one-off is dismissed', () => {
		const { buttons } = setup(targetTimer({ acknowledgedAt: T0 + 2 * HOUR }), T0 + 3 * HOUR);

		expect(screen.getByText(/Done/)).toBeInTheDocument();
		expect(screen.getByRole('timer')).toHaveTextContent('—');
		expect(buttons()).toEqual([]);
	});
});

describe('TimerCard: common', () => {
	it('calls onEdit and onDelete', async () => {
		const { onEdit, onDelete } = setup(durationTimer());

		await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
		await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
		expect(onEdit).toHaveBeenCalledOnce();
		expect(onDelete).toHaveBeenCalledOnce();
	});

	it('uses the color as an accent', () => {
		const { card } = setup(durationTimer({ color: 'blue' }));

		expect(card()).toHaveClass('border-l-blue-500');
	});
});
