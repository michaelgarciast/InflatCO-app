<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { api } from '#lib/api.ts';
	import {
		baseUnits,
		type BaseUnit,
		type NewProduct,
		type Product,
		type ProductSelection
	} from '#lib/types.ts';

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
	<div class="card flex items-center justify-between gap-3 p-4">
		<p class="flex min-w-0 items-center gap-2 font-medium">
			<Icon name="check" class="size-4 shrink-0 text-success" />
			<span class="truncate">{selected.name}</span>
		</p>
		<button type="button" onclick={reset} class="btn btn-ghost btn-sm shrink-0">Cambiar</button>
	</div>
{:else if creating}
	<div class="card space-y-3 p-4">
		<p class="text-sm font-medium">Producto nuevo</p>
		<label class="label">
			Nombre
			<input
				type="text"
				bind:value={name}
				oninput={syncNew}
				placeholder="Ej. Leche entera"
				class="input"
			/>
		</label>
		<label class="label">
			Categoría
			<input
				type="text"
				bind:value={category}
				oninput={syncNew}
				placeholder="Ej. Lácteos"
				class="input"
			/>
		</label>
		<div class="flex items-end gap-2">
			<label class="label mb-0 flex-1">
				Tamaño del empaque
				<input
					type="number"
					bind:value={baseSize}
					oninput={syncNew}
					min="0.001"
					step="any"
					inputmode="decimal"
					placeholder="Ej. 900"
					class="input"
				/>
			</label>
			<div class="flex shrink-0 gap-1 pb-0.5">
				{#each baseUnits as unit (unit)}
					<button
						type="button"
						onclick={() => setUnit(unit)}
						aria-pressed={baseUnit === unit}
						class="btn btn-sm px-3 {baseUnit === unit ? 'btn-primary' : 'btn-outline'}"
					>
						{unit}
					</button>
				{/each}
			</div>
		</div>
		<button
			type="button"
			onclick={reset}
			class="text-sm text-muted underline underline-offset-2 hover:text-ink"
		>
			Buscar en el catálogo
		</button>
	</div>
{:else}
	<div class="space-y-2">
		<input
			type="search"
			bind:value={q}
			oninput={onInput}
			placeholder="Buscar producto…"
			class="input"
		/>
		{#if results.length}
			<div class="card divide-y divide-line overflow-hidden">
				{#each results as product (product.id)}
					<button
						type="button"
						onclick={() => pick(product)}
						class="flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-elevated"
					>
						<span class="min-w-0 truncate font-medium">{product.name}</span>
						<span class="shrink-0 text-xs text-muted">{product.category}</span>
					</button>
				{/each}
			</div>
		{/if}
		{#if q.trim()}
			<button
				type="button"
				onclick={create}
				class="w-full rounded-xl border-2 border-dashed border-line px-4 py-3 text-left text-sm font-medium text-muted transition-colors hover:border-ink hover:text-ink"
			>
				Producto nuevo: “{q.trim()}”
			</button>
		{/if}
		{#if suggested}
			<button
				type="button"
				onclick={useSuggested}
				class="w-full rounded-xl border-2 border-dashed border-line px-4 py-3 text-left text-sm font-medium text-muted transition-colors hover:border-ink hover:text-ink"
			>
				Usar sugerencia: {suggested.name} ({suggested.category}, {suggested.baseSize}{suggested.baseUnit})
			</button>
		{/if}
	</div>
{/if}
