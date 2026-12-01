export type User = { id: string; email: string; createdAt: string };

export type StoreType = 'cadena' | 'plaza' | 'barrio';

// Selección del StorePicker: tienda del catálogo o datos para crear una nueva
export type StoreSelection = { storeId: string } | { storeName: string; storeType: StoreType };

export type Store = {
	id: string;
	name: string;
	type: StoreType;
	nit: string | null;
};

export type BaseUnit = 'g' | 'ml' | 'und';
export const baseUnits: BaseUnit[] = ['g', 'ml', 'und'];
export type Unit = 'kg' | 'g' | 'l' | 'ml' | 'und';

export type NewProduct = {
	name: string;
	category: string;
	baseUnit: BaseUnit;
	baseSize: number;
};

// baseSize llega como string (numeric de Postgres)
export type Product = {
	id: string;
	name: string;
	category: string;
	baseUnit: BaseUnit;
	baseSize: string;
};

// Selección del ProductPicker: producto del catálogo o datos para crear uno nuevo
export type ProductSelection = { productId: string } | { product: NewProduct };

export type ReceiptStatus = 'unreadable' | 'draft' | 'confirmed';
export type UnreadableReason = 'borrosa' | 'oscura' | 'cortada' | 'reflejo' | 'no_es_factura';

export type Receipt = {
	id: string;
	storeId: string;
	purchasedAt: string | null;
	total: number | null;
	cufe: string | null;
	status: ReceiptStatus;
	entryMode: 'ai' | 'manual';
	unreadableReason: UnreadableReason | null;
	createdAt: string;
};

// quantity y unitPriceBase llegan como string (numeric de Postgres)
export type ReceiptItem = {
	id: string;
	receiptId: string;
	productId: string | null;
	rawDescription: string;
	quantity: string;
	unit: Unit;
	unitPrice: number;
	discount: number;
	lineTotal: number;
	unitPriceBase: string | null;
	confirmed: boolean;
	position: number;
	newProduct: NewProduct | null;
	product: Product | null;
};

export type ReceiptImage = { id: string; position: number };

// Respuesta de GET /receipts/:id/images (URL firmada de 5 min)
export type SignedImage = ReceiptImage & { url: string };

export type StoreSummary = { id: string; name: string; type: StoreType };

// Respuesta de POST /receipts y PUT /receipts/:id/images
export type ReceiptUpload = {
	receipt: Receipt;
	images: ReceiptImage[];
	items: ReceiptItem[];
	message?: string;
	warning?: string;
};

// Respuesta de GET /receipts/:id
export type ReceiptDetail = ReceiptUpload & { store: StoreSummary };

// Respuesta de GET /receipts
export type ReceiptList = {
	data: (Receipt & { store: StoreSummary })[];
	page: number;
	limit: number;
	total: number;
};

export type Trend = 'subio' | 'bajo' | 'igual' | 'nuevo';

export type PriceChange = {
	trend: Trend;
	changePct: number | null;
};

// Los reportes convierten unitPriceBase a número (lo calcula la API con 4 decimales)
export type StorePrice = {
	receiptId: string;
	purchasedAt: string;
	store: StoreSummary;
	unitPriceBase: number;
};

export type ComparisonItem = PriceChange & {
	product: Product;
	unitPriceBase: number;
	previous: StorePrice | null;
};

// Respuesta de GET /receipts/:id/comparison
export type ReceiptComparison = {
	receiptId: string;
	purchasedAt: string;
	summary: Record<Trend, number>;
	items: ComparisonItem[];
};

export type PriceHistoryEntry = StorePrice & PriceChange;

// Respuesta de GET /products/:id/price-history
export type PriceHistory = {
	product: Product;
	data: PriceHistoryEntry[];
};

export type ProductPrices = {
	product: Product;
	cheapest: Omit<StorePrice, 'receiptId'>;
	byStoreType: Omit<StorePrice, 'receiptId'>[];
};

// Respuesta de GET /insights/cheapest (paginada por producto)
export type CheapestReport = {
	data: ProductPrices[];
	page: number;
	limit: number;
	total: number;
};

// Respuesta de GET /insights/spending
export type SpendingReport = {
	groupBy: 'month' | 'storeType';
	total: number;
	data: { key: string; total: number; receipts: number }[];
};
