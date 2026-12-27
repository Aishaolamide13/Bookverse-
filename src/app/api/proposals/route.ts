import { newId, query } from "@/lib/db";
import { guard, handleError, json, ApiError, cleanText } from "@/lib/http";
import { parsePriceInput } from "@/lib/money";
import { notify } from "@/lib/notify";

export async function POST(req: Request) {
  try {
    const user = await guard(req, "proposal", 15, 3600);
    const body = await req.json().catch(() => ({})) as { listingId?: string; message?: string; amount?: number | string };
    const listingId = String(body.listingId ?? "");
    const message = cleanText(body.message, 2000, "Message");
    if (message.length < 20) throw new ApiError("Write at least 20 characters so the provider understands the job.");
    const amount = parsePriceInput(body.amount);
    if (amount < 100_00) throw new ApiError("Offer at least ₦100.");

    const listings = await query<{ id: string; provider_id: string; title: string; status: string }>(
      "select id, provider_id, title, status from service_listings where id = $1",
      [listingId],
    );
    const listing = listings[0];
    if (!listing || listing.status !== "active") throw new ApiError("That service is not open.", 404);
    if (listing.provider_id === user.id) throw new ApiError("You cannot hire yourself.");

    const existing = await query(
      "select 1 from proposals where listing_id = $1 and client_id = $2 and status = 'pending'",
      [listingId, user.id],
    );
    if (existing.length) throw new ApiError("You already have a pending proposal for this service.");

    const id = newId();
    await query(
      "insert into proposals (id, listing_id, client_id, provider_id, message, amount_kobo) values ($1,$2,$3,$4,$5,$6)",
      [id, listingId, user.id, listing.provider_id, message, amount],
    );
    await notify(query, {
      userId: listing.provider_id,
      kind: "proposal",
      title: "New service proposal",
      body: `${user.name} sent a proposal for “${listing.title}”.`,
      href: "/dashboard/marketplace",
    });
    return json({ ok: true, id }, 201);
  } catch (error) {
    return handleError(error);
  }
}
