import { notificationPermission, requestNotificationPermission } from '../alerts/notify';

const KEY = 'timers.alerts';

type Saved = { sound: boolean; notifications: boolean };

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Which alerts are on. Saved per device, since permissions are per device too. */
export class AlertSettings {
	sound = $state(true);
	notifications = $state(false);
	/** why notifications can't be turned on, if they can't */
	notice = $state<string | null>(null);

	#store: Store | null;

	constructor(store: Store | null = defaultStore()) {
		this.#store = store;
		const saved = this.#load();
		if (saved) {
			this.sound = saved.sound;
			// The browser may have revoked permission since last time.
			this.notifications = saved.notifications && notificationPermission() === 'granted';
		}
	}

	get notificationsSupported(): boolean {
		return notificationPermission() !== 'unsupported';
	}

	setSound(on: boolean): void {
		this.sound = on;
		this.#save();
	}

	/** Turning on asks the browser for permission first. */
	async setNotifications(on: boolean): Promise<void> {
		this.notice = null;
		if (on) {
			const permission = await requestNotificationPermission();
			if (permission === 'unsupported') {
				this.notice = 'This browser doesn’t support notifications.';
			} else if (permission !== 'granted') {
				this.notice = 'Notifications are blocked. Allow them in your browser’s site settings.';
			}
			on = permission === 'granted';
		}
		this.notifications = on;
		this.#save();
	}

	#load(): Saved | null {
		try {
			const raw = this.#store?.getItem(KEY);
			if (!raw) return null;
			const v = JSON.parse(raw) as Partial<Saved>;
			return { sound: v.sound !== false, notifications: v.notifications === true };
		} catch {
			return null;
		}
	}

	#save(): void {
		try {
			const v: Saved = { sound: this.sound, notifications: this.notifications };
			this.#store?.setItem(KEY, JSON.stringify(v));
		} catch {
			// Storage can be full or blocked; the settings just won't persist.
		}
	}
}

function defaultStore(): Store | null {
	try {
		return typeof localStorage === 'undefined' ? null : localStorage;
	} catch {
		return null;
	}
}
