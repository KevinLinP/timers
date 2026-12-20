import { afterEach, describe, expect, it, vi } from 'vitest';
import { AlertSettings } from './alert-settings.svelte';

function memoryStore(initial: Record<string, string> = {}) {
	const data = { ...initial };
	return {
		data,
		getItem: (k: string) => data[k] ?? null,
		setItem: (k: string, v: string) => void (data[k] = v)
	};
}

function stubNotification(permission: NotificationPermission, answer: NotificationPermission) {
	vi.stubGlobal('Notification', {
		permission,
		requestPermission: vi.fn(() => Promise.resolve(answer))
	});
}

afterEach(() => vi.unstubAllGlobals());

describe('AlertSettings', () => {
	it('starts with sound on and notifications off', () => {
		const s = new AlertSettings(memoryStore());
		expect(s.sound).toBe(true);
		expect(s.notifications).toBe(false);
	});

	it('saves and restores the sound setting', () => {
		const store = memoryStore();
		new AlertSettings(store).setSound(false);
		expect(new AlertSettings(store).sound).toBe(false);
	});

	it('turns notifications on once the browser grants permission', async () => {
		stubNotification('default', 'granted');
		const store = memoryStore();
		const s = new AlertSettings(store);
		await s.setNotifications(true);
		expect(s.notifications).toBe(true);
		expect(s.notice).toBeNull();

		stubNotification('granted', 'granted');
		expect(new AlertSettings(store).notifications).toBe(true);
	});

	it('stays off and explains when permission is refused', async () => {
		stubNotification('default', 'denied');
		const s = new AlertSettings(memoryStore());
		await s.setNotifications(true);
		expect(s.notifications).toBe(false);
		expect(s.notice).toMatch(/blocked/i);
	});

	it('forgets saved notifications if permission was revoked', () => {
		const store = memoryStore({
			'timers.alerts': JSON.stringify({ sound: true, notifications: true })
		});
		stubNotification('denied', 'denied');
		expect(new AlertSettings(store).notifications).toBe(false);
	});

	it('explains when notifications are unsupported', async () => {
		const s = new AlertSettings(memoryStore());
		expect(s.notificationsSupported).toBe(false);
		await s.setNotifications(true);
		expect(s.notifications).toBe(false);
		expect(s.notice).toMatch(/support/i);
	});

	it('works without storage', () => {
		const s = new AlertSettings(null);
		expect(() => s.setSound(false)).not.toThrow();
	});
});
