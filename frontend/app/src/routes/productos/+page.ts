import { api } from '#lib/api.ts';
import type { Product } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ url, fetch }) => {
	const q = url.searchParams.get('q');
	const qs = q ? `?q=${encodeURIComponent(q)}` : '';
	return { products: await api<Product[]>(`/products${qs}`, undefined, fetch) };
};
