<script lang="ts">
	import type { Unit } from '#lib/types.ts';

	const units: Unit[] = ['kg', 'g', 'l', 'ml', 'und'];

	let {
		description = $bindable(''),
		quantity = $bindable(''),
		unit = $bindable<Unit>('und'),
		unitPrice = $bindable(''),
		discount = $bindable('')
	}: {
		description?: string;
		quantity?: string;
		unit?: Unit;
		unitPrice?: string;
		discount?: string;
	} = $props();
</script>

<input
	type="text"
	bind:value={description}
	placeholder="Descripción"
	class="w-full rounded-lg border p-2"
/>
<div class="grid grid-cols-2 gap-2">
	<input
		type="number"
		bind:value={quantity}
		min="0.001"
		step="any"
		inputmode="decimal"
		placeholder="Cantidad"
		class="w-full rounded-lg border p-2"
	/>
	<select bind:value={unit} class="w-full rounded-lg border p-2">
		{#each units as u (u)}
			<option value={u}>{u}</option>
		{/each}
	</select>
	<input
		type="number"
		bind:value={unitPrice}
		min="0"
		step="1"
		inputmode="numeric"
		placeholder="Precio unitario"
		class="w-full rounded-lg border p-2"
	/>
	<input
		type="number"
		bind:value={discount}
		min="0"
		step="1"
		inputmode="numeric"
		placeholder="Descuento"
		class="w-full rounded-lg border p-2"
	/>
</div>
