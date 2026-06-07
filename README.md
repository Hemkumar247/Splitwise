# SplitFlow

SplitFlow is a production-ready expense splitting app built with Next.js 15, TypeScript, Tailwind CSS, Framer Motion, shadcn-style UI primitives, and Supabase.

It uses secure Expense IDs instead of phone numbers, supports direct and group expenses, stores bills in Supabase Storage, and calculates clean settlement suggestions from real balances.

## Features

- Email and password authentication with Supabase Auth
- Auto-generated unique Expense IDs like `EXP_83FK29`
- Friends workflow using Expense IDs
- Group creation and member invites using Expense IDs
- Expense creation with equal, percentage, and exact split modes
- Bill uploads to a private Supabase Storage bucket
- Balance tracking and settlement recording
- Dark and light mode with glassmorphism UI
- Server actions for mutations and optimistic UI for key workflows
- Full Supabase SQL migration with RLS and storage policies

## Tech stack

- Next.js 15
- React 19
- TypeScript
- Tailwind CSS 4
- Framer Motion
- Supabase Auth, Postgres, and Storage

## Project structure

```text
src/
  app/
    (auth)/           public auth routes
    (app)/            protected application routes
    actions/          server actions
  components/         UI, forms, layout, and page sections
  lib/                Supabase helpers, formatters, validation, data loaders
  types/              app-facing TypeScript types
supabase/
  migrations/         schema, RLS, helper functions, and storage policies
```

## Environment variables

Create `.env.local` with:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

An `.env.example` file is included.

## Supabase setup

1. Create a Supabase project.
2. Apply the SQL migration in [supabase/migrations/20260607043000_splitflow_schema.sql](/C:/Users/Hem Kumar/Downloads/splitwise/supabase/migrations/20260607043000_splitflow_schema.sql:1).
3. Confirm email/password auth is enabled in Supabase Auth.
4. Add the environment variables to `.env.local`.

The migration creates:

- `profiles`
- `friendships`
- `groups`
- `group_members`
- `expenses`
- `expense_splits`
- `settlements`
- `expense-bills` storage bucket
- RLS policies for database and storage access
- Trigger-based profile creation and Expense ID generation

## Local development

```bash
npm install
npm run dev
```

Useful checks:

```bash
npm run lint
npm run typecheck
npm run build
```

## Notes

- The app expects the profile trigger to be present before new users sign up.
- Bills are uploaded through server actions and stored under the related expense ID path.
- Settlement suggestions are computed from the net ledger built from expenses and recorded settlements.
