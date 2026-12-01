<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';

	const tabs = [
		{ path: '/', label: 'Inicio', icon: 'home' },
		{ path: '/facturas', label: 'Facturas', icon: 'receipt' },
		{ path: '/productos', label: 'Productos', icon: 'tag' },
		{ path: '/reportes', label: 'Reportes', icon: 'chart' }
	] as const;
</script>

<nav aria-label="Principal" class="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card">
	<div class="mx-auto grid max-w-md grid-cols-4">
		{#each tabs as tab (tab.path)}
			<a
				href={resolve(tab.path)}
				aria-current={page.url.pathname === tab.path ? 'page' : undefined}
				class="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors {page
					.url.pathname === tab.path
					? 'text-ink'
					: 'text-muted hover:text-ink'}"
			>
				<Icon name={tab.icon} class="size-5" />
				{tab.label}
			</a>
		{/each}
	</div>
</nav>
