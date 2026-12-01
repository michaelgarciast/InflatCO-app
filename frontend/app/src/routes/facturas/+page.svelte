<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { SvelteURL, SvelteURLSearchParams } from 'svelte/reactivity';
	import Icon from '#lib/components/Icon.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatCOP, formatDate } from '#lib/format.ts';
	import { storeTypeLabels } from '#lib/messages.ts';
	import type { StoreType } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const list = $derived(data.list);
	const pages = $derived(Math.max(1, Math.ceil(list.total / list.limit)));

	// $derived editable: se puede escribir en el campo y vuelve al valor de la URL al
	// navegar ("Quitar filtros", atrás del navegador), aunque el componente no se remonte.
	const param = (key: string) => page.url.searchParams.get(key) ?? '';
	let q = $derived(param('q'));
	let storeType = $derived(param('storeType'));
	let from = $derived(param('from'));
	let to = $derived(param('to'));
	let category = $derived(param('category'));

	const filterCount = $derived([storeType, from, to, category.trim()].filter(Boolean).length);

	function params(p: number) {
		const params = new SvelteURLSearchParams();
		if (q.trim()) params.set('q', q.trim());
		if (storeType) params.set('storeType', storeType);
		if (from) params.set('from', from);
		if (to) params.set('to', to);
		if (category.trim()) params.set('category', category.trim());
		if (p > 1) params.set('page', String(p));
		return params;
	}

	function go(p: number) {
		const url = new SvelteURL(resolve('/facturas'), page.url.origin);
		url.search = params(p).toString();
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- la ruta ya pasa por resolve(); resolve() no admite query strings
		return goto(url);
	}
</script>

<svelte:head>
	<title>Facturas · InflatCO</title>
</svelte:head>

<div class="space-y-5">
	<div class="flex items-center justify-between gap-3">
		<h1 class="text-2xl font-semibold tracking-tight">Facturas</h1>
		<a href={resolve('/facturas/nueva')} class="btn btn-primary btn-sm">
			<Icon name="plus" class="size-4" />
			Nueva
		</a>
	</div>

	<form
		onsubmit={(e) => {
			e.preventDefault();
			void go(1);
		}}
		class="space-y-3"
	>
		<input type="search" bind:value={q} placeholder="Buscar tienda o producto…" class="input" />

		<details class="card group">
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
			<div class="grid grid-cols-2 gap-3 border-t border-line p-4">
				<select bind:value={storeType} aria-label="Tipo de tienda" class="input">
					<option value="">Todas las tiendas</option>
					{#each Object.keys(storeTypeLabels) as t (t)}
						<option value={t}>{storeTypeLabels[t as StoreType]}</option>
					{/each}
				</select>
				<input
					type="text"
					bind:value={category}
					placeholder="Categoría"
					aria-label="Categoría"
					class="input"
				/>
				<input type="date" bind:value={from} aria-label="Desde" class="input" />
				<input type="date" bind:value={to} aria-label="Hasta" class="input" />
			</div>
		</details>

		<div class="flex gap-2">
			<button class="btn btn-primary flex-1">Aplicar</button>
			{#if filterCount}
				<a href={resolve('/facturas')} class="btn btn-outline">Quitar</a>
			{/if}
		</div>
	</form>

	<ul class="card divide-y divide-line">
		{#each list.data as receipt (receipt.id)}
			<li>
				<a
					href={resolve('/facturas/[id]', { id: receipt.id })}
					class="flex items-center justify-between gap-3 p-4 transition-colors hover:bg-elevated"
				>
					<span class="min-w-0">
						<span class="block truncate font-medium">{receipt.store.name}</span>
						<span class="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
							{formatDate(receipt.purchasedAt)} · {storeTypeLabels[receipt.store.type]}
							<StatusBadge status={receipt.status} />
						</span>
					</span>
					<span class="shrink-0 font-semibold tabular-nums">{formatCOP(receipt.total)}</span>
				</a>
			</li>
		{:else}
			<li class="p-6 text-center text-sm text-muted">No hay facturas con esos filtros</li>
		{/each}
	</ul>

	{#if pages > 1}
		<div class="flex items-center justify-between gap-3">
			<button
				disabled={list.page <= 1}
				onclick={() => go(list.page - 1)}
				class="btn btn-outline btn-sm"
			>
				<Icon name="left" class="size-4" />
				Anterior
			</button>
			<span class="text-xs text-muted">Página {list.page} de {pages}</span>
			<button
				disabled={list.page >= pages}
				onclick={() => go(list.page + 1)}
				class="btn btn-outline btn-sm"
			>
				Siguiente
				<Icon name="right" class="size-4" />
			</button>
		</div>
	{/if}
</div>
