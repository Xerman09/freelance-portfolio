import { redirect } from "next/navigation";

// Role-specific pages were folded into the Work page; keep old links working.
export default function Page() {
  redirect("/projects");
}
