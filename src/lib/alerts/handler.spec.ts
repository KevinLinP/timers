import { describe, expect, it, vi } from 'vitest';
import { durationTimer } from '../timers/test-helpers';
import { alertHandler } from './handler';

describe('alertHandler', () => {
	function setup(settings: { sound: boolean; notifications: boolean }) {
		const effects = { playSound: vi.fn(), notify: vi.fn() };
		const timer = durationTimer();
		alertHandler(settings, effects)(timer);
		return { effects, timer };
	}

	it('plays sound and notifies when both are on', () => {
		const { effects, timer } = setup({ sound: true, notifications: true });
		expect(effects.playSound).toHaveBeenCalledOnce();
		expect(effects.notify).toHaveBeenCalledWith(timer);
	});

	it('only does what is switched on', () => {
		const a = setup({ sound: true, notifications: false });
		expect(a.effects.playSound).toHaveBeenCalledOnce();
		expect(a.effects.notify).not.toHaveBeenCalled();

		const b = setup({ sound: false, notifications: true });
		expect(b.effects.playSound).not.toHaveBeenCalled();
		expect(b.effects.notify).toHaveBeenCalledOnce();
	});
});
