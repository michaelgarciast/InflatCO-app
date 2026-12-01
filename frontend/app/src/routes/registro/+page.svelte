<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import favicon from '#lib/assets/favicon.svg';
	import { api, ApiError } from '#lib/api.ts';

	let email = $state('');
	let password = $state('');
	let password2 = $state('');
	let error = $state('');
	let loading = $state(false);
	let slow = $state(false);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (password !== password2) {
			error = 'Las contraseñas no coinciden';
			return;
		}
		loading = true;
		error = '';
		const timer = setTimeout(() => (slow = true), 5000);
		try {
			await api('/auth/sign-up', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email, password })
			});
			await invalidateAll();
			await goto(resolve('/'));
		} catch (e) {
			error =
				e instanceof ApiError && e.status === 429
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
	<title>Crear cuenta · InflatCO</title>
</svelte:head>

<div class="flex flex-1 flex-col justify-center gap-8 py-8">
	<div class="flex flex-col items-center gap-3">
		<img src={favicon} alt="" class="size-12" />
		<p class="text-lg font-semibold tracking-tight">InflatCO</p>
	</div>

	<form onsubmit={submit} class="card space-y-4 p-5">
		<div class="space-y-1">
			<h1 class="text-xl font-semibold tracking-tight">Crear cuenta</h1>
			<p class="text-sm text-muted">Empieza a rastrear la inflación de tu canasta</p>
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
			<span class="flex items-baseline justify-between">
				Contraseña
				<span class="text-xs font-normal text-muted">mínimo 12 caracteres</span>
			</span>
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
			{loading ? 'Creando cuenta…' : 'Crear cuenta'}
		</button>
	</form>

	<p class="text-center text-sm text-muted">
		¿Ya tienes cuenta?
		<a href={resolve('/login')} class="font-medium text-ink underline underline-offset-2">
			Inicia sesión
		</a>
	</p>
</div>
