import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { SuperAdminShell } from "@/app/components/shell/SuperAdminShell";

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  // Redirect if not authenticated or not super_admin
  if (!session) {
    redirect("/login");
  }

  if (session.user.role !== "super_admin") {
    // Redirect non-super-admins to their appropriate dashboard
    const redirectUrl = session.user.role === "admin"
      ? "/admin"
      : `/${session.user.role}`;
    redirect(redirectUrl);
  }

  return (
    <SuperAdminShell
      user={{
        name: session.user.name,
        email: session.user.email,
        avatarUrl: session.user.avatarUrl,
      }}
    >
      {children}
    </SuperAdminShell>
  );
}
