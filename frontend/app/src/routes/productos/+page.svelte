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

<div class="space-y-4">
	<div>
		<a href={resolve('/')} class="text-sm underline">← Volver</a>
		<h1 class="text-2xl font-semibold">Productos</h1>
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
			class="min-w-0 flex-1 rounded-lg border p-3"
		/>
		<button class="shrink-0 rounded-lg bg-black px-4 text-white">Buscar</button>
	</form>

	<ul class="divide-y rounded-lg border">
		{#each data.products as product (product.id)}
			<li>
				<a
					href={resolve('/productos/[id]', { id: product.id })}
					class="flex items-baseline justify-between gap-2 p-3"
				>
					<span class="min-w-0">
						<span class="block truncate font-medium">{product.name}</span>
						<span class="text-sm text-gray-500">{product.category}</span>
					</span>
					<span class="shrink-0 text-sm text-gray-500">{formatSize(product)}</span>
				</a>
			</li>
		{:else}
			<li class="p-3 text-gray-500">
				{searched ? 'No hay productos con ese nombre' : 'Todavía no hay productos en el catálogo'}
			</li>
		{/each}
	</ul>
</div>
