<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// La navegación inferior solo aparece en las secciones principales.
	const mainRoutes = new Set(['/', '/facturas', '/productos', '/reportes']);
	const showNav = $derived(mainRoutes.has(page.url.pathname));
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pt-5 {showNav ? 'pb-28' : 'pb-8'}">
	{@render children()}
</div>

{#if showNav}
	<BottomNav />
{/if}
