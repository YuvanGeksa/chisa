import { redirect } from "next/navigation";

/** Legacy URL: the app no longer has a login flow. */
export default function LegacyLogin() {
  redirect("/");
}
