<script lang="ts">
	import TimersScreen from '#lib/components/TimersScreen.svelte';
	import { firestoreTimerRepo } from '#lib/data/firestore.ts';
	import { db } from '#lib/firebase/app.ts';
	import { authState } from '#lib/state/auth.svelte.ts';
	import { Clock } from '#lib/state/clock.svelte.ts';
	import { TimersState } from '#lib/state/timers.svelte.ts';

	// This page only renders once signed in (see AuthGate in +layout.svelte).
	const uid = authState.user?.uid;
	const timers = uid ? new TimersState(firestoreTimerRepo(db, uid)) : null;
	const clock = new Clock();
	const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

	$effect(() => {
		clock.start();
		return () => {
			clock.stop();
			timers?.dispose();
		};
	});
</script>

{#if timers}
	<TimersScreen {timers} now={clock.now} {timeZone} />
{/if}
