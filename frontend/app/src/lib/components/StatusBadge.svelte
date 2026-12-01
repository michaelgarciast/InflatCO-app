<script lang="ts">
	import { statusLabels } from '#lib/messages.ts';
	import type { ReceiptStatus } from '#lib/types.ts';

	let { status }: { status: ReceiptStatus } = $props();

	const styles: Record<ReceiptStatus, string> = {
		confirmed: 'bg-success-soft text-success',
		draft: 'bg-warning-soft text-warning',
		unreadable: 'bg-danger-soft text-danger'
	};
</script>

<span class="chip {styles[status]}">{statusLabels[status]}</span>
