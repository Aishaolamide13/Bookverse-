export const ROLES = [
  "author",
  "reader",
  "editor",
  "reviewer",
  "publisher",
  "designer",
  "promoter",
] as const;

export type Role = (typeof ROLES)[number];

export type User = {
  id: string;
  email: string;
  name: string;
  pen_name: string | null;
  slug: string;
  bio: string;
  roles: Role[];
  primary_role: Role;
  avatar_file_id: string | null;
  city: string;
  website: string;
  email_verified?: boolean;
  is_admin?: boolean;
  mimo_prefs?: Record<string, unknown>;
  created_at: string;
};

export const hasRole = (user: Pick<User, "roles" | "primary_role">, role: Role) =>
  user.roles?.includes(role) || user.primary_role === role;

export function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 60) || "member"
  );
}
