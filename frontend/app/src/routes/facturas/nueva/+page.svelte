<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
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

<svelte:head>
	<title>Nueva factura · InflatCO</title>
</svelte:head>

{#if sending}
	<ReadingScreen />
{:else}
	<form onsubmit={submit} class="flex flex-1 flex-col gap-7">
		<header class="flex items-center gap-3">
			<a href={resolve('/')} class="btn btn-ghost btn-sm -ml-2 shrink-0" aria-label="Volver">
				<Icon name="left" class="size-5" />
			</a>
			<h1 class="text-2xl font-semibold tracking-tight">Nueva factura</h1>
		</header>

		<section class="space-y-3">
			<h2 class="text-sm font-medium text-muted">¿Dónde compraste?</h2>
			<StorePicker bind:value={store} />
		</section>

		<section class="space-y-3">
			<h2 class="text-sm font-medium text-muted">Foto de la factura</h2>
			<PhotoPicker bind:files />
		</section>

		<div class="mt-auto space-y-3 pt-2">
			{#if error}
				<div class="space-y-1">
					<p class="alert alert-danger">{error}</p>
					{#if duplicated}
						<p class="text-sm text-muted">
							<a href={resolve('/')} class="underline underline-offset-2 hover:text-ink">
								Ver las facturas recientes
							</a>
							— puede que ya se haya guardado.
						</p>
					{/if}
				</div>
			{/if}

			{#if !ready}
				<p class="text-center text-xs text-muted">
					Elige una tienda y toma la foto de la factura para continuar.
				</p>
			{/if}

			<button disabled={!ready} class="btn btn-primary w-full py-3.5 text-base">
				Subir factura
			</button>
		</div>
	</form>
{/if}
