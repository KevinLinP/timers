<script lang="ts">
	type Props = {
		onSignIn: () => void;
		busy?: boolean;
		error?: string | null;
	};

	let { onSignIn, busy = false, error = null }: Props = $props();
</script>

<main class="flex min-h-dvh flex-col items-center justify-center gap-6 p-6">
	<h1 class="text-3xl font-semibold tracking-tight">Timers</h1>
	<button
		type="button"
		class="rounded-lg bg-neutral-900 px-5 py-3 font-medium text-white hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
		disabled={busy}
		onclick={onSignIn}
	>
		{busy ? 'Signing in…' : 'Sign in with Google'}
	</button>
	{#if error}
		<p role="alert" class="text-sm text-red-600">{error}</p>
	{/if}
</main>
