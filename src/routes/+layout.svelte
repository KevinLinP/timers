<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import AuthGate from '#lib/components/AuthGate.svelte';
	import { authState } from '#lib/state/auth.svelte.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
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
