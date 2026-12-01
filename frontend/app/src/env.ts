import { defineEnvVars } from '@sveltejs/kit/env';
import { building } from '$app/env';

// En el build (Workers Builds) no hay secretos: se validan al arrancar el Worker.
export const variables = defineEnvVars({
	API_URL: {
		schema: (value) => {
			if (building) return value ?? '';
			if (!value) throw new Error('API_URL es obligatoria');
			return new URL(value).origin;
		}
	},
	PROXY_SECRET: {
		schema: (value) => {
			if (building) return value ?? '';
			if (!value || value.length < 32)
				throw new Error('PROXY_SECRET debe tener al menos 32 caracteres');
			return value;
		}
	}
});
