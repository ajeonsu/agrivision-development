import type { UserRole } from "@/types/database";

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: "Owner / Super Admin",
  staff: "Staff",
  business_management: "Business Management",
};

export function canManageRecords(role: UserRole): boolean {
  return role === "super_admin" || role === "staff";
}

export function canManageUsers(role: UserRole): boolean {
  return role === "super_admin";
}
