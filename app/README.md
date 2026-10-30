# Dead Drop application

Supported Sites Vinext starter, React UI, request-scoped Worker routes, and local D1. See the repository README and `../docs/IMPLEMENTATION.md` for scope and verification.

Requires Node >=22.13. From this directory:

```sh
npm ci
npm run db:generate  # only when intentionally changing db/schema.ts
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_talented_roulette.sql
npm start -- --port 8787
```

Apply the initial migration once to a fresh local database. It creates tables and must not be replayed. Subsequent schema changes need new append-only migrations. Local D1 state is ignored at `.wrangler/state`; build and preview use this same storage. Hosted D1 is separate. Do not delete local state if you want room/session recovery.

`npm run dev -- --port 5173` runs the development server after initialization. `npm start` serves the built version; rebuild and restart it after source changes.

`npm test` runs deterministic rules tests. With the server on port 8787, `npm run test:http` runs independent automated HTTP clients, waits for real phase deadlines, and exercises two- and eight-seat rooms. It creates test rooms that expire normally. These clients are test infrastructure, never player substitutes in the game.

No API key or environment secret is needed. Guest identity uses a random HttpOnly cookie, secure over HTTPS and HTTP-compatible on local loopback. Set `TEST_URL` only to change the HTTP test origin. The local-only implementation is not registered or deployed as a Site.
