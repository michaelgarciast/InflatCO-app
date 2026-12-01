<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { SvelteURL, SvelteURLSearchParams } from 'svelte/reactivity';
	import { formatCOP, formatDate } from '#lib/format.ts';
	import { statusLabels, storeTypeLabels } from '#lib/messages.ts';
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

<div class="space-y-4">
	<div>
		<a href={resolve('/')} class="text-sm underline">← Volver</a>
		<h1 class="text-2xl font-semibold">Facturas</h1>
	</div>

	<form
		onsubmit={(e) => {
			e.preventDefault();
			void go(1);
		}}
		class="space-y-2"
	>
		<input
			type="search"
			bind:value={q}
			placeholder="Buscar tienda o producto…"
			class="w-full rounded-lg border p-3"
		/>
		<div class="grid grid-cols-2 gap-2">
			<select bind:value={storeType} class="w-full rounded-lg border p-3">
				<option value="">Todas las tiendas</option>
				{#each Object.keys(storeTypeLabels) as t (t)}
					<option value={t}>{storeTypeLabels[t as StoreType]}</option>
				{/each}
			</select>
			<input
				type="text"
				bind:value={category}
				placeholder="Categoría"
				class="w-full rounded-lg border p-3"
			/>
			<input
				type="date"
				bind:value={from}
				aria-label="Desde"
				class="w-full rounded-lg border p-3"
			/>
			<input type="date" bind:value={to} aria-label="Hasta" class="w-full rounded-lg border p-3" />
		</div>
		<button class="w-full rounded-lg bg-black p-3 text-white">Filtrar</button>
	</form>

	<ul class="divide-y rounded-lg border">
		{#each list.data as receipt (receipt.id)}
			<li>
				<a
					href={resolve('/facturas/[id]', { id: receipt.id })}
					class="flex items-baseline justify-between gap-2 p-3"
				>
					<span class="min-w-0">
						<span class="block truncate">{receipt.store.name}</span>
						<span class="text-sm text-gray-500">
							{formatDate(receipt.purchasedAt)} · {statusLabels[receipt.status]}
						</span>
					</span>
					<span class="shrink-0">{formatCOP(receipt.total)}</span>
				</a>
			</li>
		{:else}
			<li class="p-3 text-gray-500">No hay facturas con esos filtros</li>
		{/each}
	</ul>

	{#if pages > 1}
		<div class="flex items-center justify-between">
			<button
				disabled={list.page <= 1}
				onclick={() => go(list.page - 1)}
				class="rounded-lg border px-4 py-2 disabled:opacity-50"
			>
				← Anterior
			</button>
			<span class="text-sm text-gray-500">Página {list.page} de {pages}</span>
			<button
				disabled={list.page >= pages}
				onclick={() => go(list.page + 1)}
				class="rounded-lg border px-4 py-2 disabled:opacity-50"
			>
				Siguiente →
			</button>
		</div>
	{/if}
</div>
