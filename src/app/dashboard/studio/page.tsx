import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import type { DesignData } from "@/lib/studio";
import { DesignThumb } from "@/components/DesignView";
import { Icon } from "@/components/Icon";
import { relativeTime } from "@/lib/money";
import { StudioLauncher } from "./StudioLauncher";
import { DesignActions } from "./DesignActions";

export const metadata = { title: "Creative Studio" };
export const dynamic = "force-dynamic";

export default async function StudioPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const rows = await query<{ id: string; title: string; template: string; data: DesignData; updated_at: string }>(
    "select id, title, template, data, updated_at from designs where user_id = $1 order by updated_at desc limit 40",
    [user.id],
  ).catch(() => []);

  return (
    <>
      <div className="main-head">
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>BookVerse Creative</div>
          <h1>Creative Studio</h1>
          <p className="muted" style={{ marginTop: 6 }}>Cover art, launch posters, quote tiles and ads. A real editor, not a mockup.</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Link href="/dashboard/studio/planner" className="btn btn-ghost btn-sm"><Icon name="calendar" size={14} /> Marketing planner</Link>
        </div>
      </div>

      {rows.length > 0 && (
        <section style={{ marginBottom: 30 }}>
          <div className="spread" style={{ marginBottom: 12 }}>
            <h2 style={{ fontSize: 23 }}>Your designs</h2>
            <span className="tiny muted">{rows.length} saved</span>
          </div>
          <div className="grid grid-4" style={{ gap: 14 }}>
            {rows.map((design) => {
              const data = typeof design.data === "string" ? (JSON.parse(design.data) as DesignData) : design.data;
              return (
                <div key={design.id} className="card card-hover" style={{ padding: 10 }}>
                  <Link href={`/dashboard/studio/${design.id}`} style={{ display: "block" }}>
                    <DesignThumb data={data} rounded={8} />
                  </Link>
                  <div className="spread" style={{ marginTop: 8, alignItems: "flex-start", gap: 6 }}>
                    <div style={{ minWidth: 0 }}>
                      <Link href={`/dashboard/studio/${design.id}`} style={{ fontSize: 12.5, fontWeight: 600, display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{design.title}</Link>
                      <div className="tiny muted">{relativeTime(design.updated_at)}</div>
                    </div>
                    <DesignActions id={design.id} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <StudioLauncher />

      <div className="grid grid-3" style={{ gap: 14, marginTop: 30 }}>
        <div className="card card-pad">
          <Icon name="image" size={20} style={{ color: "var(--clay)" }} />
          <h3 style={{ fontSize: 19, marginTop: 8 }}>Export that fits the place</h3>
          <p className="small muted" style={{ marginTop: 5 }}>PNG and JPG at 2× for Instagram, WhatsApp and X. PDF for flyers and print proofs.</p>
        </div>
        <div className="card card-pad">
          <Icon name="arrow" size={20} style={{ color: "var(--clay)" }} />
          <h3 style={{ fontSize: 19, marginTop: 8 }}>Canva, honestly</h3>
          <p className="small muted" style={{ marginTop: 5 }}>No Canva account is connected. Export a PNG and open Canva yourself when you need it. We never show a fake link.</p>
        </div>
        <div className="card card-pad">
          <Icon name="shield" size={20} style={{ color: "var(--clay)" }} />
          <h3 style={{ fontSize: 19, marginTop: 8 }}>Your images stay yours</h3>
          <p className="small muted" style={{ marginTop: 5 }}>Uploads go to private storage and are only served to your signed-in account. Keep the rights to everything you add.</p>
        </div>
      </div>
    </>
  );
}
