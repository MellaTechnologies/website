import type { Metadata } from "next";
import { Mail, Phone } from "lucide-react";
import { site } from "@/lib/site";
import { ContactScene } from "@/components/contact-scene/contact-scene";
import { T } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with Mella Technologies. Call or email us — we're happy to answer questions and show you what going digital would look like for your business.",
  alternates: { canonical: "/contact" },
};

export default function Contact() {
  return (
    <main>
      {/* A lake at sunset, mountains all round; the headline sits left, the ways to reach us top-right. */}
      <section className="pc-stage relative min-h-[100svh] overflow-hidden text-[#fff6ea]" data-contact>
        <ContactScene />

        {/* Contacts — right, on the lake below the horizon (the dark reflection keeps them legible) */}
        <div className="pc-contacts absolute right-[6vw] top-[56vh] flex flex-col items-end gap-5 text-right" data-enter>
          
          <div className="flex flex-col items-end gap-2.5">
            {site.phones.map((p) => (
              <a
                key={p.tel}
                href={`tel:${p.tel}`}
                className="pc-link group inline-flex items-center gap-2.5 text-lg font-medium sm:text-xl"
              >
                <Phone className="size-[0.95em] text-[#ffcf8a]" strokeWidth={1.8} aria-hidden />
                <span className="pc-underline">{p.display}</span>
              </a>
            ))}
          </div>
          <a
            href={`mailto:${site.email}`}
            className="pc-link group mt-1 inline-flex items-center gap-2.5 text-lg font-medium sm:text-xl"
          >
            <Mail className="size-[0.95em] text-[#ffcf8a]" strokeWidth={1.8} aria-hidden />
            <span className="pc-underline">{site.email}</span>
          </a>
        </div>

        {/* Headline — left */}
        <div className="pc-headline absolute left-[6vw] top-1/2 max-w-[48vw] -translate-y-1/2">
          <h1 className="font-display text-[clamp(44px,9vw,120px)] leading-[0.92]" data-drum>
            <T en="Let's chat" am="እናውራ" />
          </h1>
          <p className="mt-5 max-w-sm text-[clamp(15px,1.4vw,19px)] leading-relaxed text-[#ffe9d2]" data-contact-sub>
            <T
              en="Pull up a seat. Call or email and we'll help you turn manual work into something digital."
              am="ይቀመጡ። ይደውሉ ወይም ኢሜይል ይላኩልን፤ የእጅ ሥራዎን ወደ ዲጂታል ለመቀየር እናግዝዎታለን።"
            />
          </p>
        </div>
      </section>
    </main>
  );
}
