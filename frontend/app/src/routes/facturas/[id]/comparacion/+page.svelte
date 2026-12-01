<script lang="ts">
	import { resolve } from '$app/paths';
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
</script>

<div class="space-y-6">
	<div>
		<a href={resolve('/facturas/[id]', { id: comparison.receiptId })} class="text-sm underline">
			← Volver a la factura
		</a>
		<h1 class="text-2xl font-semibold">Comparación de precios</h1>
		<p class="text-sm text-gray-500">Compra del {formatDate(comparison.purchasedAt)}</p>
	</div>

	<div class="grid grid-cols-4 gap-2 text-center">
		{#each trends as trend (trend.key)}
			<div class="rounded-lg border p-2">
				<p class="text-xl font-semibold">{comparison.summary[trend.key]}</p>
				<p class="text-xs text-gray-500">{trend.label}</p>
			</div>
		{/each}
	</div>

	<ul class="divide-y rounded-lg border">
		{#each comparison.items as item (item.product.id)}
			<li class="space-y-3 p-3">
				<div class="flex items-start justify-between gap-2">
					<div class="min-w-0">
						<p class="font-medium">{item.product.name}</p>
						<p class="text-sm text-gray-500">
							{item.product.category} · empaque {formatSize(item.product)}
						</p>
					</div>
					<TrendBadge trend={item.trend} changePct={item.changePct} />
				</div>

				<div class="grid grid-cols-2 gap-2 text-sm">
					<div class="rounded-lg bg-gray-50 p-2">
						<p class="text-xs text-gray-500">Ahora</p>
						<p class="font-semibold">
							{formatBaseUnitPrice(item.unitPriceBase, item.product.baseUnit)}
						</p>
						<p class="text-xs text-gray-500">
							{formatPackagePrice(item.unitPriceBase, item.product.baseSize)} por empaque
						</p>
					</div>
					<div class="rounded-lg border p-2">
						<p class="text-xs text-gray-500">Antes</p>
						{#if item.previous}
							<p class="font-semibold">
								{formatBaseUnitPrice(item.previous.unitPriceBase, item.product.baseUnit)}
							</p>
							<p class="text-xs text-gray-500">
								{formatPackagePrice(item.previous.unitPriceBase, item.product.baseSize)} por empaque
							</p>
							<p class="mt-1 text-xs text-gray-500">
								{item.previous.store.name} ({storeTypeLabels[item.previous.store.type]}) ·
								{formatDate(item.previous.purchasedAt)}
							</p>
						{:else}
							<p class="pt-2 text-gray-500">Primera compra registrada</p>
						{/if}
					</div>
				</div>
			</li>
		{:else}
			<li class="p-3 text-gray-500">Esta factura no tiene productos para comparar</li>
		{/each}
	</ul>
</div>
