# CodeMentor AI — Frontend Architecture

## 1. Layout Separation (`LayoutShell`)

The root layout (`apps/web/src/app/layout.tsx`) wraps the application in:

1. `Providers` (`QueryClientProvider` + `ThemeProvider`)
2. `LayoutShell` (Server Component reading `auth()` session and `/notifications/unread-count`)
3. `LayoutShellClient`:
   - **Public Routes** (`/`, `/login`, `/register`): Renders a minimal public header (`ThemeSwitcher`, Sign In / Get Started) and centered container.
   - **Authenticated Routes** (`/dashboard`, `/problems`, `/paths`, `/interviews`, `/submissions`, `/notifications`, `/settings`, `/admin*`): Renders `AppShell` with the persistent vertical sidebar (`224px` expanded, `64px` collapsed) and minimal top utility bar.
   - **IDE Workspace** (`/problems/[slug]`): Expands to full available width (`w-full`) inside `AppShell` with a resizable split-pane and focus mode toggle.

## 2. Reusable Component Inventory

### Shell Components (`apps/web/src/components/shell/`)

- `AppShell`: Coordinates sidebar collapse state (`localStorage`), mobile drawer, `Ctrl/Cmd + K` command palette, and live unread notification count.
- `AppSidebar`, `SidebarGroup`, `SidebarItem`: Fixed-width collapsible navigation with active route highlighting, collapsed tooltips, and independent scrolling.
- `MobileSidebar`: Accessible slide-over navigation drawer (`role="dialog"`, `aria-modal="true"`, `Escape` and backdrop dismiss).
- `Topbar`: Minimal utility bar containing sidebar toggle, `Breadcrumbs`, global search trigger, notification bell, and `UserMenu`.
- `Breadcrumbs`, `PageHeader`, `ThemeSwitcher`, `UserMenu`.

### UI Primitives (`apps/web/src/components/ui/`)

- `Button`, `ButtonLink`, `Card`, `DifficultyBadge`, `TopicTag`, `Input`, `Alert`
- `DataTable`: Reusable table with sortable columns, pagination, row selection, loading skeleton, and empty state.
- `ConfirmDialog`: Native `<dialog>` confirmation modal for destructive actions (code reset, clearing notes, archiving/deleting problems).
- `Skeleton`, `SkeletonText`, `SkeletonCard`, `SkeletonTable`, `SkeletonDashboard`, `SkeletonPatternGrid`
- `EmptyState`, `ErrorState`
- `icons.tsx`: Lightweight 1.5px stroke inline SVG icons (zero external icon library dependency).

### Global & Workspace Components

- `CommandPalette` (`apps/web/src/components/command-palette.tsx`): `Ctrl/Cmd + K` modal with keyboard navigation, role-gated admin items, and live debounced problem search (`GET /problems?q=...&limit=6`).
- `ProblemWorkspace` (`apps/web/src/app/problems/[slug]/problem-workspace.tsx`): Resizable split-pane IDE with Description, Submissions, and locally autosaved Notes tabs, plus Monaco Editor (`next/dynamic` `ssr: false`), `ResultsPanel`, and `ReviewPanel`.

## 3. Custom Hooks & State Management

- `useDebounce` & `useThrottle` (`apps/web/src/lib/hooks.ts`)
- `useDraft` (`apps/web/src/lib/use-draft.ts`): `useSyncExternalStore`-backed `localStorage` persistence for code drafts, selected language, stopwatch timer, problem notes, and local practice preferences.
- **TanStack React Query**: Configured in `Providers` with `staleTime: 30_000`, smart retry (skips 4xx errors), and optimistic mutations with rollback on `/notifications` and `/settings`.
