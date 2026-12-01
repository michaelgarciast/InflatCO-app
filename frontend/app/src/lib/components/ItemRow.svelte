<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { api } from '#lib/api.ts';
	import ItemFields from '#lib/components/ItemFields.svelte';
	import ProductPicker from '#lib/components/ProductPicker.svelte';
	import { formatCOP } from '#lib/format.ts';
	import { errorMessage } from '#lib/messages.ts';
	import type { ProductSelection, ReceiptItem, Unit } from '#lib/types.ts';

	let {
		receiptId,
		item,
		onsaved
	}: { receiptId: string; item: ReceiptItem; onsaved: () => Promise<void> | void } = $props();

	let open = $state(false);
	let saving = $state(false);
	let error = $state('');

	let description = $state('');
	let quantity = $state('');
	let unit = $state<Unit>('und');
	let unitPrice = $state('');
	let discount = $state('');
	let sel = $state<ProductSelection | null>(null);

	// Resincroniza con el servidor solo con el editor cerrado: cada guardado recarga
	// todos los ítems y, si no, borraría lo que se está escribiendo en otra fila.
	// Cerrar el editor descarta los cambios no guardados.
	$effect(() => {
		if (open) return;
		description = item.rawDescription;
		quantity = item.quantity;
		unit = item.unit;
		unitPrice = String(item.unitPrice);
		discount = String(item.discount);
		sel = null;
	});

	function toggle() {
		if (!open) error = '';
		open = !open;
	}

	function buildPatch(): Record<string, unknown> {
		const dto: Record<string, unknown> = {};
		const d = description.trim();
		if (d && d !== item.rawDescription) dto.description = d;
		const qty = Number(quantity);
		if (Number.isFinite(qty) && qty !== Number(item.quantity)) dto.quantity = qty;
		if (unit !== item.unit) dto.unit = unit;
		const up = Math.round(Number(unitPrice));
		if (Number.isFinite(up) && up !== item.unitPrice) dto.unitPrice = up;
		const ds = Math.round(Number(discount || '0'));
		if (Number.isFinite(ds) && ds !== item.discount) dto.discount = ds;
		if (sel) Object.assign(dto, sel);
		return dto;
	}

	async function save(confirmed?: boolean) {
		if (saving) return;
		const dto = buildPatch();
		if (confirmed !== undefined) dto.confirmed = confirmed;
		if (!Object.keys(dto).length) {
			open = false;
			return;
		}
		saving = true;
		error = '';
		try {
			await api(`/receipts/${receiptId}/items/${item.id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(dto)
			});
			await onsaved();
			open = false;
		} catch (e) {
			error = errorMessage(e);
		} finally {
			saving = false;
		}
	}
</script>

<li class="p-4">
	<div class="flex items-start gap-3">
		<button
			type="button"
			onclick={() => save(!item.confirmed)}
			disabled={saving}
			aria-label={item.confirmed ? 'Desmarcar producto' : 'Marcar producto'}
			class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors {item.confirmed
				? 'border-brand bg-brand text-brand-ink'
				: 'border-line text-transparent hover:border-ink'} disabled:opacity-50"
		>
			<Icon name="check" class="size-3.5" />
		</button>
		<button type="button" onclick={toggle} class="min-w-0 flex-1 text-left">
			<span class="block text-sm leading-5 font-medium">{item.rawDescription}</span>
			<span class="mt-0.5 block text-xs text-muted">
				{item.quantity}
				{item.unit} × {formatCOP(item.unitPrice)}{item.discount
					? ` (−${formatCOP(item.discount)})`
					: ''}
				{#if item.product}
					· {item.product.name}
				{:else if item.newProduct}
					· <span class="text-info">{item.newProduct.name} (nuevo)</span>
				{/if}
			</span>
			{#if !item.product && !item.newProduct}
				<span class="chip mt-1.5 bg-danger-soft text-danger">sin producto</span>
			{/if}
		</button>
		<span class="shrink-0 text-sm font-semibold tabular-nums">{formatCOP(item.lineTotal)}</span>
	</div>

	{#if error}<p class="mt-2 text-sm text-danger">{error}</p>{/if}

	{#if open}
		<div class="mt-3 space-y-2 border-t border-line pt-3">
			<ItemFields bind:description bind:quantity bind:unit bind:unitPrice bind:discount />
			<ProductPicker bind:value={sel} suggested={item.newProduct} />
			<div class="flex gap-2">
				<button
					type="button"
					onclick={() => save()}
					disabled={saving}
					class="btn btn-outline btn-sm flex-1"
				>
					{saving ? 'Guardando…' : 'Guardar'}
				</button>
				{#if !item.confirmed}
					<button
						type="button"
						onclick={() => save(true)}
						disabled={saving}
						class="btn btn-primary btn-sm flex-1"
					>
						Guardar y marcar
					</button>
				{/if}
			</div>
		</div>
	{/if}
</li>
