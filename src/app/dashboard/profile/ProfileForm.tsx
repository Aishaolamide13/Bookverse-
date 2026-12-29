"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ROLES, type User } from "@/lib/roles";
import { ROLE_INFO } from "@/lib/constants";
import { Icon } from "@/components/Icon";

export function ProfileForm({ user }: { user: User }) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [penName, setPenName] = useState(user.pen_name ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [city, setCity] = useState(user.city ?? "");
  const [website, setWebsite] = useState(user.website ?? "");
  const [roles, setRoles] = useState<string[]>(user.roles ?? [user.primary_role]);
  const [primary, setPrimary] = useState<User["primary_role"]>(user.primary_role);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [preview, setPreview] = useState(user.avatar_file_id ? `/api/files/${user.avatar_file_id}` : null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function toggleRole(role: string) {
    setRoles((current) => {
      if (current.includes(role)) {
        if (current.length === 1) return current;
        const next = current.filter((r) => r !== role);
        if (primary === role) setPrimary(next[0] as User["primary_role"]);
        return next;
      }
      return [...current, role];
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setOk("");
    try {
      const form = new FormData();
      form.set("name", name);
      form.set("pen_name", penName);
      form.set("bio", bio);
      form.set("city", city);
      form.set("website", website);
      form.set("roles", roles.join(","));
      form.set("primary_role", primary);
      if (avatar) form.set("avatar", avatar);
      if (newPassword) {
        form.set("current_password", currentPassword);
        form.set("new_password", newPassword);
      }
      const res = await fetch("/api/profile", { method: "PATCH", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save your profile.");
      setOk("Profile saved.");
      setCurrentPassword("");
      setNewPassword("");
      setAvatar(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your profile.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid" style={{ gridTemplateColumns: "minmax(0,1.3fr) minmax(280px,0.7fr)", gap: 18, alignItems: "start" }}>
      <div className="stack" style={{ gap: 18 }}>
        <div className="card card-pad stack" style={{ gap: 14 }}>
          <h2 style={{ fontSize: 22 }}>Public profile</h2>
          <div className="grid grid-2" style={{ gap: 14 }}>
            <div className="field">
              <label className="label" htmlFor="name">Full name</label>
              <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
            </div>
            <div className="field">
              <label className="label" htmlFor="pen">Pen name <span className="muted">(shown on books)</span></label>
              <input id="pen" className="input" value={penName} onChange={(e) => setPenName(e.target.value)} maxLength={80} placeholder="Optional" />
            </div>
          </div>
          <div className="field">
            <label className="label" htmlFor="bio">Short bio</label>
            <textarea id="bio" className="textarea" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={1200} placeholder="What do you write, edit or design? Keep it human." />
            <span className="hint">{bio.length} / 1200</span>
          </div>
          <div className="grid grid-2" style={{ gap: 14 }}>
            <div className="field">
              <label className="label" htmlFor="city">City</label>
              <input id="city" className="input" value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} placeholder="Your city" />
            </div>
            <div className="field">
              <label className="label" htmlFor="site">Website</label>
              <input id="site" className="input" value={website} onChange={(e) => setWebsite(e.target.value)} maxLength={200} placeholder="https://" />
            </div>
          </div>
        </div>

        <div className="card card-pad stack" style={{ gap: 12 }}>
          <h2 style={{ fontSize: 22 }}>Roles</h2>
          <p className="hint">Add every hat you wear. Your primary role shapes the dashboard focus.</p>
          <div className="row wrap" style={{ gap: 7 }}>
            {ROLES.map((role) => {
              const active = roles.includes(role);
              return (
                <button key={role} type="button" className="tag" aria-pressed={active} onClick={() => toggleRole(role)}
                  style={{ cursor: "pointer", background: active ? "#3b2a1e" : "#f1e5d3", color: active ? "#fbf4e7" : "#6b4f37", borderColor: active ? "#3b2a1e" : "#e6d6bf" }}>
                  {ROLE_INFO[role]?.emoji} {ROLE_INFO[role]?.label ?? role}
                </button>
              );
            })}
          </div>
          <div className="field" style={{ maxWidth: 280 }}>
            <label className="label" htmlFor="primary">Primary role</label>
            <select id="primary" className="select" value={primary} onChange={(e) => setPrimary(e.target.value as User["primary_role"])}>
              {roles.map((role) => <option key={role} value={role}>{ROLE_INFO[role]?.label ?? role}</option>)}
            </select>
          </div>
        </div>

        <div className="card card-pad stack" style={{ gap: 12 }}>
          <h2 style={{ fontSize: 22 }}>Password</h2>
          <div className="grid grid-2" style={{ gap: 14 }}>
            <div className="field">
              <label className="label" htmlFor="current">Current password</label>
              <input id="current" className="input" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" />
            </div>
            <div className="field">
              <label className="label" htmlFor="new">New password</label>
              <input id="new" className="input" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" minLength={8} />
            </div>
          </div>
          <span className="hint">Leave empty to keep your password. Changing it signs out nothing; your current session stays.</span>
        </div>
      </div>

      <div className="stack" style={{ gap: 16, position: "sticky", top: 20 }}>
        <div className="card card-pad stack" style={{ gap: 12, alignItems: "center", textAlign: "center" }}>
          <span className="eyebrow" style={{ alignSelf: "flex-start" }}>Your photo</span>
          <div className="avatar" style={{ width: 110, height: 110, fontSize: 40 }}>
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Profile" />
            ) : (
              name.split(" ").slice(0, 2).map((p) => p[0]).join("")
            )}
          </div>
          <input ref={fileRef} type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            if (file.size > 5 * 1024 * 1024) { setError("Photo must be 5 MB or smaller."); return; }
            setAvatar(file);
            setPreview(URL.createObjectURL(file));
          }} />
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}><Icon name="upload" size={14} /> Change photo</button>
          <span className="hint">JPG, PNG, WebP or GIF · max 5 MB</span>
        </div>

        {error && <div className="notice notice-bad">{error}</div>}
        {ok && <div className="notice notice-good"><Icon name="check" size={15} /> {ok}</div>}
        <button className="btn btn-block btn-lg" type="submit" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
        <p className="tiny muted center">Your email ({user.email}) is never shown publicly.</p>
      </div>
    </form>
  );
}
