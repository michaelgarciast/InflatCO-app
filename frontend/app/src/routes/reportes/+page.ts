import { api } from '#lib/api.ts';
import { pickParams, withQuery } from '#lib/params.ts';
import type { CheapestReport, SpendingReport, Store } from '#lib/types.ts';
import type { PageLoad } from './$types';

// /insights/spending no acepta q (ver backend): solo "más barato" lo recibe.
const SPENDING_FILTERS = ['storeType', 'storeId', 'from', 'to', 'category'];
const CHEAPEST_FILTERS = ['q', 'page', ...SPENDING_FILTERS];

export const load: PageLoad = async ({ url, fetch }) => {
	const groupBy = url.searchParams.get('groupBy') === 'storeType' ? 'storeType' : 'month';
	const [cheapestReport, spendingReport, stores] = await Promise.all([
		api<CheapestReport>(
			withQuery('/insights/cheapest', pickParams(url, CHEAPEST_FILTERS)),
			undefined,
			fetch
		),
		api<SpendingReport>(
			withQuery('/insights/spending', pickParams(url, SPENDING_FILTERS, { groupBy })),
			undefined,
			fetch
		),
		api<Store[]>('/stores', undefined, fetch)
	]);
	return { cheapestReport, spendingReport, stores };
};
