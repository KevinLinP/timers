// Create/edit form logic, kept out of the component so it is easy to test.

import type { TargetSchedule, Timer } from './types';
import { localParts, zonedTimeToInstant } from './zoned';

export type FormValues = {
	kind: 'duration' | 'target';
	label: string;
	color: string | null;
	icon: string | null;
	/** duration parts; null = empty input */
	hours: number | null;
	minutes: number | null;
	seconds: number | null;
	/** target time, 'HH:MM' */
	time: string;
	repeat: boolean;
	/** repeat days, 0 = Sunday … 6 = Saturday */
	days: number[];
	/** one-off date, 'YYYY-MM-DD' */
	date: string;
};

type Common = { label: string; color: string | null; icon: string | null };

export type FormResult = Common &
	(
		| { kind: 'duration'; durationMs: number }
		| { kind: 'target'; timeZone: string; schedule: TargetSchedule }
	);

export type FormErrors = Partial<Record<'label' | 'duration' | 'when' | 'days', string>>;

export type FormOutcome = { ok: true; result: FormResult } | { ok: false; errors: FormErrors };

const MAX_LABEL = 100;
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

function pad(n: number): string {
	return String(n).padStart(2, '0');
}

function dateString(p: { year: number; month: number; day: number }): string {
	return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** Form values for a new timer, or prefilled from an existing one. */
export function initialFormValues(
	timer: Timer | undefined,
	timeZone: string,
	now: number
): FormValues {
	// New target timers default to the next full hour.
	const next = localParts(now + 60 * 60 * 1000, timeZone);
	const values: FormValues = {
		kind: 'duration',
		label: '',
		color: null,
		icon: null,
		hours: 0,
		minutes: 5,
		seconds: 0,
		time: `${pad(next.hour)}:00`,
		repeat: false,
		days: [...ALL_DAYS],
		date: dateString(next)
	};
	if (!timer) return values;

	values.kind = timer.kind;
	values.label = timer.label;
	values.color = timer.color;
	values.icon = timer.icon;

	if (timer.kind === 'duration') {
		const total = Math.round(timer.durationMs / 1000);
		values.hours = Math.floor(total / 3600);
		values.minutes = Math.floor((total % 3600) / 60);
		values.seconds = total % 60;
	} else if (timer.schedule.mode === 'once') {
		const p = localParts(timer.schedule.at, timer.timeZone);
		values.time = `${pad(p.hour)}:${pad(p.minute)}`;
		values.date = dateString(p);
		values.repeat = false;
	} else {
		values.time = `${pad(timer.schedule.hour)}:${pad(timer.schedule.minute)}`;
		values.repeat = true;
		values.days = [...timer.schedule.days].sort();
	}
	return values;
}

function nonNegativeInt(n: number | null): number | null {
	const v = n ?? 0;
	return Number.isInteger(v) && v >= 0 ? v : null;
}

/** Validates form values into the fields to save. */
export function validateForm(
	v: FormValues,
	opts: { timeZone: string; now: number; initial?: Timer }
): FormOutcome {
	const errors: FormErrors = {};
	const label = v.label.trim();
	if (label.length === 0) errors.label = 'Label is required.';
	else if (label.length > MAX_LABEL)
		errors.label = `Label must be ${MAX_LABEL} characters or less.`;

	const common: Common = { label, color: v.color, icon: v.icon?.trim() || null };

	if (v.kind === 'duration') {
		const h = nonNegativeInt(v.hours);
		const m = nonNegativeInt(v.minutes);
		const s = nonNegativeInt(v.seconds);
		const durationMs = h === null || m === null || s === null ? 0 : (h * 3600 + m * 60 + s) * 1000;
		if (durationMs <= 0) errors.duration = 'Duration must be more than zero.';
		if (Object.keys(errors).length > 0) return { ok: false, errors };
		return { ok: true, result: { ...common, kind: 'duration', durationMs } };
	}

	const timeZone = opts.initial?.kind === 'target' ? opts.initial.timeZone : opts.timeZone;
	const time = /^(\d{2}):(\d{2})$/.exec(v.time);
	const hour = time ? Number(time[1]) : NaN;
	const minute = time ? Number(time[2]) : NaN;
	let schedule: TargetSchedule | null = null;

	if (!(hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59)) {
		errors.when = 'Pick a time.';
	} else if (v.repeat) {
		const days = ALL_DAYS.filter((d) => v.days.includes(d));
		if (days.length === 0) errors.days = 'Pick at least one day.';
		else schedule = { mode: 'repeat', hour, minute, days };
	} else {
		const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.date);
		if (!date) {
			errors.when = 'Pick a date.';
		} else {
			const at = zonedTimeToInstant(
				{ year: Number(date[1]), month: Number(date[2]), day: Number(date[3]), hour, minute },
				timeZone
			);
			const initial = opts.initial;
			const unchanged =
				initial?.kind === 'target' &&
				initial.schedule.mode === 'once' &&
				initial.schedule.at === at;
			if (!unchanged && at <= opts.now) errors.when = 'Pick a time in the future.';
			else schedule = { mode: 'once', at };
		}
	}

	if (Object.keys(errors).length > 0 || schedule === null) return { ok: false, errors };
	return { ok: true, result: { ...common, kind: 'target', timeZone, schedule } };
}
