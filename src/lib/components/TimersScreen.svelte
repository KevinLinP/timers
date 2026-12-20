<script lang="ts">
	import type { Sound } from '../alerts/sound';
	import type { NewTimer } from '../data/repo';
	import type { AlertSettings as AlertSettingsState } from '../state/alert-settings.svelte';
	import type { TimerAction, TimersState } from '../state/timers.svelte';
	import type { TimerPatch } from '../timers/actions';
	import type { FormResult } from '../timers/form';
	import { sortTimers } from '../timers/sort';
	import type { Timer } from '../timers/types';
	import AlertSettings from './AlertSettings.svelte';
	import TimerCard from './TimerCard.svelte';
	import TimerForm from './TimerForm.svelte';

	type Props = {
		timers: TimersState;
		now: number;
		/** device time zone */
		timeZone: string;
		confirmDelete?: (timer: Timer) => boolean;
		/** alert toggles; hidden when not given */
		alerts?: { settings: AlertSettingsState; sound: Sound };
	};

	let {
		timers,
		now,
		timeZone,
		confirmDelete = (timer) => confirm(`Delete “${timer.label}”?`),
		alerts
	}: Props = $props();

	let editing = $state<{ mode: 'new' } | { mode: 'edit'; id: string } | null>(null);

	const sorted = $derived(sortTimers(timers.timers, now));

	function toNewTimer(r: FormResult): NewTimer {
		const base = { label: r.label, color: r.color, icon: r.icon, pinned: false, pauses: [] };
		return r.kind === 'duration'
			? { ...base, kind: 'duration', durationMs: r.durationMs, startedAt: null }
			: {
					...base,
					kind: 'target',
					timeZone: r.timeZone,
					schedule: r.schedule,
					acknowledgedAt: null
				};
	}

	function toPatch(r: FormResult): TimerPatch {
		const common = { label: r.label, color: r.color, icon: r.icon };
		return r.kind === 'duration'
			? { ...common, durationMs: r.durationMs }
			: { ...common, schedule: r.schedule };
	}

	function save(result: FormResult) {
		if (editing?.mode === 'edit') timers.update(editing.id, toPatch(result));
		else timers.create(toNewTimer(result));
		editing = null;
	}

	function remove(timer: Timer) {
		if (confirmDelete(timer)) timers.remove(timer.id);
	}
</script>

{#if editing}
	<TimerForm
		initial={editing.mode === 'edit' ? timers.get(editing.id) : undefined}
		{timeZone}
		now={() => now}
		onSave={save}
		onCancel={() => (editing = null)}
	/>
{:else}
	<main class="mx-auto max-w-xl space-y-4 p-4">
		{#if timers.error}
			<p role="alert" class="text-sm text-red-400">{timers.error}</p>
		{/if}

		<button
			type="button"
			class="w-full rounded-xl border-2 border-dashed border-neutral-500 py-3 font-medium text-neutral-300 hover:bg-neutral-900"
			onclick={() => (editing = { mode: 'new' })}
		>
			+ New timer
		</button>

		{#if !timers.loaded}
			<p class="text-neutral-400">Loading…</p>
		{:else if sorted.length === 0}
			<p class="text-neutral-400">No timers yet.</p>
		{:else}
			<ul class="space-y-3">
				{#each sorted as timer (timer.id)}
					<li>
						<TimerCard
							{timer}
							{now}
							onAction={(action: TimerAction) => timers.act(timer.id, action)}
							onEdit={() => (editing = { mode: 'edit', id: timer.id })}
							onDelete={() => remove(timer)}
						/>
					</li>
				{/each}
			</ul>
		{/if}

		{#if alerts}
			<AlertSettings settings={alerts.settings} sound={alerts.sound} />
		{/if}
	</main>
{/if}
