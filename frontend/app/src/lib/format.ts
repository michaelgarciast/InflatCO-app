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
