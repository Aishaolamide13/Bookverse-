import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Avatar } from "@/components/Ui";
import { Icon } from "@/components/Icon";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatMoney, humanDate } from "@/lib/money";
import { ContactProvider, ProposalForm } from "@/components/MarketplaceClients";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rows = await query<{ title: string }>("select title from service_listings where id = $1", [id]).catch(() => []);
  return { title: rows[0]?.title ?? "Service" };
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await getCurrentUser();
  const rows = await query<{
    id: string;
    title: string;
    category: string;
    description: string;
    price_kobo: number;
    delivery_days: number;
    status: string;
    provider_id: string;
    provider_name: string;
    provider_bio: string;
    provider_role: string;
    provider_city: string;
    avatar_file_id: string | null;
    created_at: string;
  }>(
    `select l.id, l.title, l.category, l.description, l.price_kobo, l.delivery_days, l.status, l.provider_id, l.created_at,
       coalesce(u.pen_name, u.name) as provider_name, u.bio as provider_bio, u.primary_role as provider_role, u.city as provider_city, u.avatar_file_id
     from service_listings l join users u on u.id = l.provider_id where l.id = $1`,
    [id],
  );
  const service = rows[0];
  if (!service || service.status !== "active") notFound();

  const myProposal = user
    ? await query<{ id: string; status: string; amount_kobo: number; created_at: string }>(
        "select id, status, amount_kobo, created_at from proposals where listing_id = $1 and client_id = $2 order by created_at desc limit 1",
        [id, user.id],
      )
    : [];

  const others = await query<{
    id: string;
    title: string;
    category: string;
    price_kobo: number;
    delivery_days: number;
  }>(
    "select id, title, category, price_kobo, delivery_days from service_listings where provider_id = $1 and status = 'active' and id <> $2 limit 3",
    [service.provider_id, id],
  );

  return (
    <>
      <SiteHeader />
      <main className="page" style={{ padding: "36px 0 80px" }}>
        <Link href="/services" className="row small muted" style={{ gap: 6, marginBottom: 18 }}>
          <Icon name="arrow" size={15} style={{ transform: "rotate(180deg)" }} /> All services
        </Link>

        <div className="grid" style={{ gridTemplateColumns: "minmax(0,1.35fr) minmax(300px,0.65fr)", gap: 28, alignItems: "start" }}>
          <div className="stack" style={{ gap: 20 }}>
            <div className="card card-lg">
              <div className="row wrap" style={{ gap: 8, marginBottom: 12 }}>
                <span className="tag">{service.category}</span>
                <span className="tag tag-plain">{service.delivery_days} days delivery</span>
              </div>
              <h1 style={{ fontSize: "clamp(30px,4vw,44px)" }}>{service.title}</h1>
              <p className="lead" style={{ marginTop: 14, fontSize: 16, whiteSpace: "pre-wrap" }}>{service.description}</p>
              <hr className="hr" />
              <div className="row wrap" style={{ gap: 18, fontSize: 13, color: "var(--muted)" }}>
                <span className="row" style={{ gap: 6 }}><Icon name="shield" size={14} /> Proposals and orders stay on BookVerse</span>
                <span className="row" style={{ gap: 6 }}><Icon name="mail" size={14} /> One message thread per job</span>
                <span className="row" style={{ gap: 6 }}><Icon name="check" size={14} /> Listed {humanDate(service.created_at)}</span>
              </div>
            </div>

            <div className="card card-pad">
              <h2 style={{ fontSize: 23, marginBottom: 10 }}>How hiring works</h2>
              <div className="grid grid-3" style={{ gap: 12 }}>
                {[
                  { n: "01", t: "Send a brief", b: "Describe the manuscript, deadline and budget." },
                  { n: "02", t: "Provider accepts", b: "An order opens and you both get a message thread." },
                  { n: "03", t: "Deliver & complete", b: "Provider delivers, you accept, the ledger records the fee." },
                ].map((step) => (
                  <div key={step.n} className="soft" style={{ padding: 14 }}>
                    <div className="eyebrow" style={{ color: "var(--clay)" }}>{step.n}</div>
                    <div style={{ fontWeight: 600, marginTop: 5 }}>{step.t}</div>
                    <p className="tiny muted" style={{ marginTop: 4 }}>{step.b}</p>
                  </div>
                ))}
              </div>
              <div className="notice" style={{ marginTop: 16 }}>
                <Icon name="shield" size={15} />
                <div className="tiny">
                  In this public beta, service payments are simulated in the wallet ledger and clearly marked as test funds.
                  There is no live payout provider. Do not send money outside BookVerse.
                </div>
              </div>
            </div>

            {others.length > 0 && (
              <div className="card card-pad">
                <h2 style={{ fontSize: 21, marginBottom: 10 }}>More from {service.provider_name}</h2>
                <div className="stack">
                  {others.map((other) => (
                    <Link key={other.id} href={`/services/${other.id}`} className="list-row">
                      <div className="ledger-icon"><Icon name="store" size={16} /></div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{other.title}</div>
                        <div className="tiny muted">{other.category} · {other.delivery_days} days</div>
                      </div>
                      <span className="small" style={{ fontWeight: 600 }}>{formatMoney(other.price_kobo)}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <aside className="stack" style={{ gap: 16, position: "sticky", top: 92 }}>
            <div className="card card-pad stack" style={{ gap: 12 }}>
              <div className="spread">
                <span className="eyebrow">From</span>
                <span className="serif" style={{ fontSize: 26 }}>{formatMoney(service.price_kobo)}</span>
              </div>
              <div className="row" style={{ gap: 10 }}>
                <Avatar name={service.provider_name} size={44} src={service.avatar_file_id ? `/api/files/${service.avatar_file_id}` : null} />
                <div>
                  <div style={{ fontWeight: 600 }}>{service.provider_name}</div>
                  <div className="tiny muted" style={{ textTransform: "capitalize" }}>{service.provider_role}{service.provider_city ? ` · ${service.provider_city}` : ""}</div>
                </div>
              </div>
              {service.provider_bio && <p className="tiny muted">{service.provider_bio}</p>}
              <hr className="hr" style={{ margin: "4px 0" }} />
              {user?.id === service.provider_id ? (
                <div className="notice"><Icon name="eye" size={15} /> This is your own listing. Manage proposals in your marketplace desk.</div>
              ) : (
                <>
                  {myProposal[0] && (
                    <div className="notice">
                      <Icon name="check" size={15} />
                      <div className="tiny">
                        You sent a proposal on {humanDate(myProposal[0].created_at)} for {formatMoney(myProposal[0].amount_kobo)}.
                        Status: <b style={{ textTransform: "capitalize" }}>{myProposal[0].status}</b>.
                      </div>
                    </div>
                  )}
                  {!myProposal[0] && <ProposalForm listingId={service.id} suggested={service.price_kobo} signedIn={Boolean(user)} />}
                  <ContactProvider providerId={service.provider_id} signedIn={Boolean(user)} />
                </>
              )}
            </div>
            <div className="soft" style={{ padding: 16 }}>
              <b className="small">The BookVerse promise</b>
              <p className="tiny muted" style={{ marginTop: 5 }}>
                Work is agreed in writing. You can cancel an open order. Nothing is marked paid from a button click; the ledger records completed orders only.
              </p>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
