import { api } from '#lib/api.ts';
import type { ReceiptList } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => ({
	list: await api<ReceiptList>('/receipts?limit=10', undefined, fetch)
});
