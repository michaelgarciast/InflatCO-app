import { api } from '#lib/api.ts';
import type { ReceiptList } from '#lib/types.ts';
import type { PageLoad } from './$types';

const FILTERS = ['q', 'storeType', 'from', 'to', 'category', 'page'];

// Solo los filtros que usa la pantalla: un parámetro raro en la URL no llega a la API.
export const load: PageLoad = async ({ url, fetch }) => {
	const qs = new URLSearchParams({ limit: '20' });
	for (const key of FILTERS) {
		const value = url.searchParams.get(key);
		if (value) qs.set(key, value);
	}
	return { list: await api<ReceiptList>(`/receipts?${qs}`, undefined, fetch) };
};
