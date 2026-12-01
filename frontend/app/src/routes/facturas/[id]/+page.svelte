<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { api } from '#lib/api.ts';
	import { compressImages } from '#lib/compress.ts';
	import ItemFields from '#lib/components/ItemFields.svelte';
	import ItemRow from '#lib/components/ItemRow.svelte';
	import PhotoPicker from '#lib/components/PhotoPicker.svelte';
	import ProductPicker from '#lib/components/ProductPicker.svelte';
	import ReadingScreen from '#lib/components/ReadingScreen.svelte';
	import { formatCOP, formatDate } from '#lib/format.ts';
	import {
		errorMessage,
		statusLabels,
		storeTypeLabels,
		unreadableMessages
	} from '#lib/messages.ts';
	import type { ProductSelection, SignedImage, Unit } from '#lib/types.ts';
	import type { PageProps } from './$types';

	// Solo recarga la factura: invalidateAll() también volvería a pedir /me.
	const reload = () => invalidate('app:receipt');
	// El backend valida "no futura" con la fecha de Bogotá, no la del celular.
	const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });

	let { data }: PageProps = $props();
	const detail = $derived(data.detail);
	const receipt = $derived(detail.receipt);

	let retake = $state<File[]>([]);
	let sending = $state(false);
	let busy = $state(false);
	let error = $state('');

	// Cabecera editable (solo draft)
	let editDate = $state('');
	let editTotal = $state('');
	let headerTouched = $state(false);
	$effect(() => {
		if (!headerTouched) {
			editDate = receipt.purchasedAt ?? '';
			editTotal = receipt.total === null ? '' : String(receipt.total);
		}
	});
	const headerDirty = $derived(
		editDate !== (receipt.purchasedAt ?? '') ||
			editTotal !== (receipt.total === null ? '' : String(receipt.total))
	);

	// Agregar producto (factura manual)
	let adding = $state(false);
	let newDescription = $state('');
	let newQuantity = $state('');
	let newUnit = $state<Unit>('und');
	let newPrice = $state('');
	let newDiscount = $state('');
	let newSel = $state<ProductSelection | null>(null);

	// Visor de fotos (URLs firmadas de 5 min: se piden al abrir, no se cachean)
	let photos = $state<SignedImage[] | null>(null);
	let loadingPhotos = $state(false);

	const hasHeader = $derived(receipt.purchasedAt !== null && receipt.total !== null);
	const canConfirm = $derived(
		hasHeader &&
			detail.items.length > 0 &&
			detail.items.every((i) => i.confirmed && (i.productId || i.newProduct))
	);

	function fail(e: unknown) {
		error = errorMessage(e);
	}

	async function post(path: string) {
		await api(`/receipts/${receipt.id}${path}`, { method: 'POST' });
		await reload();
	}

	async function retakePhotos() {
		if (!retake.length || sending) return;
		sending = true;
		error = '';
		try {
			const images = await compressImages(retake);
			const body = new FormData();
			for (const image of images) body.append('images', image);
			await api(`/receipts/${receipt.id}/images`, { method: 'PUT', body });
			retake = [];
			await reload();
		} catch (e) {
			fail(e);
		} finally {
			sending = false;
		}
	}

	async function manual() {
		if (busy) return;
		busy = true;
		error = '';
		try {
			await post('/manual');
		} catch (e) {
			fail(e);
		} finally {
			busy = false;
		}
	}

	async function remove() {
		if (busy || !confirm('¿Eliminar esta factura? También se borran las fotos.')) return;
		busy = true;
		error = '';
		try {
			await api(`/receipts/${receipt.id}`, { method: 'DELETE' });
			await goto(resolve('/'));
			return;
		} catch (e) {
			fail(e);
		} finally {
			busy = false;
		}
	}

	async function saveHeader() {
		if (busy) return;
		const dto: { purchasedAt?: string; total?: number } = {};
		if (editDate !== (receipt.purchasedAt ?? '')) dto.purchasedAt = editDate;
		const total = Math.round(Number(editTotal));
		if (editTotal && total !== receipt.total) dto.total = total;
		if (!Object.keys(dto).length) return;
		busy = true;
		error = '';
		try {
			await api(`/receipts/${receipt.id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(dto)
			});
			headerTouched = false;
			await reload();
		} catch (e) {
			fail(e);
		} finally {
			busy = false;
		}
	}

	async function confirmReceipt() {
		if (busy || !canConfirm) return;
		busy = true;
		error = '';
		try {
			await post('/confirm');
		} catch (e) {
			fail(e);
		} finally {
			busy = false;
		}
	}

	async function reopen() {
		if (busy || !confirm('Tendrás que confirmar cada producto de nuevo.')) return;
		busy = true;
		error = '';
		try {
			await post('/reopen');
		} catch (e) {
			fail(e);
		} finally {
			busy = false;
		}
	}

	async function addItem() {
		if (busy || !newSel) return;
		busy = true;
		error = '';
		try {
			await api(`/receipts/${receipt.id}/items`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					description: newDescription.trim(),
					quantity: Number(newQuantity),
					unit: newUnit,
					unitPrice: Math.round(Number(newPrice)),
					discount: Math.round(Number(newDiscount || '0')),
					...newSel
				})
			});
			adding = false;
			newDescription = '';
			newQuantity = '';
			newPrice = '';
			newDiscount = '';
			newSel = null;
			await reload();
		} catch (e) {
			fail(e);
		} finally {
			busy = false;
		}
	}

	async function showPhotos() {
		if (loadingPhotos) return;
		loadingPhotos = true;
		error = '';
		try {
			photos = await api<SignedImage[]>(`/receipts/${receipt.id}/images`);
		} catch (e) {
			fail(e);
		} finally {
			loadingPhotos = false;
		}
	}
</script>

{#if sending}
	<ReadingScreen />
{:else}
	<div class="space-y-6">
		<div>
			<a href={resolve('/')} class="text-sm underline">← Volver</a>
			<h1 class="text-2xl font-semibold">{detail.store.name}</h1>
			<p class="text-sm text-gray-500">
				{storeTypeLabels[detail.store.type]} · {formatDate(receipt.purchasedAt)} ·
				{formatCOP(receipt.total)} · {statusLabels[receipt.status]}
			</p>
		</div>

		{#if detail.warning}
			<p class="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
				{detail.warning}
			</p>
		{/if}
		{#if detail.message}
			<p class="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
				{detail.message}
			</p>
		{/if}

		{#if receipt.status === 'unreadable'}
			<p class="rounded-lg border border-red-300 bg-red-50 p-3">
				{unreadableMessages[receipt.unreadableReason ?? 'borrosa']}
			</p>

			<PhotoPicker bind:files={retake} />

			{#if error}<p class="text-red-600">{error}</p>{/if}

			<button
				disabled={!retake.length || busy}
				onclick={retakePhotos}
				class="w-full rounded-lg bg-black p-3 text-white disabled:opacity-50"
			>
				Tomar de nuevo
			</button>
			<button
				disabled={busy}
				onclick={manual}
				class="w-full rounded-lg border p-3 disabled:opacity-50"
			>
				Registrar a mano
			</button>
			<button
				disabled={busy || loadingPhotos}
				onclick={showPhotos}
				class="w-full rounded-lg border p-3 disabled:opacity-50"
			>
				{loadingPhotos ? 'Cargando…' : 'Ver la foto'}
			</button>
			<button
				disabled={busy}
				onclick={remove}
				class="w-full rounded-lg border border-red-300 p-3 text-red-600 disabled:opacity-50"
			>
				Eliminar
			</button>
		{:else if receipt.status === 'draft'}
			<div class="grid grid-cols-2 gap-2 rounded-lg border p-3">
				<label class="block text-sm">
					Fecha
					<input
						type="date"
						bind:value={editDate}
						max={today}
						oninput={() => (headerTouched = true)}
						class="mt-1 w-full rounded-lg border p-2"
					/>
				</label>
				<label class="block text-sm">
					Total
					<input
						type="number"
						bind:value={editTotal}
						min="1"
						step="1"
						inputmode="numeric"
						oninput={() => (headerTouched = true)}
						class="mt-1 w-full rounded-lg border p-2"
					/>
				</label>
				{#if headerDirty}
					<button
						onclick={saveHeader}
						disabled={busy}
						class="col-span-2 rounded-lg border p-2 disabled:opacity-50"
					>
						Guardar fecha y total
					</button>
				{/if}
			</div>

			<ul class="divide-y rounded-lg border">
				{#each detail.items as item (item.id)}
					<ItemRow receiptId={receipt.id} {item} onsaved={reload} />
				{:else}
					<li class="p-3 text-gray-500">Sin productos todavía</li>
				{/each}
			</ul>

			{#if receipt.entryMode === 'manual'}
				{#if adding}
					<div class="space-y-2 rounded-lg border p-3">
						<p class="text-sm font-medium">Agregar producto</p>
						<ItemFields
							bind:description={newDescription}
							bind:quantity={newQuantity}
							bind:unit={newUnit}
							bind:unitPrice={newPrice}
							bind:discount={newDiscount}
						/>
						<ProductPicker bind:value={newSel} />
						<div class="flex gap-2">
							<button onclick={() => (adding = false)} class="flex-1 rounded-lg border p-2">
								Cancelar
							</button>
							<button
								onclick={addItem}
								disabled={busy || !newSel || !newDescription.trim() || !newQuantity || !newPrice}
								class="flex-1 rounded-lg bg-black p-2 text-white disabled:opacity-50"
							>
								Agregar
							</button>
						</div>
					</div>
				{:else}
					<button
						onclick={() => (adding = true)}
						class="w-full rounded-lg border border-dashed p-3"
					>
						Agregar producto
					</button>
				{/if}
			{/if}

			{#if error}<p class="text-red-600">{error}</p>{/if}

			<button
				disabled={!canConfirm || busy}
				onclick={confirmReceipt}
				class="w-full rounded-lg bg-black p-3 text-white disabled:opacity-50"
			>
				Confirmar factura
			</button>
			{#if !hasHeader}
				<p class="text-center text-sm text-gray-500">Guarda la fecha y el total de la factura.</p>
			{:else if !canConfirm && detail.items.length}
				<p class="text-center text-sm text-gray-500">
					Marca todos los productos y asígnales uno del catálogo o uno nuevo.
				</p>
			{/if}

			<div class="flex gap-2">
				<button
					disabled={busy || loadingPhotos}
					onclick={showPhotos}
					class="flex-1 rounded-lg border p-3 disabled:opacity-50"
				>
					{loadingPhotos ? 'Cargando…' : 'Ver fotos'}
				</button>
				<button
					disabled={busy}
					onclick={remove}
					class="flex-1 rounded-lg border border-red-300 p-3 text-red-600 disabled:opacity-50"
				>
					Eliminar
				</button>
			</div>
		{:else}
			<ul class="divide-y rounded-lg border">
				{#each detail.items as item (item.id)}
					<li class="flex items-baseline justify-between gap-2 p-3">
						<span class="min-w-0">
							<span class="block">{item.rawDescription}</span>
							<span class="text-sm text-gray-500">
								{item.quantity}
								{item.unit} · {item.product?.name ?? item.newProduct?.name ?? ''}
							</span>
						</span>
						<span class="shrink-0">{formatCOP(item.lineTotal)}</span>
					</li>
				{/each}
			</ul>

			{#if error}<p class="text-red-600">{error}</p>{/if}

			<a
				href={resolve('/facturas/[id]/comparacion', { id: receipt.id })}
				class="block w-full rounded-lg bg-black p-3 text-center text-white"
			>
				Ver comparación de precios
			</a>

			<div class="flex gap-2">
				<button
					disabled={busy}
					onclick={reopen}
					class="flex-1 rounded-lg border p-3 disabled:opacity-50"
				>
					Corregir
				</button>
				<button
					disabled={busy || loadingPhotos}
					onclick={showPhotos}
					class="flex-1 rounded-lg border p-3 disabled:opacity-50"
				>
					{loadingPhotos ? 'Cargando…' : 'Ver fotos'}
				</button>
			</div>
		{/if}
	</div>
{/if}

{#if photos}
	<div class="fixed inset-0 z-10 overflow-y-auto bg-black/85 p-4">
		<div class="mx-auto max-w-md space-y-4">
			<button onclick={() => (photos = null)} class="w-full rounded-lg bg-white p-3">
				Cerrar
			</button>
			{#each photos as photo (photo.id)}
				<img src={photo.url} alt="Foto {photo.position} de la factura" class="w-full rounded-lg" />
			{/each}
			<button onclick={() => (photos = null)} class="w-full rounded-lg bg-white p-3">
				Cerrar
			</button>
		</div>
	</div>
{/if}
