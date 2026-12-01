import { ApiError } from './api.ts';
import type { ReceiptStatus, StoreType, UnreadableReason } from './types.ts';

// 0 = sin respuesta (red). El 413 lo genera multer en inglés.
const errorsByStatus: Record<number, string> = {
	0: 'Sin conexión con el servidor, revisa tu internet e intenta de nuevo',
	413: 'La foto pesa más de 10 MB, tómala de nuevo',
	429: 'Demasiados intentos, espera un minuto',
	502: 'No se pudo procesar la factura, intenta de nuevo'
};

export const errorMessage = (e: unknown): string =>
	(e instanceof ApiError && errorsByStatus[e.status]) ||
	(e instanceof Error ? e.message : 'Algo salió mal');

export const unreadableMessages: Record<UnreadableReason, string> = {
	oscura: 'La foto está oscura, tómala de nuevo con buena iluminación',
	borrosa: 'La foto salió borrosa, sostén el celular firme y vuelve a tomarla',
	cortada: 'La factura salió cortada, asegúrate de que se vea completa',
	reflejo: 'Hay reflejos en la foto, cambia el ángulo o la luz',
	no_es_factura: 'No parece una factura, toma la foto del tiquete de compra'
};

export const storeTypeLabels: Record<StoreType, string> = {
	cadena: 'Cadena',
	plaza: 'Plaza de mercado',
	barrio: 'Tienda de barrio'
};

export const statusLabels: Record<ReceiptStatus, string> = {
	unreadable: 'Ilegible',
	draft: 'Por revisar',
	confirmed: 'Confirmada'
};
