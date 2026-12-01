<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { api } from '#lib/api.ts';
	import { formatCOP, formatDate } from '#lib/format.ts';
	import { statusLabels } from '#lib/messages.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	async function signOut() {
		await api('/auth/sign-out', { method: 'POST' });
		await invalidateAll();
		await goto(resolve('/login'));
	}
</script>

<div class="space-y-6">
	<div class="flex items-center justify-between">
		<h1 class="text-xl font-semibold">Hola, {data.user?.email}</h1>
		<button class="rounded-lg border px-4 py-2" onclick={signOut}>Salir</button>
	</div>

	<a
		href={resolve('/facturas/nueva')}
		class="block w-full rounded-lg bg-black p-3 text-center text-white"
	>
		Subir factura
	</a>

	<div class="grid grid-cols-2 gap-2">
		<a href={resolve('/productos')} class="rounded-lg border p-3 text-center"> Productos </a>
		<a href={resolve('/reportes')} class="rounded-lg border p-3 text-center"> Reportes </a>
	</div>

	<div class="flex items-center justify-between">
		<h2 class="font-medium">Últimas facturas</h2>
		<a href={resolve('/facturas')} class="text-sm underline">Ver todas</a>
	</div>

	<ul class="divide-y rounded-lg border">
		{#each data.list.data as receipt (receipt.id)}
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
			<li class="p-3 text-gray-500">Todavía no hay facturas</li>
		{/each}
	</ul>
</div>
