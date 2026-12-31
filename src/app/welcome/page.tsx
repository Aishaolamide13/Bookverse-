import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Onboarding } from "@/components/Onboarding";

export const metadata = { title: "A tour of BookVerse" };

export default async function WelcomePage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <>
      <SiteHeader />
      <main className="tour">
        <div className="page">
          <div className="tour-head">
            <span className="lux-kicker">A short tour</span>
            <h1 className="lux-display">Three steps to a story that stays.</h1>
            <p className="lux-lead" style={{ margin: "18px auto 0" }}>
              BookVerse is a reading home and a writing studio in one place. Here is what happens
              after you take your seat.
            </p>
          </div>
          <Onboarding />
        </div>
      </main>
      <SiteFooter greeter={false} />
    </>
  );
}
