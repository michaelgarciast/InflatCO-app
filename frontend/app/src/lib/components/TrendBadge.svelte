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
		subio: 'bg-danger-soft text-danger',
		bajo: 'bg-success-soft text-success',
		igual: 'bg-elevated text-muted',
		nuevo: 'bg-info-soft text-info'
	};
</script>

<span class="chip {colors[trend]}">
	<span aria-hidden="true">{icons[trend]}</span>
	{labels[trend]}
	{#if changePct !== null}
		{formatPct(changePct)}
	{/if}
</span>
