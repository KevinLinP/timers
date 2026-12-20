import type { Timer } from '../timers/types';

type Settings = { sound: boolean; notifications: boolean };

/** What happens when a timer hits zero: whichever alerts are switched on. */
export function alertHandler(
	settings: Settings,
	effects: { playSound: () => void; notify: (timer: Timer) => void }
): (timer: Timer) => void {
	return (timer) => {
		if (settings.sound) effects.playSound();
		if (settings.notifications) effects.notify(timer);
	};
}
