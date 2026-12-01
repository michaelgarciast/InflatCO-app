<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { SvelteURL } from 'svelte/reactivity';
	import { formatSize } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// El texto buscado (URL) y el que se está escribiendo (campo, $derived editable)
	const searched = $derived(page.url.searchParams.get('q') ?? '');
	let q = $derived(searched);

	function search() {
		const url = new SvelteURL(resolve('/productos'), page.url.origin);
		if (q.trim()) url.searchParams.set('q', q.trim());
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- la ruta ya pasa por resolve(); resolve() no admite query strings
		return goto(url);
	}
</script>

<svelte:head>
	<title>Productos · InflatCO</title>
</svelte:head>

<div class="space-y-5">
	<div class="space-y-1">
		<h1 class="text-2xl font-semibold tracking-tight">Productos</h1>
		<p class="text-sm text-muted">Tu catálogo y el tamaño de cada empaque</p>
	</div>

	<form
		onsubmit={(e) => {
			e.preventDefault();
			void search();
		}}
		class="flex gap-2"
	>
		<input
			type="search"
			bind:value={q}
			placeholder="Buscar producto…"
			class="input min-w-0 flex-1"
		/>
		<button class="btn btn-primary shrink-0">Buscar</button>
	</form>

	<ul class="card divide-y divide-line">
		{#each data.products as product (product.id)}
			<li>
				<a
					href={resolve('/productos/[id]', { id: product.id })}
					class="flex items-center justify-between gap-3 p-4 transition-colors hover:bg-elevated"
				>
					<span class="min-w-0">
						<span class="block truncate font-medium">{product.name}</span>
						<span class="mt-0.5 block text-xs text-muted">{product.category}</span>
					</span>
					<span class="chip shrink-0 bg-elevated text-muted">{formatSize(product)}</span>
				</a>
			</li>
		{:else}
			<li class="p-6 text-center text-sm text-muted">
				{searched ? 'No hay productos con ese nombre' : 'Todavía no hay productos en el catálogo'}
			</li>
		{/each}
	</ul>
</div>
