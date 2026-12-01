import { error } from '@sveltejs/kit';
import { api, ApiError } from '#lib/api.ts';
import { isUuid } from '#lib/params.ts';
import type { ReceiptComparison } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch }) => {
	if (!isUuid(params.id)) error(404, 'No encontramos esa factura');
	try {
		return {
			comparison: await api<ReceiptComparison>(
				`/receipts/${params.id}/comparison`,
				undefined,
				fetch
			)
		};
	} catch (e) {
		if (e instanceof ApiError && e.status === 404) {
			error(404, 'No encontramos esa factura');
		}
		throw e;
	}
};
