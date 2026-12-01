<script lang="ts">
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

<li class="p-3">
	<div class="flex items-start gap-3">
		<button
			type="button"
			onclick={() => save(!item.confirmed)}
			disabled={saving}
			aria-label={item.confirmed ? 'Desmarcar producto' : 'Marcar producto'}
			class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 {item.confirmed
				? 'border-black bg-black text-white'
				: 'border-gray-300 text-transparent'} disabled:opacity-50"
		>
			✓
		</button>
		<button type="button" onclick={toggle} class="min-w-0 flex-1 text-left">
			<span class="block">{item.rawDescription}</span>
			<span class="block text-sm text-gray-500">
				{item.quantity}
				{item.unit} × {formatCOP(item.unitPrice)}{item.discount
					? ` (−${formatCOP(item.discount)})`
					: ''}
				{#if item.product}
					· {item.product.name}
				{:else if item.newProduct}
					· <span class="text-blue-600">{item.newProduct.name} (nuevo)</span>
				{:else}
					· <span class="text-red-600">sin producto</span>
				{/if}
			</span>
		</button>
		<span class="shrink-0">{formatCOP(item.lineTotal)}</span>
	</div>

	{#if error}<p class="mt-2 text-sm text-red-600">{error}</p>{/if}

	{#if open}
		<div class="mt-3 space-y-2 border-t pt-3">
			<ItemFields bind:description bind:quantity bind:unit bind:unitPrice bind:discount />
			<ProductPicker bind:value={sel} suggested={item.newProduct} />
			<div class="flex gap-2">
				<button
					type="button"
					onclick={() => save()}
					disabled={saving}
					class="flex-1 rounded-lg border p-2 disabled:opacity-50"
				>
					{saving ? 'Guardando…' : 'Guardar'}
				</button>
				{#if !item.confirmed}
					<button
						type="button"
						onclick={() => save(true)}
						disabled={saving}
						class="flex-1 rounded-lg bg-black p-2 text-white disabled:opacity-50"
					>
						Guardar y marcar
					</button>
				{/if}
			</div>
		</div>
	{/if}
</li>
