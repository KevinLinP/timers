import { Timestamp } from 'firebase/firestore';
import { describe, expect, it } from 'vitest';
import { HOUR, MIN, T0, durationTimer, targetTimer } from '../timers/test-helpers';
import type { Timer } from '../timers/types';
import { encodeFields, parseTimer } from './convert';

function roundTrip(timer: Timer): Timer | null {
	return parseTimer(timer.id, encodeFields(timer));
}

describe('encodeFields', () => {
	it('converts time fields to Timestamps', () => {
		const data = encodeFields({ startedAt: T0, acknowledgedAt: null, updatedAt: T0 + 1 });
		expect(data.startedAt).toEqual(Timestamp.fromMillis(T0));
		expect(data.acknowledgedAt).toBeNull();
		expect(data.updatedAt).toEqual(Timestamp.fromMillis(T0 + 1));
	});

	it('converts pauses and one-off schedules', () => {
		const data = encodeFields({
			pauses: [{ pausedAt: T0, resumedAt: null }],
			schedule: { mode: 'once', at: T0 }
		});
		expect(data.pauses).toEqual([{ pausedAt: Timestamp.fromMillis(T0), resumedAt: null }]);
		expect(data.schedule).toEqual({ mode: 'once', at: Timestamp.fromMillis(T0) });
	});

	it('copies repeat schedules as plain data', () => {
		const data = encodeFields({ schedule: { mode: 'repeat', hour: 8, minute: 30, days: [1, 2] } });
		expect(data.schedule).toEqual({ mode: 'repeat', hour: 8, minute: 30, days: [1, 2] });
	});

	it('skips id and undefined values', () => {
		const data = encodeFields({ id: 'x', label: 'Tea', color: undefined } as never);
		expect(data).toEqual({ label: 'Tea' });
	});
});

describe('parseTimer', () => {
	it('round-trips a duration timer with pauses', () => {
		const timer = durationTimer({
			startedAt: T0,
			color: 'blue',
			icon: '🍵',
			pinned: true,
			pauses: [
				{ pausedAt: T0 + MIN, resumedAt: T0 + 2 * MIN },
				{ pausedAt: T0 + 3 * MIN, resumedAt: null }
			]
		});
		expect(roundTrip(timer)).toEqual(timer);
	});

	it('round-trips target timers', () => {
		const once = targetTimer({ acknowledgedAt: T0 + 2 * HOUR });
		const repeat = targetTimer({
			timeZone: 'America/New_York',
			schedule: { mode: 'repeat', hour: 8, minute: 0, days: [1, 2, 3, 4, 5] }
		});
		expect(roundTrip(once)).toEqual(once);
		expect(roundTrip(repeat)).toEqual(repeat);
	});

	it('fills defaults for optional fields', () => {
		const timer = parseTimer('a', { kind: 'duration', label: 'Tea', durationMs: MIN });
		expect(timer).toEqual({
			id: 'a',
			kind: 'duration',
			label: 'Tea',
			color: null,
			icon: null,
			pinned: false,
			pauses: [],
			createdAt: 0,
			updatedAt: 0,
			durationMs: MIN,
			startedAt: null
		});
	});

	it('rejects malformed documents', () => {
		expect(parseTimer('a', { kind: 'duration', durationMs: MIN })).toBeNull(); // no label
		expect(parseTimer('a', { kind: 'duration', label: '', durationMs: MIN })).toBeNull();
		expect(parseTimer('a', { kind: 'duration', label: 'x', durationMs: 0 })).toBeNull();
		expect(parseTimer('a', { kind: 'other', label: 'x' })).toBeNull();
		expect(parseTimer('a', { kind: 'target', label: 'x', timeZone: 'UTC' })).toBeNull();
		expect(
			parseTimer('a', {
				kind: 'target',
				label: 'x',
				timeZone: 'UTC',
				schedule: { mode: 'repeat', hour: 25, minute: 0, days: [] }
			})
		).toBeNull();
	});

	it('drops malformed pauses and invalid days', () => {
		const timer = parseTimer('a', {
			kind: 'target',
			label: 'x',
			timeZone: 'UTC',
			schedule: { mode: 'repeat', hour: 8, minute: 0, days: [1, 9, 'x', 3] },
			pauses: [{ pausedAt: Timestamp.fromMillis(T0), resumedAt: null }, { resumedAt: T0 }, null]
		});
		expect(timer?.pauses).toEqual([{ pausedAt: T0, resumedAt: null }]);
		expect(timer?.kind === 'target' && timer.schedule).toEqual({
			mode: 'repeat',
			hour: 8,
			minute: 0,
			days: [1, 3]
		});
	});
});
