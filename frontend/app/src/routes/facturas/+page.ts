import { api } from '#lib/api.ts';
import { pickParams } from '#lib/params.ts';
import type { ReceiptList } from '#lib/types.ts';
import type { PageLoad } from './$types';

const FILTERS = ['q', 'storeType', 'from', 'to', 'category', 'page'];

export const load: PageLoad = async ({ url, fetch }) => {
	const qs = pickParams(url, FILTERS, { limit: '20' });
	return { list: await api<ReceiptList>(`/receipts?${qs}`, undefined, fetch) };
};
