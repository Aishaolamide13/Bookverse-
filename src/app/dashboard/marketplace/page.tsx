import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { Icon } from "@/components/Icon";
import { EmptyState } from "@/components/Ui";
import { formatMoney, relativeTime } from "@/lib/money";
import { ListingForm, ListingToggle, ProposalActions, ServiceOrderActions } from "@/components/MarketplaceClients";

export const metadata = { title: "Marketplace desk" };
export const dynamic = "force-dynamic";

export default async function MarketplacePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [listings, received, sent, orders, threads] = await Promise.all([
    query<{ id: string; title: string; category: string; price_kobo: number; delivery_days: number; status: string; proposals: number }>(
      `select l.id, l.title, l.category, l.price_kobo, l.delivery_days, l.status,
        (select count(*) from proposals p where p.listing_id = l.id)::int as proposals
       from service_listings l where l.provider_id = $1 order by l.created_at desc`,
      [user.id],
    ).catch(() => []),
    query<{
      id: string;
      message: string;
      amount_kobo: number;
      status: string;
      created_at: string;
      title: string;
      client_name: string;
      client_id: string;
    }>(
      `select p.id, p.message, p.amount_kobo, p.status, p.created_at, l.title,
         coalesce(u.pen_name, u.name) as client_name, p.client_id
       from proposals p join service_listings l on l.id = p.listing_id join users u on u.id = p.client_id
       where p.provider_id = $1 order by p.created_at desc limit 30`,
      [user.id],
    ).catch(() => []),
    query<{
      id: string;
      amount_kobo: number;
      status: string;
      created_at: string;
      title: string;
      provider_name: string;
      listing_id: string;
    }>(
      `select p.id, p.amount_kobo, p.status, p.created_at, l.title, coalesce(u.pen_name, u.name) as provider_name, p.listing_id
       from proposals p join service_listings l on l.id = p.listing_id join users u on u.id = p.provider_id
       where p.client_id = $1 order by p.created_at desc limit 30`,
      [user.id],
    ).catch(() => []),
    query<{
      id: string;
      title: string;
      amount_kobo: number;
      status: string;
      updated_at: string;
      client_id: string;
      provider_id: string;
      client_name: string;
      provider_name: string;
      thread_id: string | null;
    }>(
      `select so.id, so.title, so.amount_kobo, so.status, so.updated_at, so.client_id, so.provider_id,
         coalesce(c.pen_name, c.name) as client_name, coalesce(p.pen_name, p.name) as provider_name,
         (select t.id from message_threads t where t.order_id = so.id limit 1) as thread_id
       from service_orders so join users c on c.id = so.client_id join users p on p.id = so.provider_id
       where so.client_id = $1 or so.provider_id = $1
       order by so.updated_at desc limit 30`,
      [user.id],
    ).catch(() => []),
    query<{ id: string; other_name: string; subject: string; last: string | null; at: string }>(
      `select t.id, coalesce(u.pen_name, u.name) as other_name, t.subject,
         (select body from messages m where m.thread_id = t.id order by created_at desc limit 1) as last,
         t.last_message_at as at
       from message_threads t join users u on u.id = case when t.user_a = $1 then t.user_b else t.user_a end
       where t.user_a = $1 or t.user_b = $1 order by t.last_message_at desc limit 4`,
      [user.id],
    ).catch(() => []),
  ]);

  const clientOrders = orders.filter((o) => o.client_id === user.id);
  const providerOrders = orders.filter((o) => o.provider_id === user.id);

  return (
    <>
      <div className="main-head">
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Professional services</div>
          <h1>Marketplace desk</h1>
          <p className="muted" style={{ marginTop: 6 }}>Listings, proposals and orders in one calm place.</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Link href="/services" className="btn btn-ghost btn-sm"><Icon name="search" size={14} /> Browse</Link>
          <ListingForm />
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1.3fr) minmax(0,0.7fr)", gap: 18, alignItems: "start" }}>
        <div className="stack" style={{ gap: 18 }}>
          <div className="card card-pad">
            <div className="spread" style={{ marginBottom: 12 }}>
              <h2 style={{ fontSize: 22 }}>Orders</h2>
              <span className="tiny muted">{orders.length} total</span>
            </div>
            {orders.length === 0 ? (
              <EmptyState title="No service orders yet." body="Hire a professional from the marketplace, or accept a proposal on your own listing." action={<Link href="/services" className="btn btn-sm">Find a professional</Link>} mood="idle" />
            ) : (
              <div className="stack">
                {orders.map((order) => {
                  const role = order.client_id === user.id ? "client" : "provider";
                  return (
                    <div key={order.id} className="list-row" style={{ alignItems: "flex-start" }}>
                      <div className="ledger-icon"><Icon name="store" size={16} /></div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="row wrap" style={{ gap: 7 }}>
                          <span style={{ fontWeight: 600, fontSize: 14 }}>{order.title}</span>
                          <span className={`tag ${order.status === "completed" ? "tag-good" : order.status === "cancelled" ? "tag-bad" : ""}`}>{order.status}</span>
                          <span className="tag tag-plain">{role}</span>
                        </div>
                        <div className="tiny muted" style={{ marginTop: 3 }}>
                          {role === "client" ? `Provider: ${order.provider_name}` : `Client: ${order.client_name}`} · {formatMoney(order.amount_kobo)} · updated {relativeTime(order.updated_at)}
                        </div>
                        <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
                          {order.thread_id && <Link href={`/dashboard/messages/${order.thread_id}`} className="btn btn-ghost btn-sm"><Icon name="mail" size={13} /> Messages</Link>}
                          {order.status === "completed" && <span className="tag tag-warn">Test-fund ledger entry</span>}
                        </div>
                      </div>
                      <ServiceOrderActions id={order.id} status={order.status} role={role} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card card-pad">
            <div className="spread" style={{ marginBottom: 12 }}>
              <h2 style={{ fontSize: 22 }}>Proposals received</h2>
              <span className="tiny muted">{received.filter((p) => p.status === "pending").length} pending</span>
            </div>
            {received.length === 0 ? (
              <p className="small muted">No proposals yet. Share your listing by sending the link to an author.</p>
            ) : (
              <div className="stack">
                {received.map((proposal) => (
                  <div key={proposal.id} className="list-row" style={{ alignItems: "flex-start" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="row wrap" style={{ gap: 8 }}>
                        <span style={{ fontWeight: 600, fontSize: 14 }}>{proposal.title}</span>
                        <span className="tag tag-plain">{formatMoney(proposal.amount_kobo)}</span>
                      </div>
                      <div className="tiny muted">{proposal.client_name} · {relativeTime(proposal.created_at)}</div>
                      <p className="small" style={{ color: "#574536", marginTop: 5 }}>{proposal.message}</p>
                    </div>
                    <ProposalActions id={proposal.id} status={proposal.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card card-pad">
            <h2 style={{ fontSize: 22, marginBottom: 12 }}>Proposals you sent</h2>
            {sent.length === 0 ? (
              <p className="small muted">You have not sent a proposal yet. Browse the marketplace to find the right professional.</p>
            ) : (
              <div className="stack">
                {sent.map((proposal) => (
                  <div key={proposal.id} className="list-row">
                    <div style={{ flex: 1 }}>
                      <Link href={`/services/${proposal.listing_id}`} style={{ fontWeight: 600, fontSize: 14 }}>{proposal.title}</Link>
                      <div className="tiny muted">{proposal.provider_name} · {formatMoney(proposal.amount_kobo)} · {relativeTime(proposal.created_at)}</div>
                    </div>
                    <span className={`tag ${proposal.status === "accepted" ? "tag-good" : proposal.status === "declined" ? "tag-bad" : "tag-warn"}`}>{proposal.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="stack" style={{ gap: 18 }}>
          <div className="card card-pad">
            <div className="spread" style={{ marginBottom: 10 }}>
              <h2 style={{ fontSize: 21 }}>Your listings</h2>
              <span className="tiny muted">{listings.filter((l) => l.status === "active").length} active</span>
            </div>
            {listings.length === 0 ? (
              <p className="small muted">Offer editing, design, formatting or promotion. Add a listing to open your desk.</p>
            ) : (
              <div className="stack" style={{ gap: 10 }}>
                {listings.map((listing) => (
                  <div key={listing.id} style={{ borderBottom: "1px solid #f0e5d6", paddingBottom: 10 }}>
                    <div className="row" style={{ gap: 7, alignItems: "flex-start" }}>
                      <Link href={`/services/${listing.id}`} style={{ fontWeight: 600, fontSize: 13.5, flex: 1 }}>{listing.title}</Link>
                      <span className={`tag ${listing.status === "active" ? "tag-good" : "tag-plain"}`}>{listing.status}</span>
                    </div>
                    <div className="tiny muted" style={{ marginTop: 3 }}>{listing.category} · {formatMoney(listing.price_kobo)} · {listing.proposals} proposals</div>
                    <div style={{ marginTop: 6 }}><ListingToggle id={listing.id} status={listing.status} /></div>
                  </div>
                ))}
              </div>
            )}
            <div style={{ marginTop: 12 }}><ListingForm /></div>
          </div>

          <div className="card card-pad">
            <div className="spread" style={{ marginBottom: 10 }}>
              <h2 style={{ fontSize: 21 }}>Recent messages</h2>
              <Link href="/dashboard/messages" className="tiny" style={{ color: "var(--clay)" }}>All</Link>
            </div>
            {threads.length === 0 ? (
              <p className="small muted">Conversations open when a proposal is accepted.</p>
            ) : (
              <div className="stack" style={{ gap: 10 }}>
                {threads.map((thread) => (
                  <Link key={thread.id} href={`/dashboard/messages/${thread.id}`} className="row" style={{ gap: 8, alignItems: "flex-start" }}>
                    <div className="ledger-icon" style={{ width: 30, height: 30 }}><Icon name="mail" size={14} /></div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{thread.other_name}</div>
                      <div className="tiny muted" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 190 }}>{thread.last || thread.subject}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="notice">
            <Icon name="shield" size={16} />
            <div className="tiny">
              Keep every agreement and file swap inside BookVerse. Service sales post to the ledger only when you accept delivery, and are marked test funds in this beta.
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
