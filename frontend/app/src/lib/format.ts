const cop = new Intl.NumberFormat('es-CO', {
	style: 'currency',
	currency: 'COP',
	maximumFractionDigits: 0
});

export function formatCOP(amount: number | null): string {
	return amount === null ? '—' : cop.format(amount);
}

// purchasedAt es 'YYYY-MM-DD': se parte el string, nunca new Date(string)
// porque se interpreta en UTC y corre el día en Bogotá.
const fecha = new Intl.DateTimeFormat('es-CO', {
	day: 'numeric',
	month: 'short',
	year: 'numeric'
});

export function formatDate(date: string | null): string {
	if (!date) return '—';
	const [y, m, d] = date.split('-').map(Number);
	if (!y || !m || !d) return date;
	return fecha.format(new Date(y, m - 1, d));
}

const mes = new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' });

// month es 'YYYY-MM'; igual que las fechas, se parte para no correr el mes por la zona horaria.
export function formatMonth(month: string): string {
	const [y, m] = month.split('-').map(Number);
	if (!y || !m) return month;
	return mes.format(new Date(y, m - 1, 1));
}

const pct = new Intl.NumberFormat('es-CO', {
	style: 'percent',
	maximumFractionDigits: 1,
	signDisplay: 'exceptZero'
});

// changePct llega en puntos porcentuales (12.5 = 12,5 %)
export function formatPct(changePct: number): string {
	return pct.format(changePct / 100);
}

export function formatSize(product: { baseSize: number | string; baseUnit: string }): string {
	return `${Number(product.baseSize)} ${product.baseUnit}`;
}

const toNumber = (value: number | string) => (typeof value === 'string' ? Number(value) : value);

const baseUnitLabel = (baseUnit: 'g' | 'ml' | 'und'): string => {
	if (baseUnit === 'g') return 'kg';
	if (baseUnit === 'ml') return 'l';
	return 'und';
};

// unitPriceBase es el precio por g/ml/und. Para sólidos y líquidos se muestra por kg/l.
export function baseUnitPrice(
	unitPriceBase: number | string,
	baseUnit: 'g' | 'ml' | 'und'
): number {
	return toNumber(unitPriceBase) * (baseUnit === 'und' ? 1 : 1000);
}

export function formatBaseUnitPrice(
	unitPriceBase: number | string,
	baseUnit: 'g' | 'ml' | 'und'
): string {
	const unit = baseUnitLabel(baseUnit);
	return `${formatCOP(baseUnitPrice(unitPriceBase, baseUnit))}/${unit}`;
}

export function packagePrice(
	unitPriceBase: number | string,
	baseSize: number | string
): number | null {
	const size = toNumber(baseSize);
	return Number.isFinite(size) && size > 0 ? toNumber(unitPriceBase) * size : null;
}

export function formatPackagePrice(
	unitPriceBase: number | string,
	baseSize: number | string
): string {
	const price = packagePrice(unitPriceBase, baseSize);
	return price === null ? '—' : formatCOP(price);
}
