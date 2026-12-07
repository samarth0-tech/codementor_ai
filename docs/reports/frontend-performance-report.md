# Frontend Performance Report

**Date:** 2026-12-04  
**Build Tool:** Next.js 16.3.8 (Turbopack)

## 1. Optimization Techniques Applied

1. **Zero Font & Icon Library Overhead:** Uses system font stacks (`--font-sans`, `--font-mono`) and lightweight inline 1.5px stroke SVGs (`apps/web/src/components/ui/icons.tsx`) with zero third-party icon or chart packages added.
2. **Lazy-Loaded Monaco Editor:** `@monaco-editor/react` is loaded via `next/dynamic(..., { ssr: false })` only inside `/problems/[slug]`, keeping it out of `/dashboard`, `/problems`, `/paths`, `/interviews`, and `/admin` bundles.
3. **Server Components by Default:** `DashboardPage`, `ProblemsPage`, `PathsPage`, `SubmissionsPage`, `SettingsPage`, and `AdminOverviewPage` fetch data on the server (`serverGet`) and pass serialized initial data to interactive client components only where needed.
4. **Backend Pagination & Debounced Search:** `/problems` (`limit=15`), `/submissions` (`limit=15`), and `/admin/problems` paginate on the Express backend; search inputs debounce by `300ms` (`250ms` in `CommandPalette`), and split-pane drag resizing throttles at `16ms`.
5. **Streaming / Loading Boundaries:** `loading.tsx` skeleton loaders (`SkeletonDashboard`, `SkeletonTable`, `SkeletonPatternGrid`) prevent layout shifts during route transitions.

## 2. Measured Build Metrics

From `npm run build` (`next build` with Turbopack on Windows):

| Metric                               | Measured Result                                                    |
| :----------------------------------- | :----------------------------------------------------------------- |
| `next.config.ts` load                | `67ms`                                                             |
| Turbopack compilation                | `4.6s`                                                             |
| TypeScript check (`next build`)      | `7.4s`                                                             |
| Static/route generation (18 workers) | `740ms`                                                            |
| Total App Routes                     | `23` routes (including `/settings`, `/submissions`, `/_not-found`) |
| New npm dependencies added           | `0`                                                                |

## 3. Core Web Vitals Targets

- **Target LCP:** `<= 2.5s`
- **Target INP:** `<= 200ms`
- **Target CLS:** `<= 0.1`

_Note: Live browser Lighthouse / CrUX measurements were not executed in this terminal-only verification; the values above are design targets supported by the SSR architecture, system fonts, and skeleton dimensions._
