import { getCurrentUser } from "@/lib/auth";
import { getMimoConfig } from "@/lib/mimo";
import { MimoProvider } from "./MimoProvider";

/** Server wrapper: reads the signed-in user and live Mimo settings for the client provider. */
export async function MimoMount({ children }: { children: React.ReactNode }) {
  const [user, config] = await Promise.all([getCurrentUser(), getMimoConfig()]);
  const firstName = (user?.name || "").trim().split(/\s+/)[0] || "";
  return (
    <MimoProvider
      config={config}
      user={
        user
          ? {
              id: user.id,
              firstName,
              roles: user.roles ?? [user.primary_role],
              primaryRole: user.primary_role,
              prefs:
                user.mimo_prefs && typeof user.mimo_prefs === "object" && !Array.isArray(user.mimo_prefs)
                  ? (user.mimo_prefs as Record<string, unknown>)
                  : {},
            }
          : null
      }
    >
      {children}
    </MimoProvider>
  );
}
