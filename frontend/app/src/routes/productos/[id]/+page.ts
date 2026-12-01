import { error } from '@sveltejs/kit';
import { api, ApiError } from '#lib/api.ts';
import { isUuid, pickParams, withQuery } from '#lib/params.ts';
import type { PriceHistory, Store } from '#lib/types.ts';
import type { PageLoad } from './$types';

const FILTERS = ['storeType', 'storeId', 'from', 'to'];

export const load: PageLoad = async ({ params, url, fetch, depends }) => {
	depends('app:product');
	if (!isUuid(params.id)) error(404, 'No encontramos ese producto');
	try {
		const [history, stores] = await Promise.all([
			api<PriceHistory>(
				withQuery(`/products/${params.id}/price-history`, pickParams(url, FILTERS)),
				undefined,
				fetch
			),
			api<Store[]>('/stores', undefined, fetch)
		]);
		return { history, stores };
	} catch (e) {
		if (e instanceof ApiError && e.status === 404) {
			error(404, 'No encontramos ese producto');
		}
		throw e;
	}
};
