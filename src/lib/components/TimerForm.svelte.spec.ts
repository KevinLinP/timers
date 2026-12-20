import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HOUR, MIN, T0, durationTimer, targetTimer } from '../timers/test-helpers';
import type { Timer } from '../timers/types';
import TimerForm from './TimerForm.svelte';

// T0 = 2026-06-01 12:00 UTC
function setup(initial?: Timer) {
	const onSave = vi.fn();
	const onCancel = vi.fn();
	render(TimerForm, { initial, timeZone: 'UTC', now: () => T0, onSave, onCancel });
	return { onSave, onCancel };
}

async function typeLabel(text: string) {
	const label = screen.getByRole('textbox', { name: 'Label' });
	await userEvent.clear(label);
	await userEvent.type(label, text);
}

describe('TimerForm: create', () => {
	it('creates a duration timer', async () => {
		const { onSave } = setup();

		expect(screen.getByRole('heading')).toHaveTextContent('New timer');
		await typeLabel('Eggs');
		const minutes = screen.getByRole('spinbutton', { name: 'Minutes' });
		await userEvent.clear(minutes);
		await userEvent.type(minutes, '7');
		await userEvent.click(screen.getByRole('button', { name: 'Create' }));

		expect(onSave).toHaveBeenCalledWith({
			kind: 'duration',
			label: 'Eggs',
			color: null,
			icon: null,
			durationMs: 7 * MIN
		});
	});

	it('requires a label', async () => {
		const { onSave } = setup();

		await userEvent.click(screen.getByRole('button', { name: 'Create' }));

		expect(onSave).not.toHaveBeenCalled();
		expect(screen.getByText('Label is required.')).toBeInTheDocument();
		expect(screen.getByRole('textbox', { name: 'Label' })).toHaveAttribute('aria-invalid', 'true');
	});

	it('creates a one-off target timer', async () => {
		const { onSave } = setup();

		await userEvent.click(screen.getByRole('radio', { name: 'Until a time' }));
		await typeLabel('Leave');
		await fireEvent.input(screen.getByLabelText('Time'), { target: { value: '18:30' } });
		await fireEvent.input(screen.getByLabelText('Date'), { target: { value: '2026-06-02' } });
		await userEvent.click(screen.getByRole('button', { name: 'Create' }));

		expect(onSave).toHaveBeenCalledWith({
			kind: 'target',
			label: 'Leave',
			color: null,
			icon: null,
			timeZone: 'UTC',
			schedule: { mode: 'once', at: Date.UTC(2026, 5, 2, 18, 30) }
		});
	});

	it('creates a repeating target timer on chosen days', async () => {
		const { onSave } = setup();

		await userEvent.click(screen.getByRole('radio', { name: 'Until a time' }));
		await typeLabel('Wake');
		await fireEvent.input(screen.getByLabelText('Time'), { target: { value: '07:15' } });
		await userEvent.click(screen.getByRole('checkbox', { name: 'Repeat' }));
		expect(screen.queryByLabelText('Date')).not.toBeInTheDocument();
		for (const day of ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']) {
			expect(screen.getByRole('button', { name: day })).toHaveAttribute('aria-pressed', 'false');
		}
		for (const day of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']) {
			await userEvent.click(screen.getByRole('button', { name: day }));
		}
		expect(screen.getByRole('button', { name: 'Mon' })).toHaveAttribute('aria-pressed', 'true');
		expect(screen.getByRole('button', { name: 'Sat' })).toHaveAttribute('aria-pressed', 'false');
		await userEvent.click(screen.getByRole('button', { name: 'Create' }));

		expect(onSave).toHaveBeenCalledWith(
			expect.objectContaining({
				kind: 'target',
				schedule: { mode: 'repeat', hour: 7, minute: 15, days: [1, 2, 3, 4, 5] }
			})
		);
	});

	it('rejects a past one-off time', async () => {
		const { onSave } = setup();

		await userEvent.click(screen.getByRole('radio', { name: 'Until a time' }));
		await typeLabel('Late');
		await fireEvent.input(screen.getByLabelText('Time'), { target: { value: '09:00' } });
		await fireEvent.input(screen.getByLabelText('Date'), { target: { value: '2026-06-01' } });
		await userEvent.click(screen.getByRole('button', { name: 'Create' }));

		expect(onSave).not.toHaveBeenCalled();
		expect(screen.getByText('Pick a time in the future.')).toBeInTheDocument();
	});

	it('saves the chosen color and icon', async () => {
		const { onSave } = setup();

		await typeLabel('Tea');
		await userEvent.click(screen.getByRole('radio', { name: 'Blue' }));
		await userEvent.click(screen.getByRole('button', { name: '🍵' }));
		expect(screen.getByRole('button', { name: '🍵' })).toHaveAttribute('aria-pressed', 'true');
		await userEvent.click(screen.getByRole('button', { name: 'Create' }));

		expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ color: 'blue', icon: '🍵' }));
	});

	it('accepts a custom emoji', async () => {
		const { onSave } = setup();

		await typeLabel('Plants');
		await userEvent.type(screen.getByRole('textbox', { name: 'Other emoji' }), '🪴');
		await userEvent.click(screen.getByRole('button', { name: 'Create' }));

		expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ icon: '🪴' }));
	});

	it('cancels', async () => {
		const { onCancel } = setup();

		await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
		expect(onCancel).toHaveBeenCalledOnce();
	});
});

describe('TimerForm: edit', () => {
	it('prefills the timer and hides the type switch', () => {
		setup(durationTimer({ durationMs: HOUR + 30_000, color: 'green' }));

		expect(screen.getByRole('heading')).toHaveTextContent('Edit timer');
		expect(screen.queryByRole('radio', { name: 'Until a time' })).not.toBeInTheDocument();
		expect(screen.getByRole('textbox', { name: 'Label' })).toHaveValue('Tea');
		expect(screen.getByRole('spinbutton', { name: 'Hours' })).toHaveValue(1);
		expect(screen.getByRole('spinbutton', { name: 'Seconds' })).toHaveValue(30);
		expect(screen.getByRole('radio', { name: 'Green' })).toBeChecked();
	});

	it('saves changes', async () => {
		const { onSave } = setup(targetTimer({ schedule: { mode: 'once', at: T0 + HOUR } }));

		await typeLabel('Leave now');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		expect(onSave).toHaveBeenCalledWith(
			expect.objectContaining({
				label: 'Leave now',
				schedule: { mode: 'once', at: T0 + HOUR }
			})
		);
	});
});
