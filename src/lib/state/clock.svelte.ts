/** Shared `now` that ticks while started, so every timer redraws together. */
export class Clock {
	now = $state(Date.now());
	#interval: ReturnType<typeof setInterval> | null = null;

	start(intervalMs = 250): void {
		if (this.#interval !== null) return;
		this.now = Date.now();
		this.#interval = setInterval(() => {
			this.now = Date.now();
		}, intervalMs);
	}

	stop(): void {
		if (this.#interval === null) return;
		clearInterval(this.#interval);
		this.#interval = null;
	}
}
