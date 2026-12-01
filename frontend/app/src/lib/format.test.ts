import { describe, expect, it } from 'vitest';
import {
	baseUnitPrice,
	formatBaseUnitPrice,
	formatCOP,
	formatMonth,
	formatPackagePrice,
	formatPct,
	formatSize,
	packagePrice
} from './format.ts';

describe('formatMonth', () => {
	it('no corre el mes por la zona horaria y deja pasar valores raros', () => {
		expect(formatMonth('2026-01')).toMatch(/enero/i);
		expect(formatMonth('2026-12')).toMatch(/diciembre/i);
		expect(formatMonth('raro')).toBe('raro');
	});
});

describe('formatPct y formatSize', () => {
	it('muestra el cambio con signo y coma decimal', () => {
		// El espacio antes de % depende de la versión de ICU del navegador
		const strip = (s: string) => s.replace(/\s/g, '');
		expect(strip(formatPct(12.5))).toBe('+12,5%');
		expect(strip(formatPct(-3))).toBe('-3%');
		expect(strip(formatPct(0))).toBe('0%');
	});

	it('quita los ceros del numeric de Postgres', () => {
		expect(formatSize({ baseSize: '500.000', baseUnit: 'g' })).toBe('500 g');
		expect(formatSize({ baseSize: 1.5, baseUnit: 'ml' })).toBe('1.5 ml');
	});
});

describe('precios por unidad base y empaque', () => {
	it('convierte el precio por gramo o mililitro a kg o litro', () => {
		expect(baseUnitPrice(4.5455, 'g')).toBeCloseTo(4545.5);
		expect(baseUnitPrice(2.25, 'ml')).toBeCloseTo(2250);
		expect(baseUnitPrice(1800, 'und')).toBe(1800);
	});

	it('formatea el precio con su unidad visible', () => {
		expect(formatBaseUnitPrice(4.5455, 'g')).toBe(`${formatCOP(4545.5)}/kg`);
		expect(formatBaseUnitPrice(2.25, 'ml')).toBe(`${formatCOP(2250)}/l`);
		expect(formatBaseUnitPrice(1800, 'und')).toBe(`${formatCOP(1800)}/und`);
	});

	it('calcula el precio por empaque con baseSize string o número', () => {
		expect(packagePrice(4.5, '1000.000')).toBe(4500);
		expect(packagePrice('4.5', 500)).toBe(2250);
		expect(formatPackagePrice(4.5, '1000.000')).toBe(formatCOP(4500));
	});

	it('devuelve vacío cuando el tamaño del empaque no es válido', () => {
		expect(packagePrice(4.5, 'abc')).toBeNull();
		expect(packagePrice(4.5, 0)).toBeNull();
		expect(formatPackagePrice(4.5, 'abc')).toBe('—');
	});
});
