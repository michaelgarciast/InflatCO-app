<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { api } from '#lib/api.ts';
	import { compressImages } from '#lib/compress.ts';
	import PhotoPicker from '#lib/components/PhotoPicker.svelte';
	import ReadingScreen from '#lib/components/ReadingScreen.svelte';
	import { formatCOP, formatDate } from '#lib/format.ts';
	import {
		errorMessage,
		statusLabels,
		storeTypeLabels,
		unreadableMessages
	} from '#lib/messages.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const detail = $derived(data.detail);
	const receipt = $derived(detail.receipt);

	let retake = $state<File[]>([]);
	let sending = $state(false);
	let busy = $state(false);
	let error = $state('');

	function fail(e: unknown) {
		error = errorMessage(e);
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
			await invalidateAll();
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
			await api(`/receipts/${receipt.id}/manual`, { method: 'POST' });
			await invalidateAll();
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
				disabled={busy}
				onclick={remove}
				class="w-full rounded-lg border border-red-300 p-3 text-red-600 disabled:opacity-50"
			>
				Eliminar
			</button>
		{:else}
			<ul class="divide-y rounded-lg border">
				{#each detail.items as item (item.id)}
					<li class="flex items-baseline justify-between gap-2 p-3">
						<span>{item.rawDescription}</span>
						<span class="shrink-0 text-sm">
							{formatCOP(item.lineTotal)}{item.confirmed ? ' ✓' : ''}
						</span>
					</li>
				{:else}
					<li class="p-3 text-gray-500">Sin productos todavía</li>
				{/each}
			</ul>
			{#if error}<p class="text-red-600">{error}</p>{/if}
		{/if}
	</div>
{/if}
