<script lang="ts">
	import type { TimerAction } from '../state/timers.svelte';
	import { describeSchedule, formatClockTime, formatRemaining } from '../timers/format';
	import type { Timer, TimerStatus } from '../timers/types';
	import { timerView } from '../timers/view';
	import { accentClass } from './palette';

	type Props = {
		timer: Timer;
		now: number;
		onAction: (action: TimerAction) => void;
		onEdit: () => void;
		onDelete: () => void;
	};

	let { timer, now, onAction, onEdit, onDelete }: Props = $props();

	const LABELS: Record<TimerAction, string> = {
		start: 'Start',
		pause: 'Pause',
		resume: 'Resume',
		reset: 'Reset',
		dismiss: 'Dismiss'
	};

	function actionsFor(kind: Timer['kind'], status: TimerStatus): TimerAction[] {
		if (kind === 'duration') {
			if (status === 'idle') return ['start'];
			if (status === 'running') return ['pause', 'reset'];
			if (status === 'paused') return ['resume', 'reset'];
			if (status === 'overtime') return ['reset'];
			return [];
		}
		if (status === 'running') return ['pause'];
		if (status === 'paused') return ['resume'];
		if (status === 'overtime') return ['dismiss'];
		return [];
	}

	const view = $derived(timerView(timer, now));

	const display = $derived(
		view.remainingMs !== null
			? formatRemaining(view.remainingMs)
			: timer.kind === 'duration'
				? formatRemaining(timer.durationMs)
				: '—'
	);

	const subtitle = $derived.by(() => {
		const parts: string[] = [];
		if (timer.kind === 'target') parts.push(describeSchedule(timer.schedule, timer.timeZone));
		const end = view.actualEnd;
		switch (view.status) {
			case 'idle':
				parts.push(timer.kind === 'duration' ? 'Ready' : 'No days selected');
				break;
			case 'running':
				// Target timers already show their time; repeat it only once pauses moved it.
				if (end !== null && (timer.kind === 'duration' || end !== view.baseEnd)) {
					parts.push(`Ends ${formatClockTime(end)}`);
				}
				break;
			case 'paused':
				parts.push('Paused');
				break;
			case 'overtime':
				if (end !== null) parts.push(`Ended ${formatClockTime(end)}`);
				break;
			case 'done':
				parts.push('Done');
				break;
		}
		return parts.join(' · ');
	});

	const timeClass = $derived(
		view.status === 'overtime'
			? 'text-red-600 dark:text-red-400'
			: view.status === 'paused' || view.status === 'done' || view.status === 'idle'
				? 'text-neutral-400 dark:text-neutral-500'
				: ''
	);
</script>

<article
	aria-label={timer.label}
	data-status={view.status}
	class="rounded-xl border border-l-8 border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 {accentClass(
		timer.color
	)}"
>
	<div class="flex items-start justify-between gap-3">
		<div class="min-w-0">
			<h2 class="truncate font-medium">
				{#if timer.icon}<span aria-hidden="true" class="mr-1">{timer.icon}</span>{/if}{timer.label}
			</h2>
			{#if subtitle}<p class="text-sm text-neutral-500">{subtitle}</p>{/if}
		</div>
		<div class="flex shrink-0 gap-1 text-sm text-neutral-500">
			<button
				type="button"
				class="rounded-md px-2 py-1 hover:bg-neutral-100 dark:hover:bg-neutral-800"
				onclick={onEdit}
			>
				Edit
			</button>
			<button
				type="button"
				class="rounded-md px-2 py-1 hover:bg-neutral-100 dark:hover:bg-neutral-800"
				onclick={onDelete}
			>
				Delete
			</button>
		</div>
	</div>

	<p
		class="mt-2 font-mono text-5xl font-light tracking-tight tabular-nums {timeClass}"
		role="timer"
	>
		{display}
	</p>

	{#if actionsFor(timer.kind, view.status).length > 0}
		<div class="mt-4 flex gap-2">
			{#each actionsFor(timer.kind, view.status) as action, i (action)}
				<button
					type="button"
					class={i === 0
						? 'rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200'
						: 'rounded-lg border border-neutral-300 px-4 py-2 font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800'}
					onclick={() => onAction(action)}
				>
					{LABELS[action]}
				</button>
			{/each}
		</div>
	{/if}
</article>
