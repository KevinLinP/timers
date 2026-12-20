import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Sound } from '../alerts/sound';
import { AlertSettings as Settings } from '../state/alert-settings.svelte';
import AlertSettings from './AlertSettings.svelte';

afterEach(() => vi.unstubAllGlobals());

function setup() {
	const sound = new Sound(() => null);
	const unlock = vi.spyOn(sound, 'unlock');
	const play = vi.spyOn(sound, 'play');
	const settings = new Settings(null);
	render(AlertSettings, { settings, sound });
	return { settings, unlock, play };
}

describe('AlertSettings', () => {
	it('plays a test beep when sound is turned on, and unlocks audio', async () => {
		const { settings, unlock, play } = setup();
		const box = screen.getByRole('checkbox', { name: 'Sound' });
		expect(box).toBeChecked();

		await userEvent.click(box);
		expect(settings.sound).toBe(false);
		expect(play).not.toHaveBeenCalled();

		await userEvent.click(box);
		expect(settings.sound).toBe(true);
		expect(unlock).toHaveBeenCalled();
		expect(play).toHaveBeenCalledOnce();
	});

	it('asks for notification permission from the toggle', async () => {
		const requestPermission = vi.fn(() => Promise.resolve('granted'));
		vi.stubGlobal('Notification', { permission: 'default', requestPermission });
		const { settings } = setup();

		await userEvent.click(screen.getByRole('checkbox', { name: 'Notifications' }));

		expect(requestPermission).toHaveBeenCalledOnce();
		expect(settings.notifications).toBe(true);
	});

	it('explains when permission is blocked', async () => {
		vi.stubGlobal('Notification', {
			permission: 'default',
			requestPermission: vi.fn(() => Promise.resolve('denied'))
		});
		setup();

		await userEvent.click(screen.getByRole('checkbox', { name: 'Notifications' }));

		expect(await screen.findByRole('status')).toHaveTextContent(/blocked/i);
		expect(screen.getByRole('checkbox', { name: 'Notifications' })).not.toBeChecked();
	});

	it('disables notifications where the browser has none', () => {
		setup();
		expect(screen.getByRole('checkbox', { name: 'Notifications' })).toBeDisabled();
		expect(screen.getByText(/doesn’t support notifications/)).toBeInTheDocument();
	});
});
