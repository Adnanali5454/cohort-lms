import { redirect } from "next/navigation";

// Public self-signup is disabled. Organizations and their admins are created
// only by the super admin, so this route now redirects to the login page.
export default function SignupPage() {
  redirect("/login");
}
