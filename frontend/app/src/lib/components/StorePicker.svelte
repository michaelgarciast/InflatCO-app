<script lang="ts">
	import { api } from '#lib/api.ts';
	import { storeTypeLabels } from '#lib/messages.ts';
	import type { Store, StoreSelection, StoreType } from '#lib/types.ts';

	let { value = $bindable(null) }: { value?: StoreSelection | null } = $props();

	let q = $state('');
	let results = $state<Store[]>([]);
	let selected = $state<Store | null>(null);
	let creating = $state(false);
	let newType = $state<StoreType>('barrio');
	let timer: ReturnType<typeof setTimeout> | undefined;

	function onInput() {
		clearTimeout(timer);
		if (creating) {
			value = q.trim() ? { storeName: q.trim(), storeType: newType } : null;
			return;
		}
		const text = q.trim();
		if (!text) {
			results = [];
			return;
		}
		timer = setTimeout(() => {
			api<Store[]>(`/stores?q=${encodeURIComponent(text)}`)
				.then((list) => {
					if (q.trim() === text) results = list;
				})
				.catch(() => {
					results = [];
				});
		}, 250);
	}

	function pick(store: Store) {
		selected = store;
		creating = false;
		q = store.name;
		results = [];
		value = { storeId: store.id };
	}

	function create() {
		selected = null;
		creating = true;
		results = [];
		value = q.trim() ? { storeName: q.trim(), storeType: newType } : null;
	}

	function setType(type: StoreType) {
		newType = type;
		if (q.trim()) value = { storeName: q.trim(), storeType: type };
	}

	function reset() {
		selected = null;
		creating = false;
		results = [];
		q = '';
		value = null;
	}
</script>

{#if selected}
	<div class="flex items-center justify-between rounded-lg border p-3">
		<p>
			{selected.name}
			<span class="text-sm text-gray-500">· {storeTypeLabels[selected.type]}</span>
		</p>
		<button type="button" onclick={reset} class="text-sm underline">Cambiar</button>
	</div>
{:else}
	<div class="space-y-2">
		<input
			type="search"
			bind:value={q}
			oninput={onInput}
			placeholder="Buscar tienda…"
			class="w-full rounded-lg border p-3"
		/>

		{#if creating}
			<p class="text-sm text-gray-600">Tienda nueva: <strong>{q.trim()}</strong></p>
			<div class="grid grid-cols-3 gap-2">
				{#each Object.keys(storeTypeLabels) as type (type)}
					<button
						type="button"
						onclick={() => setType(type as StoreType)}
						class="rounded-lg border p-2 text-sm {newType === type
							? 'border-black bg-black text-white'
							: ''}"
					>
						{storeTypeLabels[type as StoreType]}
					</button>
				{/each}
			</div>
			<button type="button" onclick={reset} class="text-sm underline">Buscar otra</button>
		{:else}
			{#each results as store (store.id)}
				<button
					type="button"
					onclick={() => pick(store)}
					class="w-full rounded-lg border p-3 text-left"
				>
					{store.name}
					<span class="text-sm text-gray-500">· {storeTypeLabels[store.type]}</span>
				</button>
			{/each}
			{#if q.trim()}
				<button
					type="button"
					onclick={create}
					class="w-full rounded-lg border border-dashed p-3 text-left"
				>
					Tienda nueva: “{q.trim()}”
				</button>
			{/if}
		{/if}
	</div>
{/if}
