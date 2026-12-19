<script lang="ts">
	import { untrack } from 'svelte';
	import { WEEK_ORDER, WEEKDAY_SHORT } from '../timers/format';
	import {
		initialFormValues,
		validateForm,
		type FormErrors,
		type FormResult
	} from '../timers/form';
	import type { Timer } from '../timers/types';
	import ColorPicker from './ColorPicker.svelte';
	import IconPicker from './IconPicker.svelte';

	type Props = {
		/** timer to edit; omit to create */
		initial?: Timer;
		/** device time zone, used for new target timers */
		timeZone: string;
		now: () => number;
		onSave: (result: FormResult) => void;
		onCancel: () => void;
	};

	let { initial, timeZone, now, onSave, onCancel }: Props = $props();

	// The form edits a copy; later changes to `initial` (e.g. live sync) don't reset it.
	const editing = untrack(() => initial !== undefined);
	let values = $state(untrack(() => initialFormValues(initial, timeZone, now())));
	let errors = $state<FormErrors>({});

	function submit(event: SubmitEvent) {
		event.preventDefault();
		const outcome = validateForm($state.snapshot(values), { timeZone, now: now(), initial });
		if (outcome.ok) {
			errors = {};
			onSave(outcome.result);
		} else {
			errors = outcome.errors;
		}
	}

	function toggleDay(day: number) {
		values.days = values.days.includes(day)
			? values.days.filter((d) => d !== day)
			: [...values.days, day];
	}

	const input =
		'mt-1 block w-full rounded-lg border-neutral-300 dark:border-neutral-600 dark:bg-neutral-900';
	const segment =
		'flex-1 cursor-pointer rounded-md px-3 py-2 text-center text-sm font-medium has-checked:bg-white has-checked:shadow-sm dark:has-checked:bg-neutral-700';
</script>

<form class="mx-auto max-w-xl space-y-6 p-4" novalidate onsubmit={submit}>
	<h2 class="text-lg font-semibold">{editing ? 'Edit timer' : 'New timer'}</h2>

	{#if !editing}
		<fieldset>
			<legend class="sr-only">Timer type</legend>
			<div class="flex gap-1 rounded-lg bg-neutral-100 p-1 dark:bg-neutral-800">
				<label class={segment}>
					<input type="radio" class="sr-only" value="duration" bind:group={values.kind} />
					Countdown
				</label>
				<label class={segment}>
					<input type="radio" class="sr-only" value="target" bind:group={values.kind} />
					Until a time
				</label>
			</div>
		</fieldset>
	{/if}

	<div>
		<label class="block">
			<span class="text-sm font-medium">Label</span>
			<input
				type="text"
				class={input}
				maxlength="100"
				aria-invalid={errors.label ? 'true' : undefined}
				aria-describedby={errors.label ? 'label-error' : undefined}
				bind:value={values.label}
			/>
		</label>
		{#if errors.label}<p id="label-error" class="mt-1 text-sm text-red-600">{errors.label}</p>{/if}
	</div>

	{#if values.kind === 'duration'}
		<fieldset aria-describedby={errors.duration ? 'duration-error' : undefined}>
			<legend class="text-sm font-medium">Duration</legend>
			<div class="mt-1 grid grid-cols-3 gap-2">
				<label class="text-sm text-neutral-500">
					Hours<input
						type="number"
						min="0"
						inputmode="numeric"
						class={input}
						bind:value={values.hours}
					/>
				</label>
				<label class="text-sm text-neutral-500">
					Minutes<input
						type="number"
						min="0"
						inputmode="numeric"
						class={input}
						bind:value={values.minutes}
					/>
				</label>
				<label class="text-sm text-neutral-500">
					Seconds<input
						type="number"
						min="0"
						inputmode="numeric"
						class={input}
						bind:value={values.seconds}
					/>
				</label>
			</div>
			{#if errors.duration}<p id="duration-error" class="mt-1 text-sm text-red-600">
					{errors.duration}
				</p>{/if}
		</fieldset>
	{:else}
		<div class="space-y-4">
			<label class="block">
				<span class="text-sm font-medium">Time</span>
				<input type="time" class={input} bind:value={values.time} />
			</label>

			<label class="flex items-center gap-2">
				<input type="checkbox" class="rounded" bind:checked={values.repeat} />
				<span class="text-sm font-medium">Repeat</span>
			</label>

			{#if values.repeat}
				<fieldset>
					<legend class="text-sm font-medium">Days</legend>
					<div class="mt-1 flex gap-1">
						{#each WEEK_ORDER as day (day)}
							<button
								type="button"
								class="flex-1 rounded-md border border-neutral-300 py-2 text-sm aria-pressed:border-neutral-900 aria-pressed:bg-neutral-900 aria-pressed:text-white dark:border-neutral-600 dark:aria-pressed:border-white dark:aria-pressed:bg-white dark:aria-pressed:text-neutral-900"
								aria-pressed={values.days.includes(day)}
								onclick={() => toggleDay(day)}
							>
								{WEEKDAY_SHORT[day]}
							</button>
						{/each}
					</div>
					{#if errors.days}<p class="mt-1 text-sm text-red-600">{errors.days}</p>{/if}
				</fieldset>
			{:else}
				<label class="block">
					<span class="text-sm font-medium">Date</span>
					<input type="date" class={input} bind:value={values.date} />
				</label>
			{/if}

			{#if errors.when}<p class="text-sm text-red-600">{errors.when}</p>{/if}
		</div>
	{/if}

	<ColorPicker bind:value={values.color} />
	<IconPicker bind:value={values.icon} />

	<div class="flex justify-end gap-2 pt-2">
		<button
			type="button"
			class="rounded-lg px-4 py-2 font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
			onclick={onCancel}
		>
			Cancel
		</button>
		<button
			type="submit"
			class="rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
		>
			{editing ? 'Save' : 'Create'}
		</button>
	</div>
</form>
