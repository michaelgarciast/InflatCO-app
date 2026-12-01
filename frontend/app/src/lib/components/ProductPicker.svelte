<script lang="ts">
	import { api } from '#lib/api.ts';
	import type { BaseUnit, NewProduct, Product, ProductSelection } from '#lib/types.ts';

	const baseUnits: BaseUnit[] = ['g', 'ml', 'und'];

	let {
		value = $bindable(null),
		suggested = null
	}: { value?: ProductSelection | null; suggested?: NewProduct | null } = $props();

	let q = $state('');
	let results = $state<Product[]>([]);
	let selected = $state<Product | null>(null);
	let creating = $state(false);
	let name = $state('');
	let category = $state('');
	let baseUnit = $state<BaseUnit>('und');
	let baseSize = $state('');
	let timer: ReturnType<typeof setTimeout> | undefined;

	function syncNew() {
		const n = name.trim();
		const c = category.trim();
		const s = Number(baseSize);
		value = n && c && s > 0 ? { product: { name: n, category: c, baseUnit, baseSize: s } } : null;
	}

	function onInput() {
		clearTimeout(timer);
		const text = q.trim();
		if (!text) {
			results = [];
			return;
		}
		timer = setTimeout(() => {
			api<Product[]>(`/products?q=${encodeURIComponent(text)}`)
				.then((list) => {
					if (q.trim() === text) results = list;
				})
				.catch(() => {
					results = [];
				});
		}, 250);
	}

	function pick(product: Product) {
		selected = product;
		creating = false;
		q = product.name;
		results = [];
		value = { productId: product.id };
	}

	function create() {
		selected = null;
		creating = true;
		results = [];
		name = q.trim();
		syncNew();
	}

	function useSuggested() {
		if (!suggested) return;
		selected = null;
		creating = true;
		results = [];
		name = suggested.name;
		category = suggested.category;
		baseUnit = suggested.baseUnit;
		baseSize = String(suggested.baseSize);
		syncNew();
	}

	function setUnit(unit: BaseUnit) {
		baseUnit = unit;
		syncNew();
	}

	function reset() {
		selected = null;
		creating = false;
		results = [];
		q = '';
		name = '';
		category = '';
		baseSize = '';
		value = null;
	}
</script>

{#if selected}
	<div class="flex items-center justify-between rounded-lg border p-3">
		<p class="min-w-0">
			{selected.name}
			<span class="text-sm text-gray-500">· {selected.category}</span>
		</p>
		<button type="button" onclick={reset} class="shrink-0 text-sm underline">Cambiar</button>
	</div>
{:else if creating}
	<div class="space-y-2 rounded-lg border p-3">
		<p class="text-sm font-medium">Producto nuevo</p>
		<input
			type="text"
			bind:value={name}
			oninput={syncNew}
			placeholder="Nombre (ej. Leche entera)"
			class="w-full rounded-lg border p-2"
		/>
		<input
			type="text"
			bind:value={category}
			oninput={syncNew}
			placeholder="Categoría (ej. Lácteos)"
			class="w-full rounded-lg border p-2"
		/>
		<div class="flex items-center gap-2">
			<input
				type="number"
				bind:value={baseSize}
				oninput={syncNew}
				min="0.001"
				step="any"
				inputmode="decimal"
				placeholder="Tamaño del empaque"
				class="w-full rounded-lg border p-2"
			/>
			<div class="flex shrink-0 gap-1">
				{#each baseUnits as unit (unit)}
					<button
						type="button"
						onclick={() => setUnit(unit)}
						class="rounded-lg border px-3 py-2 text-sm {baseUnit === unit
							? 'border-black bg-black text-white'
							: ''}"
					>
						{unit}
					</button>
				{/each}
			</div>
		</div>
		<button type="button" onclick={reset} class="text-sm underline">Buscar en el catálogo</button>
	</div>
{:else}
	<div class="space-y-2">
		<input
			type="search"
			bind:value={q}
			oninput={onInput}
			placeholder="Buscar producto…"
			class="w-full rounded-lg border p-2"
		/>
		{#each results as product (product.id)}
			<button
				type="button"
				onclick={() => pick(product)}
				class="w-full rounded-lg border p-2 text-left"
			>
				{product.name}
				<span class="text-sm text-gray-500">· {product.category}</span>
			</button>
		{/each}
		{#if q.trim()}
			<button
				type="button"
				onclick={create}
				class="w-full rounded-lg border border-dashed p-2 text-left"
			>
				Producto nuevo: “{q.trim()}”
			</button>
		{/if}
		{#if suggested}
			<button
				type="button"
				onclick={useSuggested}
				class="w-full rounded-lg border border-dashed p-2 text-left"
			>
				Usar sugerencia: {suggested.name} ({suggested.category}, {suggested.baseSize}{suggested.baseUnit})
			</button>
		{/if}
	</div>
{/if}
