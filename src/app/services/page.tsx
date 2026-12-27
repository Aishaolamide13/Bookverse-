import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { SectionHead, EmptyState } from "@/components/Ui";
import { Icon } from "@/components/Icon";
import { Avatar } from "@/components/Ui";
import { listServices } from "@/lib/catalog";
import { SERVICE_CATEGORIES } from "@/lib/constants";
import { formatMoney } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Book services marketplace" };

export default async function ServicesPage({ searchParams }: { searchParams: Promise<{ category?: string; q?: string }> }) {
  const sp = await searchParams;
  let services: Awaited<ReturnType<typeof listServices>> = [];
  try {
    services = await listServices({ category: sp.category, q: sp.q });
  } catch {
    services = [];
  }

  return (
    <>
      <SiteHeader />
      <main className="page" style={{ padding: "44px 0 80px" }}>
        <SectionHead
          eyebrow="The marketplace"
          title="The hands behind a beautiful book."
          body="Editors, cover designers, proofreaders, formatters, illustrators and promoters. Send a brief, agree a scope, work in one thread."
          action={<Link href="/register?role=editor" className="btn btn-ghost">Offer your craft</Link>}
        />

        <form className="card card-pad" method="get" action="/services" style={{ marginBottom: 24 }}>
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr auto", gap: 12, alignItems: "end" }}>
            <div className="field">
              <label className="label" htmlFor="q">Search</label>
              <input id="q" name="q" defaultValue={sp.q ?? ""} className="input" placeholder="Cover design, proofread…" />
            </div>
            <div className="field">
              <label className="label" htmlFor="category">Category</label>
              <select id="category" name="category" defaultValue={sp.category ?? ""} className="select">
                <option value="">All categories</option>
                {SERVICE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <button className="btn" type="submit">Find a professional</button>
          </div>
          <div className="row wrap" style={{ gap: 7, marginTop: 14 }}>
            {SERVICE_CATEGORIES.slice(0, 7).map((c) => (
              <Link key={c} href={`/services?category=${encodeURIComponent(c)}`} className={`tag ${sp.category === c ? "" : "tag-plain"}`}>{c}</Link>
            ))}
          </div>
        </form>

        {services.length === 0 ? (
          <EmptyState
            title="No listings here yet."
            body="BookVerse professionals are setting up their desks. Check back soon, or create the first listing for your craft."
            action={<Link href="/dashboard/marketplace" className="btn">Offer a service</Link>}
            mood="think"
          />
        ) : (
          <div className="grid grid-3" style={{ gap: 18 }}>
            {services.map((service) => (
              <Link key={service.id} href={`/services/${service.id}`} className="card card-lg card-hover stack" style={{ gap: 12 }}>
                <div className="spread" style={{ alignItems: "flex-start" }}>
                  <div className="row" style={{ gap: 9 }}>
                    <Avatar name={service.provider_name} size={42} src={service.avatar_file_id ? `/api/files/${service.avatar_file_id}` : null} />
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 600 }}>{service.provider_name}</div>
                      <div className="tiny muted" style={{ textTransform: "capitalize" }}>{service.persona}</div>
                    </div>
                  </div>
                  <span className="tag" style={{ fontSize: 10.5 }}>{service.category}</span>
                </div>
                <h2 style={{ fontSize: 23 }}>{service.title}</h2>
                <p className="small muted" style={{ display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{service.description}</p>
                <div className="spread" style={{ marginTop: "auto", borderTop: "1px solid var(--line)", paddingTop: 12 }}>
                  <div>
                    <div className="serif" style={{ fontSize: 22 }}>{formatMoney(service.price_kobo)}</div>
                    <div className="tiny muted">{service.delivery_days} days delivery</div>
                  </div>
                  <span className="btn btn-sm btn-ghost">View & brief <Icon name="arrow" size={13} /></span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
