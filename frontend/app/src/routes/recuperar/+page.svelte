<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import favicon from '#lib/assets/favicon.svg';
	import { api, ApiError } from '#lib/api.ts';

	const token = $derived(page.url.searchParams.get('token'));

	let email = $state('');
	let password = $state('');
	let password2 = $state('');
	let error = $state('');
	let sent = $state(false);
	let loading = $state(false);
	let slow = $state(false);

	const apiError = (e: unknown) =>
		e instanceof ApiError && e.status === 429
			? 'Demasiados intentos, espera un minuto'
			: e instanceof Error
				? e.message
				: 'Algo salió mal';

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (token && password !== password2) {
			error = 'Las contraseñas no coinciden';
			return;
		}
		loading = true;
		error = '';
		const timer = setTimeout(() => (slow = true), 5000);
		try {
			if (token) {
				await api('/auth/reset-password', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ token, password })
				});
				await goto(resolve('/login'));
			} else {
				await api('/auth/forgot-password', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ email })
				});
				sent = true;
			}
		} catch (e) {
			error = apiError(e);
		} finally {
			clearTimeout(timer);
			loading = false;
			slow = false;
		}
	}
</script>

<svelte:head>
	<title>Recuperar contraseña · InflatCO</title>
</svelte:head>

<div class="flex flex-1 flex-col justify-center gap-8 py-8">
	<div class="flex flex-col items-center gap-3">
		<img src={favicon} alt="" class="size-12" />
		<p class="text-lg font-semibold tracking-tight">InflatCO</p>
	</div>

	{#if token}
		<form onsubmit={submit} class="card space-y-4 p-5">
			<div class="space-y-1">
				<h1 class="text-xl font-semibold tracking-tight">Nueva contraseña</h1>
				<p class="text-sm text-muted">Crea una contraseña de al menos 12 caracteres</p>
			</div>

			<label class="label">
				Contraseña
				<input
					type="password"
					required
					minlength="12"
					autocomplete="new-password"
					placeholder="••••••••"
					bind:value={password}
					class="input"
				/>
			</label>
			<label class="label">
				Repetir contraseña
				<input
					type="password"
					required
					minlength="12"
					autocomplete="new-password"
					placeholder="••••••••"
					bind:value={password2}
					class="input"
				/>
			</label>

			{#if error}<p class="alert alert-danger">{error}</p>{/if}
			{#if slow}<p class="text-sm text-muted">El servidor está despertando…</p>{/if}

			<button disabled={loading} class="btn btn-primary w-full">
				{loading ? 'Guardando…' : 'Guardar contraseña'}
			</button>
		</form>
	{:else if sent}
		<div class="card space-y-3 p-6 text-center">
			<h1 class="text-xl font-semibold tracking-tight">Revisa tu correo</h1>
			<p class="text-sm text-muted">
				Si el correo está registrado, te llegó un enlace para restablecer la contraseña. El enlace
				vence en 1 hora.
			</p>
		</div>
		<p class="text-center text-sm">
			<a href={resolve('/login')} class="text-muted underline underline-offset-2 hover:text-ink">
				Volver a iniciar sesión
			</a>
		</p>
	{:else}
		<form onsubmit={submit} class="card space-y-4 p-5">
			<div class="space-y-1">
				<h1 class="text-xl font-semibold tracking-tight">Recuperar contraseña</h1>
				<p class="text-sm text-muted">Te enviamos un enlace para restablecerla</p>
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

			{#if error}<p class="alert alert-danger">{error}</p>{/if}
			{#if slow}<p class="text-sm text-muted">El servidor está despertando…</p>{/if}

			<button disabled={loading} class="btn btn-primary w-full">
				{loading ? 'Enviando…' : 'Enviar enlace'}
			</button>
		</form>
		<p class="text-center text-sm">
			<a href={resolve('/login')} class="text-muted underline underline-offset-2 hover:text-ink">
				Volver a iniciar sesión
			</a>
		</p>
	{/if}
</div>
