import { newId, transaction, query } from "@/lib/db";
import { guard, handleError, json, ApiError, oneOf } from "@/lib/http";
import { notify } from "@/lib/notify";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await guard(req, "proposal-accept", 20, 3600);
    const { id } = await params;
    const body = await req.json().catch(() => ({})) as { action?: string };
    const action = oneOf(body.action, ["accept", "decline"] as const, "Action");

    const result = await transaction(async (q) => {
      const rows = await q<{
        id: string;
        listing_id: string;
        client_id: string;
        provider_id: string;
        amount_kobo: number;
        status: string;
        title: string;
        client_name: string;
        provider_name: string;
      }>(
        `select p.*, l.title, coalesce(c.pen_name, c.name) as client_name, coalesce(u.pen_name, u.name) as provider_name
         from proposals p join service_listings l on l.id = p.listing_id
         join users c on c.id = p.client_id join users u on u.id = p.provider_id
         where p.id = $1`,
        [id],
      );
      const proposal = rows[0];
      if (!proposal) throw new ApiError("Proposal not found.", 404);
      if (proposal.provider_id !== user.id) throw new ApiError("Only the provider can answer this proposal.", 403);
      if (proposal.status !== "pending") throw new ApiError("This proposal was already answered.");

      const won = await q<{ id: string }>(
        "update proposals set status = $2 where id = $1 and status = 'pending' returning id",
        [id, action === "accept" ? "accepted" : "declined"],
      );
      if (!won.length) throw new ApiError("This proposal was already answered.");
      if (action === "decline") {
        await notify(q, {
          userId: proposal.client_id,
          kind: "proposal",
          title: "Proposal declined",
          body: `Your proposal for “${proposal.title}” was declined. Try another provider.`,
          href: "/services",
        });
        return { accepted: false };
      }

      const orderId = newId();
      await q(
        "insert into service_orders (id, proposal_id, listing_id, client_id, provider_id, title, amount_kobo, status) values ($1,$2,$3,$4,$5,$6,$7,'active')",
        [orderId, proposal.id, proposal.listing_id, proposal.client_id, proposal.provider_id, proposal.title, proposal.amount_kobo],
      );
      const existingThread = await q<{ id: string }>(
        `select id from message_threads where order_id is null and
         ((user_a = $1 and user_b = $2) or (user_a = $2 and user_b = $1)) limit 1`,
        [proposal.client_id, proposal.provider_id],
      );
      let threadId = existingThread[0]?.id;
      if (!threadId) {
        threadId = newId();
        await q(
          "insert into message_threads (id, subject, user_a, user_b, order_id) values ($1,$2,$3,$4,$5)",
          [threadId, proposal.title, proposal.client_id, proposal.provider_id, orderId],
        );
      }
      await q(
        "insert into messages (id, thread_id, sender_id, body) values ($1,$2,$3,$4)",
        [newId(), threadId, proposal.provider_id, `Hello ${proposal.client_name}, I have accepted your proposal for “${proposal.title}”. Let us talk through the brief here.`],
      );
      await notify(q, {
        userId: proposal.client_id,
        kind: "order",
        title: "Proposal accepted",
        body: `${proposal.provider_name} accepted your proposal. An order is open and a message thread is ready.`,
        href: "/dashboard/marketplace",
      });
      return { accepted: true, orderId, threadId };
    });
    return json({ ok: true, ...result });
  } catch (error) {
    return handleError(error);
  }
}
