import { describe, expect, it, vi } from 'vitest';
import { Sound } from './sound';

function fakeContext(state: 'running' | 'suspended' = 'running') {
	const oscillators: { start: ReturnType<typeof vi.fn> }[] = [];
	const node = () => {
		const n = { connect: vi.fn(() => n) };
		return n;
	};
	const ctx = {
		state,
		currentTime: 1,
		destination: {},
		resume: vi.fn(() => Promise.resolve()),
		createGain: vi.fn(() => ({
			...node(),
			gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() }
		})),
		createOscillator: vi.fn(() => {
			const o = { ...node(), frequency: { value: 0 }, type: '', start: vi.fn(), stop: vi.fn() };
			oscillators.push(o);
			return o;
		})
	};
	return { ctx: ctx as unknown as AudioContext, raw: ctx, oscillators };
}

describe('Sound', () => {
	it('is silent until unlocked', () => {
		const { ctx, raw } = fakeContext();
		const sound = new Sound(() => ctx);
		sound.play();
		expect(raw.createOscillator).not.toHaveBeenCalled();
	});

	it('plays three beeps once unlocked', () => {
		const { ctx, oscillators } = fakeContext();
		const sound = new Sound(() => ctx);
		sound.unlock();
		sound.play();
		expect(oscillators).toHaveLength(3);
		expect(oscillators.every((o) => o.start.mock.calls.length === 1)).toBe(true);
	});

	it('resumes a suspended context when unlocked', () => {
		const { ctx, raw } = fakeContext('suspended');
		new Sound(() => ctx).unlock();
		expect(raw.resume).toHaveBeenCalled();
	});

	it('copes with a browser that has no Web Audio', () => {
		const sound = new Sound(() => null);
		sound.unlock();
		expect(() => sound.play()).not.toThrow();
	});
});
