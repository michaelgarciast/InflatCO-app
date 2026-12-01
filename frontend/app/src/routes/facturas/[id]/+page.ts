import { error } from '@sveltejs/kit';
import { api, ApiError } from '#lib/api.ts';
import type { ReceiptDetail } from '#lib/types.ts';
import type { PageLoad } from './$types';

// El id llega decodificado (%2F → /): sin esta validación un enlace podría
// apuntar el fetch a otra ruta de la API con la sesión del usuario.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const load: PageLoad = async ({ params, fetch, depends }) => {
	depends('app:receipt');
	if (!UUID.test(params.id)) error(404, 'No encontramos esa factura');
	try {
		return { detail: await api<ReceiptDetail>(`/receipts/${params.id}`, undefined, fetch) };
	} catch (e) {
		if (e instanceof ApiError && e.status === 404) {
			error(404, 'No encontramos esa factura');
		}
		throw e;
	}
};
