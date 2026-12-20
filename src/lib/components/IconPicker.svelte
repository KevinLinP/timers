<script lang="ts">
	import { ICON_PRESETS } from './palette';

	let { value = $bindable(null) }: { value: string | null } = $props();

	const button =
		'flex h-10 min-w-10 items-center justify-center rounded-lg text-xl aria-pressed:bg-neutral-700 aria-pressed:ring-2 aria-pressed:ring-white';
</script>

<fieldset>
	<legend class="text-sm font-medium">Icon</legend>
	<div class="mt-2 flex flex-wrap gap-1">
		<button
			type="button"
			class="{button} px-2 text-sm text-neutral-400 aria-pressed:text-neutral-100"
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
			class="w-20 rounded-md border-neutral-500 bg-neutral-900 text-center text-neutral-100 focus:border-blue-400 focus:ring-blue-400"
			bind:value={() => value ?? '', (v) => (value = v.trim() || null)}
		/>
	</label>
</fieldset>
