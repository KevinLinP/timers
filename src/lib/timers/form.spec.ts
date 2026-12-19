import { describe, expect, it } from 'vitest';
import { initialFormValues, validateForm, type FormValues } from './form';
import { HOUR, MIN, T0, durationTimer, targetTimer } from './test-helpers';

const NY = 'America/New_York';
// T0 = 2026-06-01 12:00 UTC = 08:00 in New York

function values(overrides: Partial<FormValues> = {}): FormValues {
	return { ...initialFormValues(undefined, NY, T0), label: 'Tea', ...overrides };
}

describe('initialFormValues', () => {
	it('defaults to a 5-minute duration and the next full hour for targets', () => {
		const v = initialFormValues(undefined, NY, T0 + 20 * MIN);
		expect(v).toMatchObject({
			kind: 'duration',
			label: '',
			hours: 0,
			minutes: 5,
			seconds: 0,
			time: '09:00',
			date: '2026-06-01',
			repeat: false,
			days: [0, 1, 2, 3, 4, 5, 6]
		});
	});

	it('rolls the default date over at midnight', () => {
		const lateEvening = Date.UTC(2026, 5, 2, 3, 30); // 23:30 June 1 in New York
		expect(initialFormValues(undefined, NY, lateEvening)).toMatchObject({
			time: '00:00',
			date: '2026-06-02'
		});
	});

	it('prefills a duration timer', () => {
		const v = initialFormValues(
			durationTimer({ durationMs: HOUR + 2 * MIN + 3000, icon: '🍵', color: 'blue' }),
			NY,
			T0
		);
		expect(v).toMatchObject({
			kind: 'duration',
			label: 'Tea',
			icon: '🍵',
			color: 'blue',
			hours: 1,
			minutes: 2,
			seconds: 3
		});
	});

	it('prefills a one-off target in its own time zone', () => {
		const v = initialFormValues(
			targetTimer({ timeZone: NY, schedule: { mode: 'once', at: Date.UTC(2026, 5, 3, 22, 15) } }),
			'UTC',
			T0
		);
		expect(v).toMatchObject({ kind: 'target', time: '18:15', date: '2026-06-03', repeat: false });
	});

	it('prefills a repeating target', () => {
		const v = initialFormValues(
			targetTimer({ schedule: { mode: 'repeat', hour: 7, minute: 5, days: [5, 1] } }),
			NY,
			T0
		);
		expect(v).toMatchObject({ time: '07:05', repeat: true, days: [1, 5] });
	});
});

describe('validateForm: common', () => {
	it('requires a label', () => {
		const out = validateForm(values({ label: '   ' }), { timeZone: NY, now: T0 });
		expect(out).toEqual({ ok: false, errors: { label: 'Label is required.' } });
	});

	it('trims label and drops an empty icon', () => {
		const out = validateForm(values({ label: ' Tea ', icon: ' ' }), { timeZone: NY, now: T0 });
		expect(out.ok && out.result).toMatchObject({ label: 'Tea', icon: null });
	});
});

describe('validateForm: duration', () => {
	it('builds durationMs from parts, treating empty as zero', () => {
		const out = validateForm(values({ hours: 1, minutes: null, seconds: 30 }), {
			timeZone: NY,
			now: T0
		});
		expect(out).toEqual({
			ok: true,
			result: {
				kind: 'duration',
				label: 'Tea',
				color: null,
				icon: null,
				durationMs: HOUR + 30_000
			}
		});
	});

	it('rejects zero, negative, and fractional durations', () => {
		for (const parts of [
			{ hours: 0, minutes: 0, seconds: 0 },
			{ hours: 0, minutes: -5, seconds: 0 },
			{ hours: 0, minutes: 1.5, seconds: 0 }
		]) {
			const out = validateForm(values(parts), { timeZone: NY, now: T0 });
			expect(out.ok).toBe(false);
		}
	});
});

describe('validateForm: target', () => {
	it('builds a one-off schedule in the given time zone', () => {
		const out = validateForm(
			values({ kind: 'target', time: '18:30', date: '2026-06-01', repeat: false }),
			{ timeZone: NY, now: T0 }
		);
		expect(out.ok && out.result).toEqual({
			kind: 'target',
			label: 'Tea',
			color: null,
			icon: null,
			timeZone: NY,
			schedule: { mode: 'once', at: Date.UTC(2026, 5, 1, 22, 30) }
		});
	});

	it('rejects a one-off time in the past', () => {
		const out = validateForm(values({ kind: 'target', time: '07:00', date: '2026-06-01' }), {
			timeZone: NY,
			now: T0
		});
		expect(out).toEqual({ ok: false, errors: { when: 'Pick a time in the future.' } });
	});

	it('allows saving an unchanged past one-off when editing', () => {
		const initial = targetTimer({ timeZone: NY, schedule: { mode: 'once', at: T0 - HOUR } });
		const v = { ...initialFormValues(initial, NY, T0), label: 'Renamed' };
		const out = validateForm(v, { timeZone: NY, now: T0, initial });
		expect(out.ok).toBe(true);
	});

	it('keeps the original time zone when editing', () => {
		const initial = targetTimer({ timeZone: 'Asia/Tokyo' });
		const v = { ...initialFormValues(initial, NY, T0), time: '23:00', date: '2026-06-02' };
		const out = validateForm(v, { timeZone: NY, now: T0, initial });
		expect(out.ok && out.result.kind === 'target' && out.result.timeZone).toBe('Asia/Tokyo');
	});

	it('builds a repeat schedule with days in order', () => {
		const out = validateForm(
			values({ kind: 'target', time: '08:00', repeat: true, days: [5, 1, 3] }),
			{ timeZone: NY, now: T0 }
		);
		expect(out.ok && out.result.kind === 'target' && out.result.schedule).toEqual({
			mode: 'repeat',
			hour: 8,
			minute: 0,
			days: [1, 3, 5]
		});
	});

	it('requires at least one repeat day', () => {
		const out = validateForm(values({ kind: 'target', repeat: true, days: [] }), {
			timeZone: NY,
			now: T0
		});
		expect(out).toEqual({ ok: false, errors: { days: 'Pick at least one day.' } });
	});

	it('requires a time', () => {
		const out = validateForm(values({ kind: 'target', time: '' }), { timeZone: NY, now: T0 });
		expect(out).toEqual({ ok: false, errors: { when: 'Pick a time.' } });
	});
});
