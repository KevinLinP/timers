<script lang="ts">
	import { COLOR_KEYS, COLORS } from './palette';

	let { value = $bindable(null) }: { value: string | null } = $props();

	const ring =
		'peer-checked:ring-2 peer-checked:ring-white peer-checked:ring-offset-2 peer-checked:ring-offset-neutral-950 peer-focus-visible:outline-2 peer-focus-visible:outline-blue-400 peer-focus-visible:outline-offset-4';
</script>

<fieldset>
	<legend class="text-sm font-medium">Color</legend>
	<div class="mt-2 flex flex-wrap gap-3">
		<label class="cursor-pointer">
			<input
				type="radio"
				name="color"
				class="peer sr-only"
				checked={value === null}
				onchange={() => (value = null)}
			/>
			<span
				aria-hidden="true"
				class="flex size-8 items-center justify-center rounded-full border border-neutral-500 text-neutral-400 {ring}"
			>
				∅
			</span>
			<span class="sr-only">None</span>
		</label>
		{#each COLOR_KEYS as key (key)}
			<label class="cursor-pointer" title={COLORS[key].name}>
				<input
					type="radio"
					name="color"
					class="peer sr-only"
					checked={value === key}
					onchange={() => (value = key)}
				/>
				<span aria-hidden="true" class="block size-8 rounded-full {COLORS[key].swatch} {ring}"
				></span>
				<span class="sr-only">{COLORS[key].name}</span>
			</label>
		{/each}
	</div>
</fieldset>
