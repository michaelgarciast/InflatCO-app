<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { api, ApiError } from '#lib/api.ts';
	import { compressImages } from '#lib/compress.ts';
	import PhotoPicker from '#lib/components/PhotoPicker.svelte';
	import ReadingScreen from '#lib/components/ReadingScreen.svelte';
	import StorePicker from '#lib/components/StorePicker.svelte';
	import { errorMessage } from '#lib/messages.ts';
	import type { ReceiptUpload, StoreSelection } from '#lib/types.ts';

	let store = $state<StoreSelection | null>(null);
	let files = $state<File[]>([]);
	let sending = $state(false);
	let error = $state('');
	let duplicated = $state(false);

	const ready = $derived(store !== null && files.length > 0);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		const sel = store;
		if (!sel || !files.length || sending) return;
		sending = true;
		error = '';
		duplicated = false;
		try {
			const images = await compressImages(files);
			const body = new FormData();
			for (const image of images) body.append('images', image);
			if ('storeId' in sel) {
				body.append('storeId', sel.storeId);
			} else {
				body.append('storeName', sel.storeName);
				body.append('storeType', sel.storeType);
			}
			const res = await api<ReceiptUpload>('/receipts', { method: 'POST', body });
			await goto(resolve('/facturas/[id]', { id: res.receipt.id }));
			return;
		} catch (e) {
			duplicated = e instanceof ApiError && e.status === 409;
			error = errorMessage(e);
		} finally {
			sending = false;
		}
	}
</script>

{#if sending}
	<ReadingScreen />
{:else}
	<form onsubmit={submit} class="space-y-6">
		<div>
			<a href={resolve('/')} class="text-sm underline">← Volver</a>
			<h1 class="text-2xl font-semibold">Nueva factura</h1>
		</div>

		<section class="space-y-2">
			<h2 class="font-medium">¿Dónde compraste?</h2>
			<StorePicker bind:value={store} />
		</section>

		<section class="space-y-2">
			<h2 class="font-medium">Foto de la factura</h2>
			<PhotoPicker bind:files />
		</section>

		{#if error}
			<p class="text-red-600">{error}</p>
			{#if duplicated}
				<p>
					<a href={resolve('/')} class="underline">Ver las facturas recientes</a>
					— puede que ya se haya guardado.
				</p>
			{/if}
		{/if}

		<button disabled={!ready} class="w-full rounded-lg bg-black p-3 text-white disabled:opacity-50">
			Subir factura
		</button>
	</form>
{/if}
