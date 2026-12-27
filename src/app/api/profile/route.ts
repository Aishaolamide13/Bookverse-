import { query } from "@/lib/db";
import { hashPassword, requireUser, ROLES, verifyPassword, type Role } from "@/lib/auth";
import { guard, handleError, json, ApiError, optionalText, cleanText } from "@/lib/http";
import { storeFile } from "@/lib/uploads";

export const runtime = "nodejs";

export async function PATCH(req: Request) {
  try {
    const user = await guard(req, "profile", 20, 3600);
    const form = await req.formData();

    const updates: string[] = [];
    const values: unknown[] = [];
    const set = (col: string, value: unknown) => {
      values.push(value);
      updates.push(`${col} = $${values.length}`);
    };

    if (form.has("name")) set("name", cleanText(form.get("name"), 80, "Name"));
    if (form.has("pen_name")) set("pen_name", optionalText(form.get("pen_name"), 80) || null);
    if (form.has("bio")) set("bio", optionalText(form.get("bio"), 1200));
    if (form.has("city")) set("city", optionalText(form.get("city"), 80));
    if (form.has("website")) {
      const site = optionalText(form.get("website"), 200);
      if (site && !/^https?:\/\//i.test(site)) throw new ApiError("Website must start with http:// or https://");
      set("website", site);
    }
    if (form.has("roles")) {
      const raw = String(form.get("roles") || "").split(",");
      const roles = Array.from(new Set(raw.filter((r): r is Role => (ROLES as readonly string[]).includes(r))));
      if (!roles.length) throw new ApiError("Keep at least one role.");
      set("roles", roles);
      if (form.has("primary_role")) {
        const primary = String(form.get("primary_role"));
        if (roles.includes(primary as Role)) set("primary_role", primary);
      }
    }

    const avatar = form.get("avatar");
    if (avatar instanceof File && avatar.size > 0) {
      const file = await storeFile({ file: avatar, ownerId: user.id, kind: "avatar" });
      if (file) set("avatar_file_id", file.id);
    }

    const newPassword = form.get("new_password");
    if (typeof newPassword === "string" && newPassword.length > 0) {
      if (newPassword.length < 8) throw new ApiError("The new password must be at least 8 characters.");
      const current = String(form.get("current_password") || "");
      const rows = await query<{ password_hash: string }>("select password_hash from users where id = $1", [user.id]);
      if (!rows[0] || !(await verifyPassword(current, rows[0].password_hash))) {
        throw new ApiError("Your current password is not correct.");
      }
      set("password_hash", await hashPassword(newPassword));
    }

    if (!updates.length) throw new ApiError("Nothing to update.");
    values.push(user.id);
    await query(`update users set ${updates.join(", ")} where id = $${values.length}`, values);
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}

export async function GET() {
  try {
    const user = await requireUser();
    return json({ ok: true, user });
  } catch (error) {
    return handleError(error);
  }
}
