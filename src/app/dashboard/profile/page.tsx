import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ProfileForm } from "./ProfileForm";
import { humanDate } from "@/lib/money";
import { Avatar } from "@/components/Ui";

export const metadata = { title: "Profile & roles" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <>
      <div className="main-head">
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Your seat</div>
          <h1>Profile & roles</h1>
          <p className="muted" style={{ marginTop: 6 }}>Member since {humanDate(user.created_at)} · {user.email}</p>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <Avatar name={user.name} size={44} src={user.avatar_file_id ? `/api/files/${user.avatar_file_id}` : null} />
          <div>
            <div style={{ fontWeight: 600 }}>{user.name}</div>
            <div className="tiny muted" style={{ textTransform: "capitalize" }}>{user.primary_role}</div>
          </div>
        </div>
      </div>
      <ProfileForm user={user} />
    </>
  );
}
