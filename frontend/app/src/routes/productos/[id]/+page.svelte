<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { SvelteURL } from 'svelte/reactivity';
	import { api } from '#lib/api.ts';
	import TrendBadge from '#lib/components/TrendBadge.svelte';
	import { formatBaseUnitPrice, formatDate, formatPackagePrice, formatSize } from '#lib/format.ts';
	import { errorMessage, storeTypeLabels } from '#lib/messages.ts';
	import { baseUnits, type BaseUnit, type Product, type StoreType } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const history = $derived(data.history);
	const product = $derived(history.product);

	let editing = $state(false);
	let busy = $state(false);
	let error = $state('');
	let name = $state('');
	let category = $state('');
	let baseUnit = $state<BaseUnit>('und');
	let baseSize = $state('');

	// $derived editable: vuelve al valor de la URL al navegar (ver /facturas).
	const param = (key: string) => page.url.searchParams.get(key) ?? '';
	let storeType = $derived(param('storeType'));
	let storeId = $derived(param('storeId'));
	let from = $derived(param('from'));
	let to = $derived(param('to'));

	$effect(() => {
		if (!editing) {
			name = product.name;
			category = product.category;
			baseUnit = product.baseUnit;
			baseSize = String(Number(product.baseSize));
		}
	});

	const valid = $derived(name.trim() && category.trim() && Number(baseSize) > 0);

	function applyFilters() {
		const url = new SvelteURL(resolve('/productos/[id]', { id: product.id }), page.url.origin);
		if (storeType) url.searchParams.set('storeType', storeType);
		if (storeId) url.searchParams.set('storeId', storeId);
		if (from) url.searchParams.set('from', from);
		if (to) url.searchParams.set('to', to);
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- la ruta ya pasa por resolve(); resolve() no admite query strings
		return goto(url);
	}

	async function save() {
		if (busy || !valid) return;
		const size = Number(baseSize);
		const body: { name?: string; category?: string; baseUnit?: BaseUnit; baseSize?: number } = {};
		if (name.trim() !== product.name) body.name = name.trim();
		if (category.trim() !== product.category) body.category = category.trim();
		if (baseUnit !== product.baseUnit) body.baseUnit = baseUnit;
		if (size !== Number(product.baseSize)) body.baseSize = size;
		if (!Object.keys(body).length) {
			editing = false;
			return;
		}

		busy = true;
		error = '';
		try {
			await api<Product>(`/products/${product.id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body)
			});
			editing = false;
			await invalidate('app:product');
		} catch (e) {
			error = errorMessage(e);
		} finally {
			busy = false;
		}
	}
</script>

<div class="space-y-6">
	<div>
		<a href={resolve('/productos')} class="text-sm underline">← Productos</a>
		<h1 class="text-2xl font-semibold">{product.name}</h1>
		<p class="text-sm text-gray-500">
			{product.category} · empaque {formatSize(product)}
		</p>
	</div>

	{#if editing}
		<div class="space-y-3 rounded-lg border p-3">
			<label class="block text-sm">
				Nombre
				<input type="text" bind:value={name} class="mt-1 w-full rounded-lg border p-2" />
			</label>
			<label class="block text-sm">
				Categoría
				<input type="text" bind:value={category} class="mt-1 w-full rounded-lg border p-2" />
			</label>
			<div class="grid grid-cols-2 gap-2">
				<label class="block text-sm">
					Tamaño del empaque
					<input
						type="number"
						bind:value={baseSize}
						min="0.001"
						step="any"
						inputmode="decimal"
						class="mt-1 w-full rounded-lg border p-2"
					/>
				</label>
				<label class="block text-sm">
					Unidad
					<select bind:value={baseUnit} class="mt-1 w-full rounded-lg border p-2">
						{#each baseUnits as unit (unit)}
							<option value={unit}>{unit}</option>
						{/each}
					</select>
				</label>
			</div>
			{#if baseUnit !== product.baseUnit || Number(baseSize) !== Number(product.baseSize)}
				<p class="text-xs text-gray-500">
					Se recalcularán los precios de las compras ya registradas de este producto.
				</p>
			{/if}
			{#if error}<p class="text-sm text-red-600">{error}</p>{/if}
			<div class="flex gap-2">
				<button
					type="button"
					onclick={() => {
						editing = false;
						error = '';
					}}
					disabled={busy}
					class="flex-1 rounded-lg border p-2 disabled:opacity-50"
				>
					Cancelar
				</button>
				<button
					type="button"
					onclick={save}
					disabled={busy || !valid}
					class="flex-1 rounded-lg bg-black p-2 text-white disabled:opacity-50"
				>
					{busy ? 'Guardando…' : 'Guardar'}
				</button>
			</div>
		</div>
	{:else}
		<button type="button" onclick={() => (editing = true)} class="w-full rounded-lg border p-3">
			Editar producto
		</button>
	{/if}

	<form
		onsubmit={(e) => {
			e.preventDefault();
			void applyFilters();
		}}
		class="space-y-2 rounded-lg border p-3"
	>
		<p class="text-sm font-medium">Filtros del historial</p>
		<div class="grid grid-cols-2 gap-2">
			<select bind:value={storeType} class="w-full rounded-lg border p-2">
				<option value="">Todos los tipos</option>
				{#each Object.keys(storeTypeLabels) as type (type)}
					<option value={type}>{storeTypeLabels[type as StoreType]}</option>
				{/each}
			</select>
			<select bind:value={storeId} class="w-full rounded-lg border p-2">
				<option value="">Todas las tiendas</option>
				{#each data.stores as store (store.id)}
					<option value={store.id}>{store.name}</option>
				{/each}
			</select>
			<input
				type="date"
				bind:value={from}
				aria-label="Desde"
				class="w-full rounded-lg border p-2"
			/>
			<input type="date" bind:value={to} aria-label="Hasta" class="w-full rounded-lg border p-2" />
		</div>
		<div class="flex gap-2">
			<button class="flex-1 rounded-lg bg-black p-2 text-white">Filtrar</button>
			<a
				href={resolve('/productos/[id]', { id: product.id })}
				class="flex-1 rounded-lg border p-2 text-center"
			>
				Quitar filtros
			</a>
		</div>
	</form>

	<div class="space-y-2">
		<h2 class="font-medium">Historial de precios</h2>
		<ul class="divide-y rounded-lg border">
			{#each history.data as row (row.receiptId)}
				<li class="space-y-2 p-3">
					<div class="flex items-start justify-between gap-2">
						<div>
							<p class="font-medium">{formatDate(row.purchasedAt)}</p>
							<p class="text-sm text-gray-500">
								{row.store.name} · {storeTypeLabels[row.store.type]}
							</p>
						</div>
						<TrendBadge trend={row.trend} changePct={row.changePct} />
					</div>
					<div class="flex items-baseline justify-between gap-2">
						<p class="font-semibold">{formatBaseUnitPrice(row.unitPriceBase, product.baseUnit)}</p>
						<p class="text-sm text-gray-500">
							{formatPackagePrice(row.unitPriceBase, product.baseSize)} por empaque
						</p>
					</div>
				</li>
			{:else}
				<li class="p-3 text-gray-500">No hay compras con esos filtros</li>
			{/each}
		</ul>
	</div>
</div>
