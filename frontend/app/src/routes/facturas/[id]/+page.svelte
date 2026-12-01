<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import ItemFields from '#lib/components/ItemFields.svelte';
	import ItemRow from '#lib/components/ItemRow.svelte';
	import PhotoPicker from '#lib/components/PhotoPicker.svelte';
	import ProductPicker from '#lib/components/ProductPicker.svelte';
	import ReadingScreen from '#lib/components/ReadingScreen.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { api } from '#lib/api.ts';
	import { compressImages } from '#lib/compress.ts';
	import { formatCOP, formatDate } from '#lib/format.ts';
	import { errorMessage, storeTypeLabels, unreadableMessages } from '#lib/messages.ts';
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

<svelte:head>
	<title>{detail.store.name} · InflatCO</title>
</svelte:head>

{#if sending}
	<ReadingScreen />
{:else}
	<div class="space-y-5">
		<header class="flex items-center gap-3">
			<a href={resolve('/')} class="btn btn-ghost btn-sm -ml-2 shrink-0" aria-label="Volver">
				<Icon name="left" class="size-5" />
			</a>
			<div class="min-w-0 flex-1">
				<h1 class="truncate text-xl font-semibold tracking-tight">{detail.store.name}</h1>
				<p class="truncate text-xs text-muted">
					{storeTypeLabels[detail.store.type]} · {formatDate(receipt.purchasedAt)}
				</p>
			</div>
			<StatusBadge status={receipt.status} />
		</header>

		{#if detail.warning}
			<p class="alert alert-warning">{detail.warning}</p>
		{/if}
		{#if detail.message}
			<p class="alert alert-warning">{detail.message}</p>
		{/if}

		{#if receipt.status === 'unreadable'}
			<p class="alert alert-danger">{unreadableMessages[receipt.unreadableReason ?? 'borrosa']}</p>

			<div class="space-y-3">
				<PhotoPicker bind:files={retake} />

				{#if error}<p class="alert alert-danger">{error}</p>{/if}

				<button
					disabled={!retake.length || busy}
					onclick={retakePhotos}
					class="btn btn-primary w-full"
				>
					Tomar de nuevo
				</button>
				<button disabled={busy} onclick={manual} class="btn btn-outline w-full">
					Registrar a mano
				</button>
				<button
					disabled={busy || loadingPhotos}
					onclick={showPhotos}
					class="btn btn-outline w-full"
				>
					{loadingPhotos ? 'Cargando…' : 'Ver la foto'}
				</button>
				<button disabled={busy} onclick={remove} class="btn btn-danger w-full"> Eliminar </button>
			</div>
		{:else if receipt.status === 'draft'}
			<div class="card grid grid-cols-2 gap-3 p-4">
				<label class="label mb-0">
					Fecha
					<input
						type="date"
						bind:value={editDate}
						max={today}
						oninput={() => (headerTouched = true)}
						class="input mt-1.5"
					/>
				</label>
				<label class="label mb-0">
					Total
					<input
						type="number"
						bind:value={editTotal}
						min="1"
						step="1"
						inputmode="numeric"
						placeholder="0"
						oninput={() => (headerTouched = true)}
						class="input mt-1.5"
					/>
				</label>
				{#if headerDirty}
					<button onclick={saveHeader} disabled={busy} class="btn btn-primary btn-sm col-span-2">
						Guardar fecha y total
					</button>
				{/if}
			</div>

			<ul class="card divide-y divide-line">
				{#each detail.items as item (item.id)}
					<ItemRow receiptId={receipt.id} {item} onsaved={reload} />
				{:else}
					<li class="p-6 text-center text-sm text-muted">Sin productos todavía</li>
				{/each}
			</ul>

			{#if receipt.entryMode === 'manual'}
				{#if adding}
					<div class="card space-y-3 p-4">
						<p class="text-sm font-semibold">Agregar producto</p>
						<ItemFields
							bind:description={newDescription}
							bind:quantity={newQuantity}
							bind:unit={newUnit}
							bind:unitPrice={newPrice}
							bind:discount={newDiscount}
						/>
						<ProductPicker bind:value={newSel} />
						<div class="flex gap-2">
							<button onclick={() => (adding = false)} class="btn btn-outline btn-sm flex-1">
								Cancelar
							</button>
							<button
								onclick={addItem}
								disabled={busy || !newSel || !newDescription.trim() || !newQuantity || !newPrice}
								class="btn btn-primary btn-sm flex-1"
							>
								Agregar
							</button>
						</div>
					</div>
				{:else}
					<button
						onclick={() => (adding = true)}
						class="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line py-3 text-sm font-medium text-muted transition-colors hover:border-ink hover:text-ink"
					>
						<Icon name="plus" class="size-4" />
						Agregar producto
					</button>
				{/if}
			{/if}

			{#if error}<p class="alert alert-danger">{error}</p>{/if}

			<div class="space-y-2">
				<button
					disabled={!canConfirm || busy}
					onclick={confirmReceipt}
					class="btn btn-primary w-full py-3.5 text-base"
				>
					Confirmar factura
				</button>
				{#if !hasHeader}
					<p class="text-center text-xs text-muted">Guarda la fecha y el total de la factura.</p>
				{:else if !canConfirm && detail.items.length}
					<p class="text-center text-xs text-muted">
						Marca todos los productos y asígnales uno del catálogo o uno nuevo.
					</p>
				{/if}
			</div>

			<div class="flex gap-2">
				<button
					disabled={busy || loadingPhotos}
					onclick={showPhotos}
					class="btn btn-outline flex-1"
				>
					<Icon name="image" class="size-4" />
					{loadingPhotos ? 'Cargando…' : 'Ver fotos'}
				</button>
				<button disabled={busy} onclick={remove} class="btn btn-danger flex-1"> Eliminar </button>
			</div>
		{:else}
			<div class="card p-4">
				<p class="text-xs text-muted">Total</p>
				<p class="mt-1 text-2xl font-semibold tabular-nums">{formatCOP(receipt.total)}</p>
			</div>

			<ul class="card divide-y divide-line">
				{#each detail.items as item (item.id)}
					<li class="flex items-baseline justify-between gap-3 p-4">
						<span class="min-w-0">
							<span class="block text-sm font-medium">{item.rawDescription}</span>
							<span class="mt-0.5 block text-xs text-muted">
								{item.quantity}
								{item.unit} · {item.product?.name ?? item.newProduct?.name ?? ''}
							</span>
						</span>
						<span class="shrink-0 text-sm font-semibold tabular-nums">
							{formatCOP(item.lineTotal)}
						</span>
					</li>
				{/each}
			</ul>

			{#if error}<p class="alert alert-danger">{error}</p>{/if}

			<a
				href={resolve('/facturas/[id]/comparacion', { id: receipt.id })}
				class="btn btn-primary w-full py-3.5 text-base"
			>
				Ver comparación de precios
			</a>

			<div class="flex gap-2">
				<button disabled={busy} onclick={reopen} class="btn btn-outline flex-1"> Corregir </button>
				<button
					disabled={busy || loadingPhotos}
					onclick={showPhotos}
					class="btn btn-outline flex-1"
				>
					<Icon name="image" class="size-4" />
					{loadingPhotos ? 'Cargando…' : 'Ver fotos'}
				</button>
			</div>
		{/if}
	</div>
{/if}

{#if photos}
	<div class="fixed inset-0 z-30 overflow-y-auto bg-black/90 p-4">
		<button
			onclick={() => (photos = null)}
			aria-label="Cerrar"
			class="fixed top-4 right-4 z-10 grid size-10 place-items-center rounded-full bg-white/10 text-white"
		>
			<Icon name="x" class="size-5" />
		</button>
		<div class="mx-auto max-w-md space-y-4 py-10">
			{#each photos as photo (photo.id)}
				<img src={photo.url} alt="Foto {photo.position} de la factura" class="w-full rounded-xl" />
			{/each}
		</div>
	</div>
{/if}
