import { ContactPage, contactMetadata } from "@/components/pages/contact";

export const metadata = contactMetadata("en");

export default function Contact() {
  return <ContactPage lang="en" />;
}
