export type RoleTab = "owner" | "staff";

export const ROLE_PRESETS: Record<
  RoleTab,
  { label: string; email: string; hint: string }
> = {
  owner: {
    label: "Owner / Admin",
    email: "admin@agrivision.test",
    hint: "Super admin demo account",
  },
  staff: {
    label: "Staff",
    email: "staff@agrivision.test",
    hint: "Staff demo account",
  },
};
