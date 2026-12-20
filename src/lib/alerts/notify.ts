import type { Timer } from '../timers/types';

export type Permission = NotificationPermission | 'unsupported';

export function notificationPermission(): Permission {
	return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
}

/** Asks the browser for permission; call from a click, never on load. */
export async function requestNotificationPermission(): Promise<Permission> {
	if (typeof Notification === 'undefined') return 'unsupported';
	if (Notification.permission !== 'default') return Notification.permission;
	try {
		return await Notification.requestPermission();
	} catch {
		return Notification.permission;
	}
}

/** Shows "time's up" for a timer. Does nothing without permission. */
export function showTimerNotification(timer: Timer): void {
	if (notificationPermission() !== 'granted') return;
	try {
		const n = new Notification(`${timer.icon ? `${timer.icon} ` : ''}${timer.label}`, {
			body: 'Time’s up',
			// One notification per timer; a new alert replaces the old one.
			tag: timer.id
		});
		n.onclick = () => {
			window.focus();
			n.close();
		};
	} catch (error) {
		// Some mobile browsers only allow notifications from a service worker.
		console.error(error);
	}
}
