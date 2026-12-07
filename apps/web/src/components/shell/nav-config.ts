import type { Role } from "@codementor/shared";

export type NavIconKey =
  | "home"
  | "code"
  | "map"
  | "mic"
  | "assessment"
  | "submissions"
  | "bell"
  | "settings"
  | "shield"
  | "problemsAdmin"
  | "filePlus"
  | "users";

export interface NavItemConfig {
  id: string;
  label: string;
  href: string;
  icon: NavIconKey;
  /** Match exact path or prefix */
  exact?: boolean;
}

export interface NavGroupConfig {
  id: string;
  label: string;
  items: NavItemConfig[];
  adminOnly?: boolean;
}

export const NAV_GROUPS: NavGroupConfig[] = [
  {
    id: "main",
    label: "Workspace",
    items: [
      { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: "home", exact: true },
      { id: "problems", label: "Problems", href: "/problems", icon: "code" },
      { id: "paths", label: "Learning Paths", href: "/paths", icon: "map" },
      { id: "interviews", label: "AI Interviews", href: "/interviews", icon: "mic" },
      { id: "assessments", label: "Mock OA", href: "/assessments", icon: "assessment" },
    ],
  },
  {
    id: "personal",
    label: "Personal",
    items: [
      { id: "submissions", label: "Submissions", href: "/submissions", icon: "submissions" },
      { id: "notifications", label: "Notifications", href: "/notifications", icon: "bell" },
      { id: "settings", label: "Settings", href: "/settings", icon: "settings" },
    ],
  },
  {
    id: "admin",
    label: "Administration",
    adminOnly: true,
    items: [
      {
        id: "admin-overview",
        label: "Admin Overview",
        href: "/admin",
        icon: "shield",
        exact: true,
      },
      {
        id: "admin-problems",
        label: "Manage Problems",
        href: "/admin/problems",
        icon: "problemsAdmin",
      },
      {
        id: "admin-problems-new",
        label: "New Problem",
        href: "/admin/problems/new",
        icon: "filePlus",
        exact: true,
      },
      { id: "admin-users", label: "Manage Users", href: "/admin/users", icon: "users" },
    ],
  },
];

export function getVisibleNavGroups(role: Role): NavGroupConfig[] {
  return NAV_GROUPS.filter((group) => !group.adminOnly || role === "ADMIN");
}
