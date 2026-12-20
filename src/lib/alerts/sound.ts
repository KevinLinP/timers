type AudioContextCtor = new () => AudioContext;

function audioContextCtor(): AudioContextCtor | null {
	if (typeof window === 'undefined') return null;
	const w = window as unknown as {
		AudioContext?: AudioContextCtor;
		webkitAudioContext?: AudioContextCtor;
	};
	return w.AudioContext ?? w.webkitAudioContext ?? null;
}

const BEEPS = 3;
const BEEP_SECONDS = 0.18;
const GAP_SECONDS = 0.14;
const FREQUENCY = 880;
const VOLUME = 0.3;

/**
 * Alarm sound via Web Audio. Browsers only allow audio after a user gesture,
 * so call `unlock()` from a tap or click before the first alert.
 */
export class Sound {
	#ctx: AudioContext | null = null;
	#create: () => AudioContext | null;

	constructor(create?: () => AudioContext | null) {
		this.#create =
			create ??
			(() => {
				const Ctor = audioContextCtor();
				return Ctor ? new Ctor() : null;
			});
	}

	/** Creates and resumes the audio context; must run inside a user gesture. */
	unlock(): void {
		this.#ctx ??= this.#create();
		if (this.#ctx?.state === 'suspended') void this.#ctx.resume().catch(() => {});
	}

	/** Three short beeps. Silent until `unlock()` has run. */
	play(): void {
		const ctx = this.#ctx;
		if (!ctx) return;
		if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
		const start = ctx.currentTime + 0.02;
		for (let i = 0; i < BEEPS; i++) {
			const at = start + i * (BEEP_SECONDS + GAP_SECONDS);
			const osc = ctx.createOscillator();
			const gain = ctx.createGain();
			osc.type = 'sine';
			osc.frequency.value = FREQUENCY;
			// Quick fade in and out avoids clicks.
			gain.gain.setValueAtTime(0, at);
			gain.gain.linearRampToValueAtTime(VOLUME, at + 0.02);
			gain.gain.linearRampToValueAtTime(0, at + BEEP_SECONDS);
			osc.connect(gain).connect(ctx.destination);
			osc.start(at);
			osc.stop(at + BEEP_SECONDS + 0.02);
		}
	}
}
