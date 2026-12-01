<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { SvelteURL } from 'svelte/reactivity';
	import {
		formatBaseUnitPrice,
		formatCOP,
		formatDate,
		formatMonth,
		formatPackagePrice,
		formatSize
	} from '#lib/format.ts';
	import { storeTypeLabels } from '#lib/messages.ts';
	import type { StoreType } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// $derived editable: vuelve al valor de la URL al navegar (ver /facturas).
	const param = (key: string) => page.url.searchParams.get(key) ?? '';
	let q = $derived(param('q'));
	let storeType = $derived(param('storeType'));
	let storeId = $derived(param('storeId'));
	let from = $derived(param('from'));
	let to = $derived(param('to'));
	let category = $derived(param('category'));
	let groupBy = $derived(param('groupBy') === 'storeType' ? 'storeType' : 'month');

	function applyFilters() {
		const url = new SvelteURL(resolve('/reportes'), page.url.origin);
		if (q.trim()) url.searchParams.set('q', q.trim());
		if (storeType) url.searchParams.set('storeType', storeType);
		if (storeId) url.searchParams.set('storeId', storeId);
		if (from) url.searchParams.set('from', from);
		if (to) url.searchParams.set('to', to);
		if (category.trim()) url.searchParams.set('category', category.trim());
		if (groupBy !== 'month') url.searchParams.set('groupBy', groupBy);
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- la ruta ya pasa por resolve(); resolve() no admite query strings
		return goto(url);
	}

	// Cambia un solo parámetro sobre los filtros ya aplicados (página o agrupación).
	function setParam(key: string, value: string | null) {
		const url = new SvelteURL(page.url.href);
		if (value) url.searchParams.set(key, value);
		else url.searchParams.delete(key);
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- misma ruta ya resuelta, solo cambia el query string
		return goto(url, { reset: key !== 'groupBy' });
	}

	const cheapest = $derived(data.cheapestReport);
	const pages = $derived(Math.max(1, Math.ceil(cheapest.total / cheapest.limit)));

	function spendingLabel(key: string) {
		return data.spendingReport.groupBy === 'month'
			? formatMonth(key)
			: storeTypeLabels[key as StoreType];
	}
</script>

<div class="space-y-6">
	<div>
		<a href={resolve('/')} class="text-sm underline">← Volver</a>
		<h1 class="text-2xl font-semibold">Reportes</h1>
	</div>

	<form
		onsubmit={(e) => {
			e.preventDefault();
			void applyFilters();
		}}
		class="space-y-2 rounded-lg border p-3"
	>
		<input
			type="search"
			bind:value={q}
			placeholder="Producto o tienda (solo más barato)"
			class="w-full rounded-lg border p-2"
		/>
		<div class="grid grid-cols-2 gap-2">
			<input
				type="text"
				bind:value={category}
				placeholder="Categoría"
				class="w-full rounded-lg border p-2"
			/>
			<select bind:value={storeType} class="w-full rounded-lg border p-2">
				<option value="">Todos los tipos</option>
				{#each Object.keys(storeTypeLabels) as type (type)}
					<option value={type}>{storeTypeLabels[type as StoreType]}</option>
				{/each}
			</select>
			<select bind:value={storeId} class="col-span-2 w-full rounded-lg border p-2">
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
			<a href={resolve('/reportes')} class="flex-1 rounded-lg border p-2 text-center">
				Quitar filtros
			</a>
		</div>
	</form>

	<section class="space-y-3">
		<div>
			<h2 class="text-lg font-medium">Dónde está más barato</h2>
			<p class="text-sm text-gray-500">
				Último precio registrado en cada tienda · {cheapest.total}
				{cheapest.total === 1 ? 'producto' : 'productos'}
			</p>
		</div>
		<ul class="space-y-3">
			{#each cheapest.data as row (row.product.id)}
				<li class="space-y-3 rounded-lg border p-3">
					<div class="flex items-start justify-between gap-2">
						<div class="min-w-0">
							<a
								href={resolve('/productos/[id]', { id: row.product.id })}
								class="font-medium underline"
							>
								{row.product.name}
							</a>
							<p class="text-sm text-gray-500">
								{row.product.category} · empaque {formatSize(row.product)}
							</p>
						</div>
						<div class="shrink-0 text-right">
							<p class="font-semibold">
								{formatBaseUnitPrice(row.cheapest.unitPriceBase, row.product.baseUnit)}
							</p>
							<p class="text-xs text-gray-500">
								{formatPackagePrice(row.cheapest.unitPriceBase, row.product.baseSize)} por empaque
							</p>
						</div>
					</div>
					<p class="rounded-lg bg-green-50 p-2 text-sm">
						Más barato en <strong>{row.cheapest.store.name}</strong>
						({storeTypeLabels[row.cheapest.store.type]}) · {formatDate(row.cheapest.purchasedAt)}
					</p>
					<div class="space-y-1 text-sm">
						{#each row.byStoreType as price (price.store.type)}
							<div class="flex items-baseline justify-between gap-2">
								<span class="text-gray-500">{storeTypeLabels[price.store.type]}</span>
								<span>
									{formatBaseUnitPrice(price.unitPriceBase, row.product.baseUnit)} · {price.store
										.name}
								</span>
							</div>
						{/each}
					</div>
				</li>
			{:else}
				<li class="rounded-lg border p-3 text-gray-500">No hay precios con esos filtros</li>
			{/each}
		</ul>
		{#if pages > 1}
			<div class="flex items-center justify-between">
				<button
					disabled={cheapest.page <= 1}
					onclick={() => setParam('page', cheapest.page > 2 ? String(cheapest.page - 1) : null)}
					class="rounded-lg border px-4 py-2 disabled:opacity-50"
				>
					← Anterior
				</button>
				<span class="text-sm text-gray-500">Página {cheapest.page} de {pages}</span>
				<button
					disabled={cheapest.page >= pages}
					onclick={() => setParam('page', String(cheapest.page + 1))}
					class="rounded-lg border px-4 py-2 disabled:opacity-50"
				>
					Siguiente →
				</button>
			</div>
		{/if}
	</section>

	<section class="space-y-3">
		<div class="flex items-end justify-between gap-2">
			<div>
				<h2 class="text-lg font-medium">Gasto</h2>
				<p class="text-sm text-gray-500">Total: {formatCOP(data.spendingReport.total)}</p>
			</div>
			<label class="text-sm">
				Agrupar por
				<select
					bind:value={groupBy}
					onchange={() => void setParam('groupBy', groupBy === 'month' ? null : groupBy)}
					class="mt-1 rounded-lg border p-2"
				>
					<option value="month">Mes</option>
					<option value="storeType">Tipo de tienda</option>
				</select>
			</label>
		</div>
		<ul class="divide-y rounded-lg border">
			{#each data.spendingReport.data as row (row.key)}
				<li class="flex items-baseline justify-between gap-2 p-3">
					<span>
						<span class="block font-medium">{spendingLabel(row.key)}</span>
						<span class="text-sm text-gray-500">
							{row.receipts}
							{row.receipts === 1 ? 'factura' : 'facturas'}
						</span>
					</span>
					<span class="font-semibold">{formatCOP(row.total)}</span>
				</li>
			{:else}
				<li class="p-3 text-gray-500">No hay gasto confirmado con esos filtros</li>
			{/each}
		</ul>
	</section>
</div>
