# Changelog

## [Unreleased] — `feat/saas-frontend-redesign`

### Added

- Slate + Indigo design system (`globals.css`) with Light (default), Dark, and System themes (`ThemeProvider`, `ThemeSwitcher`) and zero-flash pre-hydration theme script (`layout.tsx`).
- Persistent vertical `AppSidebar` (224px / 64px collapsed), `MobileSidebar` drawer, `Topbar` with `Breadcrumbs`, `UserMenu`, and `PageHeader`.
- Global Command Palette (`Ctrl/Cmd + K`) with keyboard navigation and live debounced problem search.
- Reusable UI components: `DataTable`, `ConfirmDialog`, `EmptyState`, `ErrorState`, `Skeleton*` loaders, and inline SVG `icons.tsx`.
- New `/submissions` page backed by `GET /submissions` and `/settings` page with appearance, optimistic notification preferences, and local practice preferences.
- Custom `not-found.tsx` (404) and `error.tsx` boundaries plus `loading.tsx` skeletons.
- Documentation: `docs/design-system.md`, `docs/frontend-architecture.md`, `docs/ux-patterns.md`, `docs/reports/frontend-redesign-report.md`, `docs/reports/frontend-performance-report.md`.

### Changed

- Redesigned `/`, `/dashboard`, `/problems`, `/problems/[slug]`, `/paths`, `/notifications`, `/admin`, and `/admin/problems` to use Slate + Indigo tokens, `DataTable`, resizable split-pane IDE workspace with Monaco theme sync and local notes autosave, and optimistic React Query mutations.
