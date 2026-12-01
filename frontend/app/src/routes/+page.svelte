<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { api } from '#lib/api.ts';
	import { formatCOP, formatDate } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Nombre corto a partir del correo (mike.garcia@… → "Mike")
	const name = $derived.by(() => {
		const local = (data.user?.email ?? '').split('@')[0].split(/[._-]/)[0].trim();
		return local ? local[0].toUpperCase() + local.slice(1) : '';
	});

	async function signOut() {
		await api('/auth/sign-out', { method: 'POST' });
		await invalidateAll();
		await goto(resolve('/login'));
	}
</script>

<div class="space-y-6">
	<header class="flex items-start justify-between gap-3">
		<div class="min-w-0">
			<p class="text-xs font-semibold tracking-widest text-muted uppercase">InflatCO</p>
			<h1 class="mt-1 truncate text-2xl font-semibold tracking-tight">
				{name ? `Hola, ${name}` : 'Hola'}
			</h1>
		</div>
		<button onclick={signOut} class="btn btn-ghost btn-sm shrink-0">
			<Icon name="logout" class="size-4" />
			Salir
		</button>
	</header>

	<a href={resolve('/facturas/nueva')} class="btn btn-primary w-full py-3.5 text-base">
		<Icon name="camera" class="size-5" />
		Subir factura
	</a>

	<div class="grid grid-cols-2 gap-3">
		<a
			href={resolve('/productos')}
			class="card flex items-center gap-3 p-4 transition-colors hover:bg-elevated"
		>
			<Icon name="tag" class="size-5 text-muted" />
			<span class="text-sm font-medium">Productos</span>
		</a>
		<a
			href={resolve('/reportes')}
			class="card flex items-center gap-3 p-4 transition-colors hover:bg-elevated"
		>
			<Icon name="chart" class="size-5 text-muted" />
			<span class="text-sm font-medium">Reportes</span>
		</a>
	</div>

	<section class="space-y-3">
		<div class="flex items-center justify-between">
			<h2 class="font-semibold tracking-tight">Últimas facturas</h2>
			<a
				href={resolve('/facturas')}
				class="text-sm text-muted underline underline-offset-2 hover:text-ink"
			>
				Ver todas
			</a>
		</div>

		<ul class="card divide-y divide-line">
			{#each data.list.data as receipt (receipt.id)}
				<li>
					<a
						href={resolve('/facturas/[id]', { id: receipt.id })}
						class="flex items-center justify-between gap-3 p-4 transition-colors hover:bg-elevated"
					>
						<span class="min-w-0">
							<span class="block truncate font-medium">{receipt.store.name}</span>
							<span class="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
								{formatDate(receipt.purchasedAt)}
								<StatusBadge status={receipt.status} />
							</span>
						</span>
						<span class="shrink-0 font-semibold tabular-nums">{formatCOP(receipt.total)}</span>
					</a>
				</li>
			{:else}
				<li class="p-6 text-center text-sm text-muted">
					<p>Todavía no hay facturas</p>
					<p class="mt-1 text-xs">Sube tu primera factura para empezar a rastrear precios.</p>
				</li>
			{/each}
		</ul>
	</section>
</div>
