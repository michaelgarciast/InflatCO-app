# InflatCO

Aplicación para el seguimiento de precios de compras de mercado en Colombia. A partir de la fotografía de una factura, extrae sus datos con IA, los normaliza contra el catálogo de productos del usuario y mide, compra a compra, la variación de precio de cada producto: si **subió, bajó o se mantuvo**.

## Características

- **Escaneo de facturas con IA** — Gemini interpreta la foto del tiquete (hasta 2 imágenes) y extrae cada línea de producto.
- **Revisión humana obligatoria** — cada producto se confirma de forma individual antes de cerrar la factura; solo las facturas confirmadas alimentan el historial y los reportes.
- **Comparación normalizada** — los precios se comparan por unidad base ($/g, $/ml, $/und), no por empaque, para que presentaciones distintas sean comparables.
- **Reportes** — producto más barato por tienda, gasto por mes y por tipo de tienda, e historial de precios por producto.
- **Multiusuario** — modelo de datos con aislamiento estricto por usuario desde el inicio.
- **Mobile-first** — interfaz pensada para tomar la foto desde el celular.

## Arquitectura

```
Navegador / celular
      │  mismo origen (*.workers.dev): SPA + /api/*
      ▼
Cloudflare Workers ──┬─ assets estáticos (SvelteKit, ssr = false)
                     └─ proxy /api/* (X-Proxy-Secret) ──► NestJS en Render
                                                              │
                                    ┌─────────────────────────┼──────────────────────┐
                                    ▼                         ▼                      ▼
                              Neon Postgres          Neon Object Storage        Gemini API
                              (datos + sesiones)     (fotos de facturas)
```

- El navegador **nunca** llama a la API directamente: el proxy de SvelteKit reenvía la petición con la cookie de sesión y agrega `X-Proxy-Secret` y `X-Client-IP`. Así la cookie es del mismo sitio (`SameSite=Lax`) y no hace falta CORS.
- Toda la lógica de negocio vive en el backend: el frontend solo muestra datos y hace de proxy.
- Auth con email + contraseña y cookie de sesión `__Host-session` (httpOnly).

## Estructura del repositorio

```
InflatCO-app/
├── backend/    API REST en NestJS 12 + Drizzle ORM + Neon
├── frontend/   App web en SvelteKit 3 + Svelte 5 + Tailwind (en frontend/app)
├── .github/    CI (lint, tipos, tests y build de ambos lados)
└── .husky/     Hooks de Git (pre-commit: lint + tipos, commit-msg: commitlint)
```

Documentación detallada:

- **API**: endpoints, respuestas, errores, variables de entorno y despliegue → [`backend/README.md`](backend/README.md)
- **Frontend**: plan vivo por fases → `frontend/.devin/workflows/plan-frontend.md` (local, `.devin/` está ignorado)

## Puesta en marcha

**Requisito:** Docker Desktop. No hay toolchain (Bun/Node) en el host: todo corre en contenedores vía `./dev.sh` y `./run.sh`.

### 1. Backend

```bash
cd backend
cp .env.example .env   # completar con `neon env pull` + claves de Gemini y PROXY_SECRET
./run.sh bun run db:migrate
./run.sh bun run user:create tu@email.com
./dev.sh               # http://localhost:3000
```

### 2. Frontend

```bash
cd frontend
cp app/.env.example app/.env   # API_URL=http://backend-dev:3000, mismo PROXY_SECRET
./dev.sh                      # http://localhost:5173
```

Abrir `http://localhost:5173` en **Chrome o Firefox** (aceptan la cookie `Secure` en `localhost`).

## Comandos

Todo dentro de Docker. Usa siempre **Bun**, nunca `npm`/`yarn`/`pnpm`.

| Lado | Comando | Qué hace |
|---|---|---|
| Backend | `cd backend && ./dev.sh` | Servidor con hot reload en `:3000` |
| Backend | `./run.sh bun run test` | Tests unitarios (Vitest) |
| Backend | `./run.sh bun run test:e2e` | Tests e2e (contra la DB real de Neon) |
| Backend | `./run.sh bun run lint` / `bunx tsc --noEmit` | Lint (oxlint) y tipos |
| Backend | `./run.sh bun run db:generate` / `db:migrate` | Migraciones con Drizzle |
| Frontend | `cd frontend && ./dev.sh` | Dev server en `:5173` |
| Frontend | `./run.sh bun run check` | `svelte-check` + tipos |
| Frontend | `./run.sh bun run lint` / `bun run test` | Prettier + ESLint / Vitest |
| Frontend | `./run.sh bun run build` | Build de producción (Workers) |

