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
	aria-label="Descripción"
	class="input"
/>
<div class="grid grid-cols-2 gap-2">
	<input
		type="number"
		bind:value={quantity}
		min="0.001"
		step="any"
		inputmode="decimal"
		placeholder="Cantidad"
		aria-label="Cantidad"
		class="input"
	/>
	<select bind:value={unit} aria-label="Unidad" class="input">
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
		aria-label="Precio unitario"
		class="input"
	/>
	<input
		type="number"
		bind:value={discount}
		min="0"
		step="1"
		inputmode="numeric"
		placeholder="Descuento"
		aria-label="Descuento"
		class="input"
	/>
</div>
