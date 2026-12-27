import { newId, query } from "@/lib/db";
import { guard, handleError, json, ApiError, cleanText, oneOf, positiveInt } from "@/lib/http";
import { SERVICE_CATEGORIES } from "@/lib/constants";
import { parsePriceInput } from "@/lib/money";

export async function POST(req: Request) {
  try {
    const user = await guard(req, "service-create", 10, 3600);
    const body = await req.json().catch(() => ({})) as Record<string, unknown>;
    const title = cleanText(body.title, 140, "Title");
    const category = oneOf(body.category, SERVICE_CATEGORIES, "Category");
    const description = cleanText(body.description, 4000, "Description");
    if (description.length < 30) throw new ApiError("Describe the service in at least 30 characters.");
    const price = parsePriceInput(body.price ?? body.amount ?? body.price_kobo);
    if (price < 500_00) throw new ApiError("Set a price of at least ₦500.");
    const deliveryDays = positiveInt(body.delivery_days ?? 7, 120, "Delivery days");
    const id = newId();
    await query(
      "insert into service_listings (id, provider_id, title, category, description, price_kobo, delivery_days) values ($1,$2,$3,$4,$5,$6,$7)",
      [id, user.id, title, category, description, price, deliveryDays],
    );
    return json({ ok: true, id }, 201);
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await guard(req, "service-update", 30, 3600);
    const body = await req.json().catch(() => ({})) as { id?: string; status?: string };
    const id = String(body.id ?? "");
    const status = oneOf(body.status, ["active", "paused"] as const, "Status");
    const rows = await query<{ provider_id: string }>("select provider_id from service_listings where id = $1", [id]);
    if (!rows.length) throw new ApiError("Listing not found.", 404);
    if (rows[0].provider_id !== user.id) throw new ApiError("This listing is not yours.", 403);
    await query("update service_listings set status = $1 where id = $2", [status, id]);
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
