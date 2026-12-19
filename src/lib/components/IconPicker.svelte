<script lang="ts">
	import { ICON_PRESETS } from './palette';

	let { value = $bindable(null) }: { value: string | null } = $props();

	const button =
		'flex h-10 min-w-10 items-center justify-center rounded-lg text-xl aria-pressed:bg-neutral-200 aria-pressed:ring-2 aria-pressed:ring-neutral-900 dark:aria-pressed:bg-neutral-700 dark:aria-pressed:ring-white';
</script>

<fieldset>
	<legend class="text-sm font-medium">Icon</legend>
	<div class="mt-2 flex flex-wrap gap-1">
		<button
			type="button"
			class="{button} px-2 text-sm text-neutral-500"
			aria-pressed={value === null}
			onclick={() => (value = null)}
		>
			None
		</button>
		{#each ICON_PRESETS as emoji (emoji)}
			<button
				type="button"
				class={button}
				aria-pressed={value === emoji}
				onclick={() => (value = emoji)}
			>
				{emoji}
			</button>
		{/each}
	</div>
	<label class="mt-2 flex items-center gap-2 text-sm">
		<span>Other emoji</span>
		<input
			type="text"
			maxlength="8"
			class="w-20 rounded-md border-neutral-300 text-center dark:border-neutral-600 dark:bg-neutral-900"
			bind:value={() => value ?? '', (v) => (value = v.trim() || null)}
		/>
	</label>
</fieldset>
