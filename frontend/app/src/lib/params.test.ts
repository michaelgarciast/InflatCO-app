import { describe, expect, it } from 'vitest';
import { isUuid, pickParams, withQuery } from './params.ts';

describe('isUuid', () => {
	it('acepta un UUID y rechaza rutas inyectadas', () => {
		expect(isUuid('0b8f1c2e-3d4a-4b5c-9d6e-7f8091a2b3c4')).toBe(true);
		expect(isUuid('x/../../stores')).toBe(false);
		expect(isUuid('')).toBe(false);
	});
});

describe('pickParams', () => {
	it('pasa solo las claves permitidas y con valor', () => {
		const url = new URL('https://x.test/r?q=leche&from=&limit=100&evil=1');
		expect(pickParams(url, ['q', 'from']).toString()).toBe('q=leche');
	});

	it('parte de los valores base y los de la URL los reemplazan', () => {
		const url = new URL('https://x.test/r?page=2');
		expect(pickParams(url, ['page'], { limit: '20' }).toString()).toBe('limit=20&page=2');
	});

	it('withQuery no agrega ? sin parámetros', () => {
		expect(withQuery('/a', new URLSearchParams())).toBe('/a');
		expect(withQuery('/a', new URLSearchParams({ b: '1' }))).toBe('/a?b=1');
	});
});
