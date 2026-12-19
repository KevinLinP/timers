// Minimal time-zone helpers built on Intl (no date library).

type LocalParts = { year: number; month: number; day: number; hour: number; minute: number };

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
	let f = formatters.get(timeZone);
	if (!f) {
		f = new Intl.DateTimeFormat('en-US', {
			timeZone,
			hourCycle: 'h23',
			year: 'numeric',
			month: 'numeric',
			day: 'numeric',
			hour: 'numeric',
			minute: 'numeric',
			second: 'numeric'
		});
		formatters.set(timeZone, f);
	}
	return f;
}

/** Wall-clock parts of an instant in a time zone. */
export function localParts(instant: number, timeZone: string): LocalParts & { second: number } {
	const parts: Record<string, number> = {};
	for (const p of formatterFor(timeZone).formatToParts(instant)) {
		if (p.type !== 'literal') parts[p.type] = Number(p.value);
	}
	return {
		year: parts.year,
		month: parts.month,
		day: parts.day,
		hour: parts.hour,
		minute: parts.minute,
		second: parts.second
	};
}

/** Offset (local − UTC) in ms for a time zone at an instant. */
function offsetMs(instant: number, timeZone: string): number {
	const p = localParts(instant, timeZone);
	const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
	return asUtc - Math.floor(instant / 1000) * 1000;
}

/**
 * Instant for a wall-clock time in a time zone. Day overflow is allowed
 * (day 32 rolls into the next month). Times that fall in a DST gap
 * resolve to the shifted time just after the gap.
 */
export function zonedTimeToInstant(parts: LocalParts, timeZone: string): number {
	const guess = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
	const first = guess - offsetMs(guess, timeZone);
	const second = guess - offsetMs(first, timeZone);
	if (first === second) return first;
	// Offsets disagree near a DST change. If `second` shows the requested wall
	// time it is right (for a repeated hour, the earlier one); otherwise the time
	// is in a gap, so take the later candidate (after the gap).
	const p = localParts(second, timeZone);
	if (p.hour === parts.hour % 24 && p.minute === parts.minute) return second;
	return Math.max(first, second);
}
