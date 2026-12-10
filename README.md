This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Repository layout

- `frontend/` contains the public site and its Next.js configuration. From this directory on Windows, run `npm.cmd ci`, then `npm.cmd run dev`. Use `node node_modules/typescript/bin/tsc --noEmit --incremental false`, `npm.cmd run lint` and `npm.cmd run build` for verification.
- `backend/` contains the Part 2 NestJS API, Prisma schema and local PostgreSQL compose file.
- `docs/` contains specifications, decisions and standalone HTML wireframes. Open `docs/wireframes/index.html` directly to browse them.

### Run the local API on Windows

Use the Node version in `backend/package.json`. From the repository root:

```powershell
cd backend
npm.cmd ci
Copy-Item .env.example .env
```

On first setup, replace the password placeholder in both lines of the ignored `.env` with the same local-only value (URL-encode it in DATABASE_URL if necessary). Keep the loopback host, port and database name for the integration tests. Then run from `backend/`:

```powershell
docker compose -p tpr_phase2b up -d --wait
npm.cmd run build
npm.cmd run db:migrate:deploy
npm.cmd run db:seed
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run test:e2e
npm.cmd run start:prod
```

With the example port, request `http://127.0.0.1:3100/health` for liveness and `http://127.0.0.1:3100/health/ready` for database readiness. The end-to-end suite creates and removes a uniquely named database on local Compose Postgres. It fails if that server is unreachable. Use `npm.cmd run start:dev` for watch mode after initial generation. To stop Postgres and keep the local data, run `docker compose -p tpr_phase2b stop`.

## Getting Started

From `frontend/`, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `frontend/src/app/page.tsx`. The page auto-updates as you edit the file.

The frontend bundles Inter, Playfair Display and JetBrains Mono from its npm lockfile. From `frontend/`, run `npm.cmd run build` followed by `npm.cmd run test:smoke` to check every public route using local Chromium. See [local verification and setup](docs/STATUS.md).

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
