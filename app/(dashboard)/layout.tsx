import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { ShellLayout } from "../components/shell/ShellLayout";
import { ReferPromoModal } from "@/app/components/learner/ReferPromoModal";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  // Redirect if not authenticated
  if (!session) {
    redirect("/login");
  }

  // Redirect super_admin to their dashboard
  if (session.user.role === "super_admin") {
    redirect("/superadmin");
  }

  // Refer & Earn nudge — mounted at the dashboard root so it pops on every
  // learner page until they dismiss it. Modal handles its own localStorage
  // persistence + overlap guard against the onboarding wizard, so we only
  // need to gate by role here. Admin/mentor never see it (the CTA links to
  // /learner/referrals, which is learner-only).
  const showReferPromo = session.user.role === "learner";

  return (
    <ShellLayout>
      {children}
      {showReferPromo && <ReferPromoModal />}
    </ShellLayout>
  );
}
