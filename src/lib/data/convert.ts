// Firestore <-> core timer conversion. Core uses epoch ms; Firestore stores Timestamps.

import { Timestamp, type DocumentData } from 'firebase/firestore';
import type { TimerPatch } from '../timers/actions';
import type { Pause, TargetSchedule, Timer, TimerBase } from '../timers/types';

export type EncodableFields = TimerPatch & { kind?: Timer['kind'] };

const TIMESTAMP_FIELDS = new Set(['createdAt', 'updatedAt', 'startedAt', 'acknowledgedAt']);

function toTimestamp(ms: number | null): Timestamp | null {
	return ms === null ? null : Timestamp.fromMillis(ms);
}

/** Timer fields → Firestore data. Skips `id` and undefined values. */
export function encodeFields(fields: EncodableFields): DocumentData {
	const out: DocumentData = {};
	for (const [key, value] of Object.entries(fields)) {
		if (value === undefined || key === 'id') continue;
		if (TIMESTAMP_FIELDS.has(key)) {
			out[key] = toTimestamp(value as number | null);
		} else if (key === 'pauses') {
			out.pauses = (value as Pause[]).map((p) => ({
				pausedAt: Timestamp.fromMillis(p.pausedAt),
				resumedAt: toTimestamp(p.resumedAt)
			}));
		} else if (key === 'schedule') {
			const s = value as TargetSchedule;
			out.schedule =
				s.mode === 'once'
					? { mode: 'once', at: Timestamp.fromMillis(s.at) }
					: { mode: 'repeat', hour: s.hour, minute: s.minute, days: [...s.days] };
		} else {
			out[key] = value;
		}
	}
	return out;
}

function millis(v: unknown): number | null {
	if (typeof v === 'number' && Number.isFinite(v)) return v;
	if (typeof v === 'object' && v !== null && 'toMillis' in v && typeof v.toMillis === 'function') {
		return (v as Timestamp).toMillis();
	}
	return null;
}

function stringOrNull(v: unknown): string | null {
	return typeof v === 'string' && v.length > 0 ? v : null;
}

function isInt(v: unknown, min: number, max: number): v is number {
	return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
}

function parsePauses(v: unknown): Pause[] {
	if (!Array.isArray(v)) return [];
	const out: Pause[] = [];
	for (const item of v as unknown[]) {
		if (typeof item !== 'object' || item === null) continue;
		const p = item as Record<string, unknown>;
		const pausedAt = millis(p.pausedAt);
		if (pausedAt === null) continue;
		out.push({ pausedAt, resumedAt: millis(p.resumedAt) });
	}
	return out;
}

function parseSchedule(v: unknown): TargetSchedule | null {
	if (typeof v !== 'object' || v === null) return null;
	const s = v as Record<string, unknown>;
	if (s.mode === 'once') {
		const at = millis(s.at);
		return at === null ? null : { mode: 'once', at };
	}
	if (s.mode === 'repeat') {
		if (!isInt(s.hour, 0, 23) || !isInt(s.minute, 0, 59) || !Array.isArray(s.days)) return null;
		const days = (s.days as unknown[]).filter((d): d is number => isInt(d, 0, 6));
		return { mode: 'repeat', hour: s.hour, minute: s.minute, days };
	}
	return null;
}

/** Firestore data → Timer, or null if the document is malformed. */
export function parseTimer(id: string, data: DocumentData): Timer | null {
	const label = stringOrNull(data.label);
	if (label === null) return null;

	const base: TimerBase = {
		id,
		label,
		color: stringOrNull(data.color),
		icon: stringOrNull(data.icon),
		pinned: data.pinned === true,
		pauses: parsePauses(data.pauses),
		createdAt: millis(data.createdAt) ?? 0,
		updatedAt: millis(data.updatedAt) ?? 0
	};

	if (data.kind === 'duration') {
		const durationMs: unknown = data.durationMs;
		if (typeof durationMs !== 'number' || !(durationMs > 0)) return null;
		return { ...base, kind: 'duration', durationMs, startedAt: millis(data.startedAt) };
	}

	if (data.kind === 'target') {
		const schedule = parseSchedule(data.schedule);
		const timeZone = stringOrNull(data.timeZone);
		if (schedule === null || timeZone === null) return null;
		return {
			...base,
			kind: 'target',
			timeZone,
			schedule,
			acknowledgedAt: millis(data.acknowledgedAt)
		};
	}

	return null;
}
