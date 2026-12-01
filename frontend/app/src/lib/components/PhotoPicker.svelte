<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	let { files = $bindable([]) }: { files?: File[] } = $props();

	let input = $state<HTMLInputElement>();

	const previews = $derived(files.map((f) => URL.createObjectURL(f)));
	$effect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)));

	function onPick(e: Event) {
		const el = e.currentTarget as HTMLInputElement;
		files = [...files, ...(el.files ?? [])].slice(0, 2);
		el.value = '';
	}

	function remove(i: number) {
		files = files.filter((_, j) => j !== i);
	}
</script>

<div class="space-y-3">
	<ul class="space-y-1.5 text-sm text-muted">
		<li class="flex items-center gap-2">
			<Icon name="check" class="size-4 shrink-0" /> Buena luz y sin reflejos
		</li>
		<li class="flex items-center gap-2">
			<Icon name="check" class="size-4 shrink-0" /> Factura completa y plana
		</li>
		<li class="flex items-center gap-2">
			<Icon name="check" class="size-4 shrink-0" /> Si es muy larga, agrega una segunda foto
		</li>
	</ul>

	<input
		bind:this={input}
		type="file"
		accept="image/*"
		capture="environment"
		onchange={onPick}
		class="hidden"
	/>

	{#each previews as url, i (url)}
		<div class="relative overflow-hidden rounded-2xl border border-line">
			<img
				src={url}
				alt={files.length > 1 ? `Foto ${i + 1} de la factura` : 'Foto de la factura'}
				class="w-full"
			/>
			{#if files.length > 1}
				<span
					class="absolute top-2 left-2 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white"
				>
					{i === 0 ? 'Parte de arriba' : 'Parte de abajo'}
				</span>
			{/if}
			<button
				type="button"
				onclick={() => remove(i)}
				aria-label="Quitar foto"
				class="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-black/70 text-white"
			>
				<Icon name="x" class="size-4" />
			</button>
		</div>
	{/each}

	{#if files.length < 2}
		<button
			type="button"
			onclick={() => input?.click()}
			class="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-line bg-card px-4 py-8 text-muted transition-colors hover:border-ink hover:text-ink"
		>
			<Icon name="camera" class="size-7" />
			<span class="text-sm font-medium">
				{files.length ? 'Agregar segunda foto (parte de abajo)' : 'Tomar foto de la factura'}
			</span>
		</button>
	{/if}
</div>
