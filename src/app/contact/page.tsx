import { redirect } from "next/navigation";

// Contact lives at the end of the home page; old links land there. A
// temporary redirect, so browsers don't cache it if Contact gets its own page.
export default function Contact() {
  redirect("/#contact");
}
