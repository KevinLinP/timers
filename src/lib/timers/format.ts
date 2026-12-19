function pad(n: number): string {
	return String(n).padStart(2, '0');
}

function hms(totalSeconds: number): string {
	const h = Math.floor(totalSeconds / 3600);
	const m = Math.floor((totalSeconds % 3600) / 60);
	const s = totalSeconds % 60;
	return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/**
 * Remaining time as `H:MM:SS` / `M:SS`. Counting down rounds up (so 0.4s shows
 * 0:01 and 0:00 appears only at zero); overtime shows `+M:SS`, rounded down.
 */
export function formatRemaining(ms: number): string {
	if (ms > 0) return hms(Math.ceil(ms / 1000));
	return '+' + hms(Math.floor(-ms / 1000));
}

/** Clock time of an instant, e.g. "8:10 AM", in the given time zone. */
export function formatClockTime(instant: number, timeZone?: string, locale?: string): string {
	return new Intl.DateTimeFormat(locale, { timeZone, hour: 'numeric', minute: '2-digit' }).format(
		instant
	);
}
