<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { SvelteURL } from 'svelte/reactivity';
	import Icon from '#lib/components/Icon.svelte';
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

	const filterCount = $derived(
		[q.trim(), storeType, storeId, from, to, category.trim()].filter(Boolean).length
	);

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

	const maxSpending = $derived(Math.max(...data.spendingReport.data.map((row) => row.total), 0));

	function spendingLabel(key: string) {
		return data.spendingReport.groupBy === 'month'
			? formatMonth(key)
			: storeTypeLabels[key as StoreType];
	}
</script>

<svelte:head>
	<title>Reportes · InflatCO</title>
</svelte:head>

<div class="space-y-6">
	<div class="space-y-1">
		<h1 class="text-2xl font-semibold tracking-tight">Reportes</h1>
		<p class="text-sm text-muted">Dónde está más barato y cuánto gastas</p>
	</div>

	<form
		onsubmit={(e) => {
			e.preventDefault();
			void applyFilters();
		}}
	>
		<details class="card group" open={filterCount > 0}>
			<summary class="flex cursor-pointer items-center gap-2 px-4 py-3 text-sm font-medium">
				<Icon name="filter" class="size-4 text-muted" />
				Filtros
				{#if filterCount}
					<span class="chip bg-elevated text-ink">{filterCount}</span>
				{/if}
				<Icon
					name="chevron"
					class="ml-auto size-4 text-muted transition-transform group-open:rotate-180"
				/>
			</summary>
			<div class="space-y-3 border-t border-line p-4">
				<input
					type="search"
					bind:value={q}
					placeholder="Producto o tienda (solo más barato)"
					aria-label="Producto o tienda"
					class="input"
				/>
				<div class="grid grid-cols-2 gap-3">
					<input
						type="text"
						bind:value={category}
						placeholder="Categoría"
						aria-label="Categoría"
						class="input"
					/>
					<select bind:value={storeType} aria-label="Tipo de tienda" class="input">
						<option value="">Todos los tipos</option>
						{#each Object.keys(storeTypeLabels) as type (type)}
							<option value={type}>{storeTypeLabels[type as StoreType]}</option>
						{/each}
					</select>
					<input type="date" bind:value={from} aria-label="Desde" class="input" />
					<input type="date" bind:value={to} aria-label="Hasta" class="input" />
				</div>
				<select bind:value={storeId} aria-label="Tienda" class="input">
					<option value="">Todas las tiendas</option>
					{#each data.stores as store (store.id)}
						<option value={store.id}>{store.name}</option>
					{/each}
				</select>
			</div>
			<div class="flex gap-2 border-t border-line p-4">
				<button class="btn btn-primary btn-sm flex-1">Aplicar</button>
				{#if filterCount}
					<a href={resolve('/reportes')} class="btn btn-outline btn-sm flex-1">Quitar</a>
				{/if}
			</div>
		</details>
	</form>

	<section class="space-y-3">
		<div>
			<h2 class="text-lg font-semibold tracking-tight">Dónde está más barato</h2>
			<p class="text-sm text-muted">
				Último precio registrado en cada tienda · {cheapest.total}
				{cheapest.total === 1 ? 'producto' : 'productos'}
			</p>
		</div>
		<ul class="space-y-3">
			{#each cheapest.data as row (row.product.id)}
				<li class="card space-y-3 p-4">
					<div class="flex items-start justify-between gap-3">
						<div class="min-w-0">
							<a
								href={resolve('/productos/[id]', { id: row.product.id })}
								class="font-medium underline decoration-line underline-offset-2 hover:decoration-ink"
							>
								{row.product.name}
							</a>
							<p class="mt-0.5 text-xs text-muted">
								{row.product.category} · empaque {formatSize(row.product)}
							</p>
						</div>
						<div class="shrink-0 text-right">
							<p class="font-semibold tabular-nums">
								{formatBaseUnitPrice(row.cheapest.unitPriceBase, row.product.baseUnit)}
							</p>
							<p class="text-xs text-muted">
								{formatPackagePrice(row.cheapest.unitPriceBase, row.product.baseSize)} por empaque
							</p>
						</div>
					</div>
					<p class="rounded-xl bg-success-soft px-3 py-2 text-sm text-success">
						Más barato en <strong>{row.cheapest.store.name}</strong>
						({storeTypeLabels[row.cheapest.store.type]}) · {formatDate(row.cheapest.purchasedAt)}
					</p>
					<div class="space-y-1.5 text-sm">
						{#each row.byStoreType as price (price.store.type)}
							<div
								class="flex items-baseline justify-between gap-2 border-t border-line pt-1.5 first:border-t-0 first:pt-0"
							>
								<span class="text-muted">{storeTypeLabels[price.store.type]}</span>
								<span class="tabular-nums">
									{formatBaseUnitPrice(price.unitPriceBase, row.product.baseUnit)} · {price.store
										.name}
								</span>
							</div>
						{/each}
					</div>
				</li>
			{:else}
				<li class="card p-6 text-center text-sm text-muted">No hay precios con esos filtros</li>
			{/each}
		</ul>
		{#if pages > 1}
			<div class="flex items-center justify-between gap-3">
				<button
					disabled={cheapest.page <= 1}
					onclick={() => setParam('page', cheapest.page > 2 ? String(cheapest.page - 1) : null)}
					class="btn btn-outline btn-sm"
				>
					<Icon name="left" class="size-4" />
					Anterior
				</button>
				<span class="text-xs text-muted">Página {cheapest.page} de {pages}</span>
				<button
					disabled={cheapest.page >= pages}
					onclick={() => setParam('page', String(cheapest.page + 1))}
					class="btn btn-outline btn-sm"
				>
					Siguiente
					<Icon name="right" class="size-4" />
				</button>
			</div>
		{/if}
	</section>

	<section class="space-y-3">
		<div class="flex items-end justify-between gap-3">
			<div>
				<h2 class="text-lg font-semibold tracking-tight">Gasto</h2>
				<p class="text-sm text-muted">Total: {formatCOP(data.spendingReport.total)}</p>
			</div>
			<label class="flex items-center gap-2 text-xs text-muted">
				Agrupar por
				<select
					bind:value={groupBy}
					onchange={() => void setParam('groupBy', groupBy === 'month' ? null : groupBy)}
					class="input w-auto px-2 py-1.5 text-xs"
				>
					<option value="month">Mes</option>
					<option value="storeType">Tipo de tienda</option>
				</select>
			</label>
		</div>
		<ul class="card divide-y divide-line">
			{#each data.spendingReport.data as row (row.key)}
				{@const pct = maxSpending > 0 ? Math.round((row.total / maxSpending) * 100) : 0}
				<li class="space-y-2 p-4">
					<div class="flex items-baseline justify-between gap-2">
						<span class="font-medium">{spendingLabel(row.key)}</span>
						<span class="font-semibold tabular-nums">{formatCOP(row.total)}</span>
					</div>
					<div class="h-1.5 overflow-hidden rounded-full bg-elevated">
						<div class="h-full rounded-full bg-ink" style="width:{pct}%"></div>
					</div>
					<p class="text-xs text-muted">
						{row.receipts}
						{row.receipts === 1 ? 'factura' : 'facturas'}
					</p>
				</li>
			{:else}
				<li class="p-6 text-center text-sm text-muted">No hay gasto confirmado con esos filtros</li>
			{/each}
		</ul>
	</section>
</div>
