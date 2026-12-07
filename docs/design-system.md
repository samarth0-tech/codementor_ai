# CodeMentor AI — Design System (Slate + Indigo)

## 1. Design Philosophy

CodeMentor AI uses a lightweight, developer-focused **Slate + Indigo** design system inspired by Linear, GitHub, and modern coding platforms:

- **Light theme by default**, with **Dark** and **System** theme preferences.
- Neutral slate surfaces with thin `1px` borders and minimal shadows.
- Single indigo accent (`#4F46E5` light / `#818CF8` dark) for active states, primary actions, and focus rings.
- System font stacks (`--font-sans` and `--font-mono`) so zero webfont network requests are needed.
- Respects `prefers-reduced-motion: reduce`.

---

## 2. Color Palette & CSS Variables

All semantic tokens are defined centrally in `apps/web/src/app/globals.css` and mapped into Tailwind CSS 4 via `@theme inline`.

### Light Theme (Default)

| Token               | Hex       | Usage                                        |
| :------------------ | :-------- | :------------------------------------------- |
| `--bg-app`          | `#F8FAFC` | Application canvas background                |
| `--bg-sidebar`      | `#FFFFFF` | Persistent vertical sidebar surface          |
| `--bg-card`         | `#FFFFFF` | Card, table, and topbar surface              |
| `--bg-muted`        | `#F1F5F9` | Muted controls, table headers, skeleton base |
| `--bg-active-nav`   | `#EEF2FF` | Active sidebar item background               |
| `--accent-primary`  | `#4F46E5` | Primary CTA, focus rings, active indicators  |
| `--accent-hover`    | `#4338CA` | Primary button hover state                   |
| `--accent-nav-text` | `#4338CA` | Active sidebar item label                    |
| `--text-primary`    | `#0F172A` | Primary headings and body copy               |
| `--text-secondary`  | `#64748B` | Secondary labels, metadata, inactive icons   |
| `--border-subtle`   | `#E2E8F0` | Card, sidebar, table, and input borders      |

### Dark Theme (`.dark`)

| Token               | Hex       | Usage                                      |
| :------------------ | :-------- | :----------------------------------------- |
| `--bg-app`          | `#0F172A` | Application canvas background              |
| `--bg-sidebar`      | `#111827` | Persistent vertical sidebar surface        |
| `--bg-card`         | `#1E293B` | Card, table, and topbar surface            |
| `--bg-muted`        | `#1E293B` | Muted controls and skeleton base           |
| `--bg-active-nav`   | `#312E81` | Active sidebar item background             |
| `--accent-primary`  | `#818CF8` | Primary accent highlights and focus rings  |
| `--accent-btn-bg`   | `#4F46E5` | Primary button background                  |
| `--accent-nav-text` | `#E0E7FF` | Active sidebar item label                  |
| `--text-primary`    | `#F1F5F9` | Primary headings and body copy             |
| `--text-secondary`  | `#94A3B8` | Secondary labels, metadata, inactive icons |
| `--border-subtle`   | `#334155` | Card, sidebar, table, and input borders    |

### Semantic & Difficulty Colors

| Semantic Role              | Light Hex | Dark Hex  | Usage                                                   |
| :------------------------- | :-------- | :-------- | :------------------------------------------------------ |
| Success / Accepted / Easy  | `#16A34A` | `#4ADE80` | Accepted verdicts, completed milestones, Easy badge     |
| Warning / Pending / Medium | `#D97706` | `#FBBF24` | Wrong Answer, Time Limit, Draft status, Medium badge    |
| Error / Failed / Hard      | `#DC2626` | `#F87171` | Runtime/Compile errors, destructive actions, Hard badge |
| Info                       | `#2563EB` | `#60A5FA` | Informational banners and telemetry                     |

Difficulty badges (`DifficultyBadge`) use subtle tinted backgrounds with `1px` borders rather than saturated pills.

---

## 3. Theme Implementation (Zero Flash / Zero Hydration Mismatch)

1. `apps/web/src/app/layout.tsx` includes `<meta name="color-scheme" content="light dark" />` and an inline pre-hydration script in `<head>` that reads `localStorage.getItem("cm-theme")` and sets `.dark` and `document.documentElement.style.colorScheme` before first paint.
2. `ThemeProvider` (`apps/web/src/components/theme-provider.tsx`) manages `"light" | "dark" | "system"` state, listens to `window.matchMedia("(prefers-color-scheme: dark)")` `change` events, and exposes `useTheme()`.
3. **Monaco Editor Synchronization**: `apps/web/src/app/problems/[slug]/code-editor.tsx` reads `useTheme().resolvedTheme` and switches Monaco between `"vs-dark"` and `"light"` automatically.