## Stack

| Pieza | Elección |
|---|---|
| Backend | NestJS 12 (ESM), TypeScript 6, Express, Bun |
| Base de datos | Neon Postgres 18 + Drizzle ORM |
| Archivos | Neon Object Storage (S3, bucket privado) |
| IA | `@nestjs/ai` + `@ai-sdk/google` (`gemini-3.5-flash-lite`) |
| Auth | `@nestjs/authentication`, sesiones en Postgres, cookie `__Host-session` |
| Frontend | SvelteKit 3 + Svelte 5 (runes), TypeScript, Tailwind CSS 4 |
| Hosting | Cloudflare Workers (Static Assets + proxy) |
| Deploy API | Render (Docker) |
| Validación | Zod 4 (`StandardSchemaValidationPipe`) |
| Tests | Vitest + Supertest; e2e con `FakeModel` e `InMemoryDisk` |
| Calidad | oxlint / ESLint, Prettier, Husky + commitlint, CI en GitHub Actions |

## Git y CI

- `main` siempre estable: todo cambio entra por **Pull Request** con *Squash and merge*.
- Ramas cortas: `feat/…`, `fix/…`, `chore/…`, `docs/…` con descripción corta en kebab-case. Backend y frontend van en ramas separadas.
- Commits con [Conventional Commits](https://www.conventionalcommits.org/) en español, imperativo y minúsculas: `feat(reportes): comparar precios, historial, mas barato y gasto`.
- Hooks Husky (en Docker): `pre-commit` corre lint + tipos del lado con cambios; `commit-msg` corre commitlint.
- CI en PRs y pushes a `main`: install, lint, tipos, tests unitarios y build de cada lado. Los tests e2e no corren en CI (usan la DB real de Neon) y se ejecutan en local.

## Decisiones técnicas

- **Monorepo con dos lados independientes** (`backend/` y `frontend/`): ramas, PRs y despliegues separados; un cambio que toca ambos se divide en dos PRs (primero el contrato del API).
- **Sin toolchain en el host**: todo corre en Docker con Bun (`./dev.sh`, `./run.sh`). Las dependencias viven en volúmenes de Docker; `bunfig.toml` fija `minimumReleaseAge = 604800` para bloquear paquetes publicados hace menos de 7 días.
- **SPA con proxy, no SSR**: `ssr = false` en SvelteKit; el navegador solo habla con `/api/*` del mismo origen. El proxy reenvía el body en stream, solo la cookie `__Host-session` y `Content-Type`, y agrega `X-Proxy-Secret` + `X-Client-IP`. La URL destino se valida contra `API_URL` (anti-SSRF) y nunca se aceptan hosts del cliente.
- **Secretos solo en el servidor**: `API_URL` y `PROXY_SECRET` viven en `$app/env/private` del Worker y en el `.env` de Render; nunca llegan al navegador.
- **Auth por cookie de sesión**: `__Host-session` httpOnly + `SameSite=Lax`; las sesiones viven en Postgres y el frontend nunca toca la cookie. CSRF cubierto por el origen mismo + verificación de origen de SvelteKit.
- **Toda la lógica en el backend**: el frontend no valida ni calcula nada de negocio; estados, tendencias y precios por unidad base los decide la API.
- **IA con validación humana**: Gemini extrae con un schema laxo (`geminiExtractionSchema`, porque el `responseSchema` de Gemini rechaza bounds numéricos) y la salida se valida después con el schema estricto. Ninguna factura alimenta reportes sin confirmación producto por producto.
- **Precios normalizados por unidad base** ($/g, $/ml, $/und con 4 decimales) para comparar empaques de distinto tamaño.
- **Colombia only**: montos como enteros COP, `purchased_at` como `date` y "hoy" calculado en `America/Bogota` (un `timestamptz` corría el día).
- **Aislamiento multiusuario**: toda tabla tiene `user_id`, todo service recibe `userId` y un recurso ajeno devuelve 404 (no 403). Cada endpoint nuevo requiere su test de aislamiento.
- **Validación con Zod 4** vía `StandardSchemaValidationPipe`; mensajes al cliente en español, identificadores en inglés.
- **E2E contra la DB real de Neon** con dobles en los bordes (`FakeModel` para Gemini, `InMemoryDisk` para S3): no llaman a servicios externos, por eso no corren en CI.

## Licencia

Privado — todos los derechos reservados.
