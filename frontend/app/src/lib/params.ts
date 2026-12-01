// Los params de la ruta llegan decodificados (%2F → /): sin esta validación un enlace
// podría apuntar el fetch a otra ruta de la API con la sesión del usuario.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (id: string) => UUID.test(id);

// Solo los filtros que usa la pantalla: un parámetro raro en la URL no llega a la API.
export function pickParams(url: URL, keys: readonly string[], base?: Record<string, string>) {
	const qs = new URLSearchParams(base);
	for (const key of keys) {
		const value = url.searchParams.get(key);
		if (value) qs.set(key, value);
	}
	return qs;
}

// '?a=1' o '' para pegarlo a una ruta de la API
export const withQuery = (path: string, qs: URLSearchParams) => {
	const s = qs.toString();
	return s ? `${path}?${s}` : path;
};
