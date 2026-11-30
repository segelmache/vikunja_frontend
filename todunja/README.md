# Todunja (working title)

A lean, keyboard-first frontend for Vikunja. It is independent of `frontend/`
and only talks to the public `/api/v2`. Nothing in the Vikunja backend changes.

See `plans/todunja-frontend.md` (local, gitignored) for the roadmap. Status: Phase 0.

## Develop

```bash
pnpm install
# Vikunja must run with service.publicurl set (e.g. http://localhost:3456/)
VIKUNJA_OPENAPI_INPUT=http://localhost:3456/api/v2/openapi.json pnpm generate:api
VIKUNJA_URL=http://localhost:3456 pnpm dev   # http://localhost:5174, /api is proxied
pnpm typecheck && pnpm test
```

`src/api/generated` is generated; never edit it by hand.

## Deploy

Serve `dist/` and proxy `/api/` to Vikunja on the same origin: see `deploy/nginx.conf`.
For a separate origin set `VITE_API_URL` at build time and add the origin to
`cors.origins` in Vikunja's config.

## Layout

- `src/api`: generated client, HTTP/session handling, TanStack Query modules
- `src/domain`: the layer that maps Todunja concepts onto Vikunja primitives
- `src/features`: views and components
- `src/ui`: design tokens
