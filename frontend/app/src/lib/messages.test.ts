import { describe, expect, it } from 'vitest';
import { ApiError } from './api.ts';
import { errorMessage } from './messages.ts';

describe('errorMessage', () => {
	it('usa el texto propio para red, 413, 429 y 502', () => {
		expect(errorMessage(new ApiError(0, 'x'))).toMatch(/Sin conexión/);
		expect(errorMessage(new ApiError(413, 'File too large'))).toMatch(/10 MB/);
		expect(errorMessage(new ApiError(429, 'x'))).toMatch(/Demasiados intentos/);
		expect(errorMessage(new ApiError(502, 'x'))).toMatch(/No se pudo procesar/);
	});

	it('usa el mensaje de la API en los demás casos', () => {
		expect(errorMessage(new ApiError(400, 'Formato no permitido'))).toBe('Formato no permitido');
		expect(errorMessage('raro')).toBe('Algo salió mal');
	});
});
