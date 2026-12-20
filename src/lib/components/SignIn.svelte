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
		class="rounded-lg bg-neutral-100 px-5 py-3 font-medium text-neutral-900 hover:bg-neutral-300 disabled:bg-neutral-700 disabled:text-neutral-300"
		disabled={busy}
		onclick={onSignIn}
	>
		{busy ? 'Signing in…' : 'Sign in with Google'}
	</button>
	{#if error}
		<p role="alert" class="text-sm text-red-400">{error}</p>
	{/if}
</main>
