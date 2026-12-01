<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { page } from '$app/state';
</script>

<div class="flex flex-1 flex-col items-center justify-center gap-4 py-12 text-center">
	<div class="grid size-14 place-items-center rounded-full bg-elevated text-muted">
		<Icon name="alert" class="size-7" />
	</div>
	<p class="max-w-xs text-sm text-muted">
		{page.status === 502
			? 'El servidor está despertando, intenta de nuevo en un momento'
			: page.error?.message}
	</p>
	<button class="btn btn-primary" onclick={() => location.reload()}>Reintentar</button>
</div>
