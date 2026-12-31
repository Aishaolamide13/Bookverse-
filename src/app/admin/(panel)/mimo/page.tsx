import { requireAdmin } from "@/lib/admin";
import { getMimoConfig } from "@/lib/mimo";
import { MimoAdmin } from "./MimoAdmin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Mimo mascot" };

export default async function AdminMimoPage() {
  await requireAdmin();
  const config = await getMimoConfig();
  return <MimoAdmin initialConfig={config} />;
}
