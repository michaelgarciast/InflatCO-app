<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import TrendBadge from '#lib/components/TrendBadge.svelte';
	import { formatBaseUnitPrice, formatDate, formatPackagePrice, formatSize } from '#lib/format.ts';
	import { storeTypeLabels } from '#lib/messages.ts';
	import type { Trend } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const comparison = $derived(data.comparison);
	const trends: { key: Trend; label: string }[] = [
		{ key: 'subio', label: 'Subieron' },
		{ key: 'bajo', label: 'Bajaron' },
		{ key: 'igual', label: 'Igual' },
		{ key: 'nuevo', label: 'Nuevos' }
	];

	const tileColors: Record<Trend, string> = {
		subio: 'border-danger/20 bg-danger-soft text-danger',
		bajo: 'border-success/20 bg-success-soft text-success',
		igual: 'border-line bg-card text-ink',
		nuevo: 'border-info/20 bg-info-soft text-info'
	};
</script>

<svelte:head>
	<title>Comparación · InflatCO</title>
</svelte:head>

<div class="space-y-5">
	<header class="flex items-center gap-3">
		<a
			href={resolve('/facturas/[id]', { id: comparison.receiptId })}
			class="btn btn-ghost btn-sm -ml-2 shrink-0"
			aria-label="Volver a la factura"
		>
			<Icon name="left" class="size-5" />
		</a>
		<div class="min-w-0 flex-1">
			<h1 class="truncate text-xl font-semibold tracking-tight">Comparación</h1>
			<p class="truncate text-xs text-muted">Compra del {formatDate(comparison.purchasedAt)}</p>
		</div>
	</header>

	<div class="grid grid-cols-4 gap-2">
		{#each trends as trend (trend.key)}
			{@const count = comparison.summary[trend.key]}
			<div class="rounded-2xl border p-3 text-center {tileColors[trend.key]}">
				<p class="text-xl font-semibold tabular-nums">{count}</p>
				<p class="text-[11px] opacity-70">{trend.label}</p>
			</div>
		{/each}
	</div>

	<ul class="card divide-y divide-line">
		{#each comparison.items as item (item.product.id)}
			<li class="space-y-3 p-4">
				<div class="flex items-start justify-between gap-3">
					<div class="min-w-0">
						<p class="font-medium">{item.product.name}</p>
						<p class="mt-0.5 text-xs text-muted">
							{item.product.category} · empaque {formatSize(item.product)}
						</p>
					</div>
					<TrendBadge trend={item.trend} changePct={item.changePct} />
				</div>

				<div class="grid grid-cols-2 gap-2 text-sm">
					<div class="rounded-xl bg-elevated p-3">
						<p class="text-xs text-muted">Ahora</p>
						<p class="mt-0.5 font-semibold tabular-nums">
							{formatBaseUnitPrice(item.unitPriceBase, item.product.baseUnit)}
						</p>
						<p class="mt-0.5 text-xs text-muted">
							{formatPackagePrice(item.unitPriceBase, item.product.baseSize)} por empaque
						</p>
					</div>
					<div class="rounded-xl border border-line p-3">
						<p class="text-xs text-muted">Antes</p>
						{#if item.previous}
							<p class="mt-0.5 font-semibold tabular-nums">
								{formatBaseUnitPrice(item.previous.unitPriceBase, item.product.baseUnit)}
							</p>
							<p class="mt-0.5 text-xs text-muted">
								{formatPackagePrice(item.previous.unitPriceBase, item.product.baseSize)} por empaque
							</p>
							<p class="mt-1 text-xs text-muted">
								{item.previous.store.name} ({storeTypeLabels[item.previous.store.type]}) ·
								{formatDate(item.previous.purchasedAt)}
							</p>
						{:else}
							<p class="pt-1 text-muted">Primera compra registrada</p>
						{/if}
					</div>
				</div>
			</li>
		{:else}
			<li class="p-6 text-center text-sm text-muted">
				Esta factura no tiene productos para comparar
			</li>
		{/each}
	</ul>
</div>
