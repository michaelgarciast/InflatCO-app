<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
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
	<div class="card flex items-center justify-between gap-3 p-4">
		<p class="flex min-w-0 items-center gap-2 font-medium">
			<Icon name="check" class="size-4 shrink-0 text-success" />
			<span class="truncate">{selected.name}</span>
		</p>
		<button type="button" onclick={reset} class="btn btn-ghost btn-sm shrink-0">Cambiar</button>
	</div>
{:else if creating}
	<div class="card space-y-3 p-4">
		<p class="text-sm text-muted">
			Tienda nueva: <strong class="text-ink">{q.trim()}</strong>
		</p>
		<div class="grid grid-cols-3 gap-2">
			{#each Object.keys(storeTypeLabels) as type (type)}
				<button
					type="button"
					onclick={() => setType(type as StoreType)}
					class="btn btn-sm {newType === type ? 'btn-primary' : 'btn-outline'}"
				>
					{storeTypeLabels[type as StoreType]}
				</button>
			{/each}
		</div>
		<button
			type="button"
			onclick={reset}
			class="text-sm text-muted underline underline-offset-2 hover:text-ink"
		>
			Buscar otra tienda
		</button>
	</div>
{:else}
	<div class="space-y-2">
		<input
			type="search"
			bind:value={q}
			oninput={onInput}
			placeholder="Buscar tienda…"
			class="input"
		/>

		{#if results.length}
			<div class="card divide-y divide-line overflow-hidden">
				{#each results as store (store.id)}
					<button
						type="button"
						onclick={() => pick(store)}
						class="flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-elevated"
					>
						<span class="min-w-0 truncate font-medium">{store.name}</span>
						<span class="shrink-0 text-xs text-muted">{storeTypeLabels[store.type]}</span>
					</button>
				{/each}
			</div>
		{/if}
		{#if q.trim()}
			<button
				type="button"
				onclick={create}
				class="w-full rounded-xl border-2 border-dashed border-line px-4 py-3 text-left text-sm font-medium text-muted transition-colors hover:border-ink hover:text-ink"
			>
				Tienda nueva: “{q.trim()}”
			</button>
		{/if}
	</div>
{/if}
