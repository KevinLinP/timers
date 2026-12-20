<script lang="ts">
	import type { Sound } from '../alerts/sound';
	import type { AlertSettings } from '../state/alert-settings.svelte';

	type Props = { settings: AlertSettings; sound: Sound };

	let { settings, sound }: Props = $props();

	async function toggleNotifications(box: HTMLInputElement) {
		await settings.setNotifications(box.checked);
		// If permission was refused the setting stays off; put the box back to match.
		box.checked = settings.notifications;
	}

	function toggleSound(on: boolean) {
		settings.setSound(on);
		if (on) {
			// The tap that turns sound on is also what lets the browser play it.
			sound.unlock();
			sound.play();
		}
	}
</script>

<section aria-label="Alerts" class="rounded-xl border border-neutral-800 p-4 text-sm">
	<h2 class="font-medium text-neutral-300">Alerts</h2>
	<p class="mt-1 text-neutral-400">Only while this page is open.</p>

	<label class="mt-3 flex items-center gap-3">
		<input
			type="checkbox"
			checked={settings.sound}
			onchange={(e) => toggleSound(e.currentTarget.checked)}
		/>
		<span>Sound</span>
	</label>

	<label class="mt-2 flex items-center gap-3">
		<input
			type="checkbox"
			checked={settings.notifications}
			disabled={!settings.notificationsSupported}
			onchange={(e) => void toggleNotifications(e.currentTarget)}
		/>
		<span>Notifications</span>
	</label>

	{#if !settings.notificationsSupported}
		<p class="mt-2 text-neutral-400">This browser doesn’t support notifications.</p>
	{:else if settings.notice}
		<p role="status" class="mt-2 text-amber-400">{settings.notice}</p>
	{/if}
</section>
