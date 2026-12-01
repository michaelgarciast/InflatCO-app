const MAX_SIDE = 2500;
const QUALITY = 0.85;

// Comprime la foto antes de subirla: una de 5–12 MB por datos móviles tarda
// 10–20 s y se acerca al límite de 10 MB del API. createImageBitmap además
// corrige la orientación EXIF y quita la ubicación GPS.
// Si el navegador no puede decodificarla (p. ej. HEIC), se envía el original.
export async function compressImage(file: File): Promise<File> {
	let bitmap: ImageBitmap;
	try {
		bitmap = await createImageBitmap(file);
	} catch {
		return file;
	}
	const canvas = document.createElement('canvas');
	try {
		const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
		canvas.width = Math.round(bitmap.width * scale);
		canvas.height = Math.round(bitmap.height * scale);
		const ctx = canvas.getContext('2d');
		if (!ctx) return file;
		ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
		const blob = await new Promise<Blob | null>((resolve) =>
			canvas.toBlob(resolve, 'image/jpeg', QUALITY)
		);
		if (!blob) return file;
		const name = file.name.replace(/\.[^.]*$/, '') || 'foto';
		return new File([blob], `${name}.jpg`, { type: 'image/jpeg' });
	} finally {
		bitmap.close();
		canvas.width = canvas.height = 0;
	}
}

// Una a una: dos fotos de 12 MP decodificadas a la vez pueden cerrar la
// pestaña en celulares con poca memoria.
export async function compressImages(files: File[]): Promise<File[]> {
	const out: File[] = [];
	for (const file of files) out.push(await compressImage(file));
	return out;
}
