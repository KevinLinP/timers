<script lang="ts">
	import './layout.css';
	import AuthGate from '#lib/components/AuthGate.svelte';
	import { authState } from '#lib/state/auth.svelte.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>Timers</title>
</svelte:head>

<AuthGate
	user={authState.user}
	busy={authState.busy}
	error={authState.error}
	onSignIn={() => authState.signIn()}
	onSignOut={() => authState.signOut()}
>
	{@render children()}
</AuthGate>
