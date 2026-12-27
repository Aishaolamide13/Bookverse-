import { transaction, query } from "@/lib/db";
import { guard, handleError, json, ApiError, oneOf } from "@/lib/http";
import { notify } from "@/lib/notify";
import { postTransaction } from "@/lib/ledger";
import { splitSale } from "@/lib/money";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await guard(req, "service-order", 30, 3600);
    const { id } = await params;
    const body = await req.json().catch(() => ({})) as { action?: string };
    const action = oneOf(body.action, ["deliver", "complete", "cancel"] as const, "Action");

    const result = await transaction(async (q) => {
      const rows = await q<{
        id: string;
        client_id: string;
        provider_id: string;
        amount_kobo: number;
        status: string;
        title: string;
        client_name: string;
        provider_name: string;
      }>(
        `select so.*, coalesce(c.pen_name, c.name) as client_name, coalesce(u.pen_name, u.name) as provider_name
         from service_orders so join users c on c.id = so.client_id join users u on u.id = so.provider_id
         where so.id = $1`,
        [id],
      );
      const order = rows[0];
      if (!order) throw new ApiError("Order not found.", 404);
      const isClient = order.client_id === user.id;
      const isProvider = order.provider_id === user.id;
      if (!isClient && !isProvider) throw new ApiError("This order is not yours.", 403);

      if (action === "deliver") {
        if (!isProvider) throw new ApiError("Only the provider can deliver the work.", 403);
        if (order.status !== "active") throw new ApiError("Only an active order can be delivered.");
        await q("update service_orders set status = 'delivered', updated_at = now() where id = $1", [id]);
        await notify(q, {
          userId: order.client_id,
          kind: "order",
          title: "Your order is delivered",
          body: `${order.provider_name} marked “${order.title}” as delivered. Review it and complete the order.`,
          href: "/dashboard/marketplace",
        });
        return { status: "delivered" };
      }

      if (action === "complete") {
        if (!isClient) throw new ApiError("Only the client can complete the order.", 403);
        if (order.status !== "delivered") throw new ApiError("The provider must deliver the work first.");
        await q("update service_orders set status = 'completed', updated_at = now() where id = $1", [id]);
        const split = splitSale(order.amount_kobo);
        await postTransaction(q, {
          kind: "service_sale",
          ref: `service_${order.id}`,
          description: `Service order — ${order.title}`,
          mode: "test",
          lines: [
            { account: "house:paystack", direction: "debit", amountKobo: split.amountKobo },
            { account: `user:${order.provider_id}:available`, direction: "credit", amountKobo: split.authorShareKobo },
            { account: "house:revenue", direction: "credit", amountKobo: split.platformFeeKobo },
          ],
        });
        await notify(q, {
          userId: order.provider_id,
          kind: "sale",
          title: "Order completed",
          body: `“${order.title}” is complete. Test-fund earnings were added to your wallet ledger.`,
          href: "/dashboard/wallet",
        });
        return { status: "completed" };
      }

      if (order.status === "completed") throw new ApiError("A completed order cannot be cancelled.");
      await q("update service_orders set status = 'cancelled', updated_at = now() where id = $1", [id]);
      await notify(q, {
        userId: isClient ? order.provider_id : order.client_id,
        kind: "order",
        title: "Order cancelled",
        body: `“${order.title}” was cancelled by ${user.name}.`,
        href: "/dashboard/marketplace",
      });
      return { status: "cancelled" };
    });
    return json({ ok: true, ...result });
  } catch (error) {
    return handleError(error);
  }
}
