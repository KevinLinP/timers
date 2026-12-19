<script lang="ts">
	import { firestoreTimerRepo } from '#lib/data/firestore.ts';
	import { db } from '#lib/firebase/app.ts';
	import { authState } from '#lib/state/auth.svelte.ts';
	import { TimersState } from '#lib/state/timers.svelte.ts';

	// This page only renders once signed in (see AuthGate in +layout.svelte).
	const uid = authState.user?.uid;
	const timers = uid ? new TimersState(firestoreTimerRepo(db, uid)) : null;

	$effect(() => () => timers?.dispose());
</script>

<main class="p-4">
	{#if timers?.error}
		<p role="alert" class="mb-4 text-sm text-red-600">{timers.error}</p>
	{/if}

	{#if !timers?.loaded}
		<p class="text-neutral-500">Loading…</p>
	{:else if timers.timers.length === 0}
		<p class="text-neutral-500">No timers yet.</p>
	{:else}
		<!-- Placeholder list; phase 9e replaces this with timer cards. -->
		<ul class="space-y-2">
			{#each timers.timers as timer (timer.id)}
				<li>{timer.icon ?? ''} {timer.label}</li>
			{/each}
		</ul>
	{/if}
</main>
