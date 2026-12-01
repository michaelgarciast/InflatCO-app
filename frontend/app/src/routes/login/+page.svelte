<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import favicon from '#lib/assets/favicon.svg';
	import { api, ApiError } from '#lib/api.ts';

	let email = $state('');
	let password = $state('');
	let error = $state('');
	let loading = $state(false);
	let slow = $state(false);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		loading = true;
		error = '';
		const timer = setTimeout(() => (slow = true), 5000);
		try {
			await api('/auth/sign-in', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email, password })
			});
			const to = page.url.searchParams.get('redirectTo') ?? '/';
			await invalidateAll();
			await goto(resolve((/^\/(?![/\\])/.test(to) ? to : '/') as '/'));
		} catch (e) {
			const status = e instanceof ApiError ? e.status : 0;
			error =
				status === 401
					? 'Correo o contraseña incorrectos'
					: status === 429
						? 'Demasiados intentos, espera un minuto'
						: e instanceof Error
							? e.message
							: 'Algo salió mal';
		} finally {
			clearTimeout(timer);
			loading = false;
			slow = false;
		}
	}
</script>

<svelte:head>
	<title>Iniciar sesión · InflatCO</title>
</svelte:head>

<div class="flex flex-1 flex-col justify-center gap-8 py-8">
	<div class="flex flex-col items-center gap-3">
		<img src={favicon} alt="" class="size-12" />
		<p class="text-lg font-semibold tracking-tight">InflatCO</p>
	</div>

	<form onsubmit={submit} class="card space-y-4 p-5">
		<div class="space-y-1">
			<h1 class="text-xl font-semibold tracking-tight">Iniciar sesión</h1>
			<p class="text-sm text-muted">Rastrea los precios de lo que compras</p>
		</div>

		<label class="label">
			Correo
			<input
				type="email"
				required
				autocomplete="email"
				placeholder="tucorreo@ejemplo.com"
				bind:value={email}
				class="input"
			/>
		</label>
		<label class="label">
			Contraseña
			<input
				type="password"
				required
				autocomplete="current-password"
				placeholder="••••••••"
				bind:value={password}
				class="input"
			/>
		</label>

		{#if error}<p class="alert alert-danger">{error}</p>{/if}
		{#if slow}<p class="text-sm text-muted">El servidor está despertando…</p>{/if}

		<button disabled={loading} class="btn btn-primary w-full">
			{loading ? 'Entrando…' : 'Entrar'}
		</button>
	</form>

	<div class="space-y-2 text-center text-sm">
		<p>
			<a
				href={resolve('/recuperar')}
				class="text-muted underline underline-offset-2 hover:text-ink"
			>
				¿Olvidaste tu contraseña?
			</a>
		</p>
		<p class="text-muted">
			¿No tienes cuenta?
			<a href={resolve('/registro')} class="font-medium text-ink underline underline-offset-2">
				Regístrate
			</a>
		</p>
	</div>
</div>
