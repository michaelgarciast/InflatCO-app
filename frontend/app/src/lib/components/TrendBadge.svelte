<script lang="ts">
	import { formatPct } from '#lib/format.ts';
	import type { Trend } from '#lib/types.ts';

	let { trend, changePct = null }: { trend: Trend; changePct?: number | null } = $props();

	const labels: Record<Trend, string> = {
		subio: 'Subió',
		bajo: 'Bajó',
		igual: 'Igual',
		nuevo: 'Nuevo'
	};

	const icons: Record<Trend, string> = {
		subio: '↑',
		bajo: '↓',
		igual: '=',
		nuevo: '•'
	};

	const colors: Record<Trend, string> = {
		subio: 'border-red-300 bg-red-50 text-red-700',
		bajo: 'border-green-300 bg-green-50 text-green-700',
		igual: 'border-gray-300 bg-gray-50 text-gray-600',
		nuevo: 'border-blue-300 bg-blue-50 text-blue-700'
	};
</script>

<span
	class="inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium {colors[
		trend
	]}"
>
	<span aria-hidden="true">{icons[trend]}</span>
	{labels[trend]}
	{#if changePct !== null}
		{formatPct(changePct)}
	{/if}
</span>
