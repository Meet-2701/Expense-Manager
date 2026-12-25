# Khata (Expense Manager)

Personal expense ledger for tracking money going out (`give`) and coming in (`get`) in ₹ INR (IST), organized by month and custom groups. Built with Next.js 16 App Router, Neon Postgres, Prisma 7, Tailwind CSS v4, and Recharts.

## Folder Structure

```text
.
├── src/
│   ├── app/              # Next.js App Router pages, layouts, actions, and API routes
│   ├── components/       # Shared UI components and primitives
│   ├── lib/              # Auth, database, validation, formatting, and ledger logic
│   └── proxy.ts          # Edge-safe request auth gate
├── prisma/               # Prisma schema, migrations, and seed script
├── docs/
│   ├── adr/              # Architecture Decision Records
│   ├── DESIGN.md         # Visual direction and design tokens
│   └── GLOSSARY.md       # Domain vocabulary
├── public/               # Static assets and app icons
├── scripts/              # Utility and end-to-end verification scripts
├── .agents/              # Canonical project AI skills
├── .scratch/             # Project plan, map, and tickets
├── eslint.config.mjs     # ESLint flat config
├── neon.ts               # Neon config
├── next.config.ts        # Next.js config
├── postcss.config.mjs    # PostCSS / Tailwind config
├── prisma.config.ts      # Prisma CLI config
└── tsconfig.json         # TypeScript config
```

## Getting Started

1. Install dependencies (automatically runs `prisma generate`):

   ```bash
   npm install
   ```

2. Copy environment variables and fill in your values:

   ```bash
   cp .env.example .env.local
   ```

3. Apply database migrations and seed preset categories/sample data:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production application |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint across the repository |
| `npm run typecheck` | Type-check with TypeScript (`tsc --noEmit`) |
| `npm run db:migrate` | Run Prisma migrations in development |
| `npm run db:deploy` | Apply pending Prisma migrations |
| `npm run db:seed` | Seed the database with preset categories and demo rows |
| `npm run db:studio` | Open Prisma Studio |
| `npm run passcode:hash` | Generate a scrypt passcode hash and `AUTH_SECRET` |

## Documentation

- [Design System](docs/DESIGN.md)
- [Glossary](docs/GLOSSARY.md)
- [Architecture Decision Records](docs/adr/)
