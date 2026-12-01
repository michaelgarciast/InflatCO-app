<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { SvelteURL } from 'svelte/reactivity';
	import Icon from '#lib/components/Icon.svelte';
	import TrendBadge from '#lib/components/TrendBadge.svelte';
	import { api } from '#lib/api.ts';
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

	const filterCount = $derived([storeType, storeId, from, to].filter(Boolean).length);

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

<svelte:head>
	<title>{product.name} · InflatCO</title>
</svelte:head>

<div class="space-y-5">
	<header class="flex items-center gap-3">
		<a
			href={resolve('/productos')}
			class="btn btn-ghost btn-sm -ml-2 shrink-0"
			aria-label="Volver a productos"
		>
			<Icon name="left" class="size-5" />
		</a>
		<div class="min-w-0 flex-1">
			<h1 class="truncate text-xl font-semibold tracking-tight">{product.name}</h1>
			<p class="truncate text-xs text-muted">
				{product.category} · empaque {formatSize(product)}
			</p>
		</div>
	</header>

	{#if editing}
		<div class="card space-y-3 p-4">
			<label class="label mb-0">
				Nombre
				<input type="text" bind:value={name} class="input mt-1.5" />
			</label>
			<label class="label mb-0">
				Categoría
				<input type="text" bind:value={category} class="input mt-1.5" />
			</label>
			<div class="grid grid-cols-2 gap-3">
				<label class="label mb-0">
					Tamaño del empaque
					<input
						type="number"
						bind:value={baseSize}
						min="0.001"
						step="any"
						inputmode="decimal"
						class="input mt-1.5"
					/>
				</label>
				<label class="label mb-0">
					Unidad
					<select bind:value={baseUnit} class="input mt-1.5">
						{#each baseUnits as unit (unit)}
							<option value={unit}>{unit}</option>
						{/each}
					</select>
				</label>
			</div>
			{#if baseUnit !== product.baseUnit || Number(baseSize) !== Number(product.baseSize)}
				<p class="text-xs text-muted">
					Se recalcularán los precios de las compras ya registradas de este producto.
				</p>
			{/if}
			{#if error}<p class="alert alert-danger">{error}</p>{/if}
			<div class="flex gap-2">
				<button
					type="button"
					onclick={() => {
						editing = false;
						error = '';
					}}
					disabled={busy}
					class="btn btn-outline btn-sm flex-1"
				>
					Cancelar
				</button>
				<button
					type="button"
					onclick={save}
					disabled={busy || !valid}
					class="btn btn-primary btn-sm flex-1"
				>
					{busy ? 'Guardando…' : 'Guardar'}
				</button>
			</div>
		</div>
	{:else}
		<button type="button" onclick={() => (editing = true)} class="btn btn-outline btn-sm w-full">
			Editar producto
		</button>
	{/if}

	<form
		onsubmit={(e) => {
			e.preventDefault();
			void applyFilters();
		}}
	>
		<details class="card group">
			<summary class="flex cursor-pointer items-center gap-2 px-4 py-3 text-sm font-medium">
				<Icon name="filter" class="size-4 text-muted" />
				Filtros del historial
				{#if filterCount}
					<span class="chip bg-elevated text-ink">{filterCount}</span>
				{/if}
				<Icon
					name="chevron"
					class="ml-auto size-4 text-muted transition-transform group-open:rotate-180"
				/>
			</summary>
			<div class="grid grid-cols-2 gap-3 border-t border-line p-4">
				<select bind:value={storeType} aria-label="Tipo de tienda" class="input">
					<option value="">Todos los tipos</option>
					{#each Object.keys(storeTypeLabels) as type (type)}
						<option value={type}>{storeTypeLabels[type as StoreType]}</option>
					{/each}
				</select>
				<select bind:value={storeId} aria-label="Tienda" class="input">
					<option value="">Todas las tiendas</option>
					{#each data.stores as store (store.id)}
						<option value={store.id}>{store.name}</option>
					{/each}
				</select>
				<input type="date" bind:value={from} aria-label="Desde" class="input" />
				<input type="date" bind:value={to} aria-label="Hasta" class="input" />
			</div>
			<div class="flex gap-2 border-t border-line p-4">
				<button class="btn btn-primary btn-sm flex-1">Filtrar</button>
				{#if filterCount}
					<a
						href={resolve('/productos/[id]', { id: product.id })}
						class="btn btn-outline btn-sm flex-1"
					>
						Quitar
					</a>
				{/if}
			</div>
		</details>
	</form>

	<div class="space-y-3">
		<h2 class="font-semibold tracking-tight">Historial de precios</h2>
		<ul class="card divide-y divide-line">
			{#each history.data as row (row.receiptId)}
				<li class="space-y-2 p-4">
					<div class="flex items-start justify-between gap-2">
						<div class="min-w-0">
							<p class="font-medium">{formatDate(row.purchasedAt)}</p>
							<p class="mt-0.5 text-xs text-muted">
								{row.store.name} · {storeTypeLabels[row.store.type]}
							</p>
						</div>
						<TrendBadge trend={row.trend} changePct={row.changePct} />
					</div>
					<div class="flex items-baseline justify-between gap-2">
						<p class="font-semibold tabular-nums">
							{formatBaseUnitPrice(row.unitPriceBase, product.baseUnit)}
						</p>
						<p class="text-xs text-muted">
							{formatPackagePrice(row.unitPriceBase, product.baseSize)} por empaque
						</p>
					</div>
				</li>
			{:else}
				<li class="p-6 text-center text-sm text-muted">No hay compras con esos filtros</li>
			{/each}
		</ul>
	</div>
</div>
