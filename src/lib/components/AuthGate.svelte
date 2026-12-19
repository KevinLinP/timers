<script lang="ts">
	import type { Snippet } from 'svelte';
	import SignIn from './SignIn.svelte';

	type GateUser = { displayName: string | null; email: string | null };

	type Props = {
		/** undefined = still checking; null = signed out */
		user: GateUser | null | undefined;
		onSignIn: () => void;
		onSignOut: () => void;
		busy?: boolean;
		error?: string | null;
		children: Snippet;
	};

	let { user, onSignIn, onSignOut, busy = false, error = null, children }: Props = $props();
</script>

{#if user === undefined}
	<main class="flex min-h-dvh items-center justify-center">
		<p class="text-neutral-500" aria-live="polite">Loading…</p>
	</main>
{:else if user === null}
	<SignIn {onSignIn} {busy} {error} />
{:else}
	<header
		class="flex items-center justify-between gap-4 border-b border-neutral-200 p-4 dark:border-neutral-800"
	>
		<h1 class="text-xl font-semibold tracking-tight">Timers</h1>
		<div class="flex items-center gap-3 text-sm">
			<span class="truncate text-neutral-500">{user.displayName ?? user.email}</span>
			<button
				type="button"
				class="rounded-md px-2 py-1 hover:bg-neutral-100 dark:hover:bg-neutral-800"
				onclick={onSignOut}
			>
				Sign out
			</button>
		</div>
	</header>
	{@render children()}
{/if}
