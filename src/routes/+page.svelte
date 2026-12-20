<script lang="ts">
	import { alertHandler } from '#lib/alerts/handler.ts';
	import { showTimerNotification } from '#lib/alerts/notify.ts';
	import { createAlertScheduler } from '#lib/alerts/scheduler.ts';
	import { Sound } from '#lib/alerts/sound.ts';
	import TimersScreen from '#lib/components/TimersScreen.svelte';
	import { firestoreTimerRepo } from '#lib/data/firestore.ts';
	import { db } from '#lib/firebase/app.ts';
	import { authState } from '#lib/state/auth.svelte.ts';
	import { AlertSettings } from '#lib/state/alert-settings.svelte.ts';
	import { Clock } from '#lib/state/clock.svelte.ts';
	import { TimersState } from '#lib/state/timers.svelte.ts';

	// This page only renders once signed in (see AuthGate in +layout.svelte).
	const uid = authState.user?.uid;
	const timers = uid ? new TimersState(firestoreTimerRepo(db, uid)) : null;
	const clock = new Clock();
	const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

	const settings = new AlertSettings();
	const sound = new Sound();
	const scheduler = createAlertScheduler(
		alertHandler(settings, { playSound: () => sound.play(), notify: showTimerNotification })
	);

	$effect(() => {
		clock.start();
		return () => {
			clock.stop();
			timers?.dispose();
			scheduler.dispose();
		};
	});

	// Re-aim the alert timeouts whenever a timer changes.
	$effect(() => {
		if (timers) scheduler.sync($state.snapshot(timers.timers));
	});

	// Browsers only allow sound after a tap; the first one unlocks it.
	$effect(() => {
		const unlock = () => sound.unlock();
		window.addEventListener('pointerdown', unlock, { once: true });
		window.addEventListener('keydown', unlock, { once: true });
		// Timeouts can be late or lost while the tab is hidden; catch up on return.
		const resync = () => {
			if (document.visibilityState === 'visible' && timers) {
				scheduler.sync($state.snapshot(timers.timers));
			}
		};
		document.addEventListener('visibilitychange', resync);
		return () => {
			window.removeEventListener('pointerdown', unlock);
			window.removeEventListener('keydown', unlock);
			document.removeEventListener('visibilitychange', resync);
		};
	});
</script>

{#if timers}
	<TimersScreen {timers} now={clock.now} {timeZone} alerts={{ settings, sound }} />
{/if}
