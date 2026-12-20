import { afterEach, describe, expect, it, vi } from 'vitest';
import { durationTimer } from '../timers/test-helpers';
import {
	notificationPermission,
	requestNotificationPermission,
	showTimerNotification
} from './notify';

function stubNotification(permission: NotificationPermission, granted: NotificationPermission) {
	const ctor = vi.fn(function (this: Record<string, unknown>) {
		this.close = vi.fn();
	});
	Object.assign(ctor, {
		permission,
		requestPermission: vi.fn(() => Promise.resolve(granted))
	});
	vi.stubGlobal('Notification', ctor);
	return ctor as unknown as ReturnType<typeof vi.fn> & {
		requestPermission: ReturnType<typeof vi.fn>;
	};
}

afterEach(() => vi.unstubAllGlobals());

describe('notifications', () => {
	it('reports unsupported when the API is missing', async () => {
		expect(notificationPermission()).toBe('unsupported');
		expect(await requestNotificationPermission()).toBe('unsupported');
		expect(() => showTimerNotification(durationTimer())).not.toThrow();
	});

	it('asks only when permission is undecided', async () => {
		const n = stubNotification('default', 'granted');
		expect(await requestNotificationPermission()).toBe('granted');
		expect(n.requestPermission).toHaveBeenCalledOnce();

		const denied = stubNotification('denied', 'granted');
		expect(await requestNotificationPermission()).toBe('denied');
		expect(denied.requestPermission).not.toHaveBeenCalled();
	});

	it('shows one notification per timer with its icon and label', () => {
		const n = stubNotification('granted', 'granted');
		showTimerNotification(durationTimer({ id: 'x', label: 'Tea', icon: '🍵' }));
		expect(n).toHaveBeenCalledWith('🍵 Tea', { body: 'Time’s up', tag: 'x' });
	});

	it('shows nothing without permission', () => {
		const n = stubNotification('default', 'granted');
		showTimerNotification(durationTimer());
		expect(n).not.toHaveBeenCalled();
	});
});
