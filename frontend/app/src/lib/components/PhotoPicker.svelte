<script lang="ts">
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
	<ul class="list-disc pl-5 text-sm text-gray-600">
		<li>Con buena luz y sin reflejos</li>
		<li>Que la factura se vea completa y plana</li>
		<li>Si es muy larga, agrega una segunda foto (primero arriba, luego abajo)</li>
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
		<div class="relative">
			<img
				src={url}
				alt={files.length > 1 ? `Foto ${i + 1} de la factura` : 'Foto de la factura'}
				class="w-full rounded-lg border"
			/>
			{#if files.length > 1}
				<span class="absolute top-2 left-2 rounded bg-black/70 px-2 py-1 text-xs text-white">
					{i === 0 ? 'Parte de arriba' : 'Parte de abajo'}
				</span>
			{/if}
			<button
				type="button"
				onclick={() => remove(i)}
				class="absolute top-2 right-2 rounded bg-black/70 px-3 py-1 text-sm text-white"
			>
				Quitar
			</button>
		</div>
	{/each}

	{#if files.length < 2}
		<button type="button" onclick={() => input?.click()} class="w-full rounded-lg border p-3">
			{files.length ? 'Agregar segunda foto (parte de abajo)' : 'Tomar foto'}
		</button>
	{/if}
</div>
