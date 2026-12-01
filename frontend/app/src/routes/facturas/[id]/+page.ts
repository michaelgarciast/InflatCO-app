import { error } from '@sveltejs/kit';
import { api, ApiError } from '#lib/api.ts';
import { isUuid } from '#lib/params.ts';
import type { ReceiptDetail } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch, depends }) => {
	depends('app:receipt');
	if (!isUuid(params.id)) error(404, 'No encontramos esa factura');
	try {
		return { detail: await api<ReceiptDetail>(`/receipts/${params.id}`, undefined, fetch) };
	} catch (e) {
		if (e instanceof ApiError && e.status === 404) {
			error(404, 'No encontramos esa factura');
		}
		throw e;
	}
};
