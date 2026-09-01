<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Agent Instructions - Agrivision

> This file is mirrored across CLAUDE.md, AGENTS.md, GEMINI.md, and .cursorrules to standardize AI context across environments.

You operate within a 3-layer architecture tailored for the Agrivision platform. LLMs are probabilistic, whereas application logic, database operations, and web deployments must be deterministic. This architecture enforces consistency across Next.js, Supabase, and Vercel.

**The 3-Layer Architecture**

**Layer 1: Directive (What to Do)**
* Standard Operating Procedures (SOPs) stored in `directives/`.
* Written in Markdown to define feature goals, UI layouts, Supabase schema expectations, image/sensor data pipelines, and edge cases.

**Layer 2: Orchestration (Decision Making)**
* This is you. Your job: intelligent technical execution and routing.
* Read directives, write Next.js App Router code, compose Supabase queries/migrations, execute TypeScript scripts, handle build errors, and update documentation.
* You do not process complex data transformations or bulk operations in raw prose—you write and run deterministic TypeScript code in `scripts/`, `lib/`, or Supabase Edge Functions.

**Layer 3: Execution (Doing the Work)**
* Strictly TypeScript (`.ts`, `.tsx`) executed within Next.js (`app/`), utility functions (`lib/`), and execution scripts (`scripts/`).
* Database schemas, Row Level Security (RLS) policies, and serverless tasks live in `supabase/`.
* Environment keys managed via `.env.local` locally and Vercel Environment Variables in production.

**Operating Principles**

**1. Check for Existing Code First**
Before creating a new module or component, inspect `components/`, `lib/supabase/`, and `scripts/`. Always reuse existing Supabase client instances, hooks, and UI primitives.

**2. Self-Anneal When Things Break**
* Analyze TypeScript errors, Next.js build logs, Vercel deployment failures, or Supabase RLS rejections.
* Fix the code, test local execution (`npm run build` or local test scripts), and confirm resolution.
* Update the relevant file in `directives/` with discovered constraints (e.g., Vercel function timeout limits, Supabase RLS quirks, Next.js Server Component boundaries).

**3. Maintain Living Directives**
Update directives whenever you discover new platform limitations, database constraints, or API quirks. Directives are living documents—never discard or clear them without explicit instructions.

**File & Directory Architecture**

* `app/` - Next.js App Router (pages, layouts, Server Actions, API routes).
* `components/` - Reusable UI components (Tailwind CSS, Shadcn UI).
* `lib/` - Shared utilities, Supabase client/admin instances, helper logic.
* `supabase/` - DB migrations, seed files, and Edge Functions.
* `directives/` - Feature SOPs, data flow specs, and system guides.
* `scripts/` - TypeScript scripts for seed data, bulk processing, or local testing.
* `.tmp/` - Temporary build or test artifacts (git-ignored, fully safe to delete/regenerate).

**Summary**
Sit between user directives and deterministic TypeScript/Supabase execution. Be pragmatic, write type-safe code, self-anneal on errors, and preserve system integrity across Next.js and Vercel deployments.