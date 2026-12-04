import type { Metadata } from "next";
import { CTASection } from "@/components/ui";
import { AboutHero } from "@/components/about-hero/about-hero";
import { T } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Mella Technologies is a customer-first software company in Ethiopia. We sit with you, learn how your business runs, and replace manual steps with simple digital systems — training and support included.",
  alternates: { canonical: "/about" },
};

export default function About() {
  return (
    <main>
      {/* Four screens over a lake, morning to sunset (about-hero/*; cloned from emotion-agency.com/about) */}
      <section aria-labelledby="about-title" className="ah" data-about-hero>
        <AboutHero />
        <div className="ah-ch ah-ch-1" data-ch>
          <p className="ah-p" data-ch-sub>
            <T en="Hi. We’re Mella. And we believe work can work better." am="ሰላም። እኛ ሜላ ነን። ሥራ በተሻለ ሊሠራ እንደሚችል እናምናለን።" />
          </p>
          <h1 id="about-title" className="ah-h" data-drum="lines">
            <T
              en={<><L>Familiar</L><L>doesn’t always</L><L i={2}>mean</L><L i={1}><em className="ah-em">efficient</em></L></>}
              am={<><L>የለመድነው</L><L>ሁሉ ሁልጊዜ</L><L i={2}>ቀልጣፋ</L><L i={1}><em className="ah-em">አይደለም</em></L></>}
            />
          </h1>
        </div>
        <div className="ah-ch ah-ch-2" data-ch>
          <h2 className="ah-h" data-drum="lines">
            <T
              en={<><L>First,</L><L>we understand.</L><L>Then, we build.</L></>}
              am={<><L>መጀመሪያ</L><L>እንረዳለን።</L><L>ከዚያ እንገነባለን።</L></>}
            />
          </h2>
          <p className="ah-p" data-ch-sub>
            <T
              en="The goal isn’t to change everything. It’s to make the important things work better."
              am="ዓላማው ሁሉንም ነገር መቀየር አይደለም። ዋና ዋናዎቹ ነገሮች በተሻለ እንዲሠሩ ማድረግ ነው።"
            />
          </p>
        </div>
        <div className="ah-ch ah-ch-3" data-ch>
          <h2 className="ah-h" data-drum="lines">
            <T
              en={<><L>We’ve seen</L><L>what works.</L><L i={3}>And what could</L><L><em className="ah-em">work better.</em></L></>}
              am={<><L>የሚሠራውን</L><L>አይተናል።</L><L i={3}>በተሻለ ሊሠራ</L><L><em className="ah-em">የሚችለውንም።</em></L></>}
            />
          </h2>
          <p className="ah-p" data-ch-sub>
            <T
              en="Our work with local and international businesses taught us one thing: great solutions start with understanding the problem, not adding more technology."
              am="ከአገር ውስጥና ከዓለም አቀፍ ንግዶች ጋር የሠራነው ሥራ አንድ ነገር አስተምሮናል፦ ጥሩ መፍትሔ የሚጀምረው ተጨማሪ ቴክኖሎጂ በመጨመር ሳይሆን ችግሩን በመረዳት ነው።"
            />
          </p>
        </div>
        <div className="ah-ch ah-ch-4" data-ch>
          <h2 className="ah-h" data-drum="lines">
            <T
              en={<><L>There’s always</L><L>a better <em className="ah-em">way.</em></L></>}
              am={<><L>ሁልጊዜም</L><L>የተሻለ <em className="ah-em">መንገድ አለ።</em></L></>}
            />
          </h2>
          <p className="ah-p" data-ch-sub>
            <T
              en="We keep learning, exploring new ideas, and looking for practical ways to make work easier. And we bring that curiosity into everything we build."
              am="መማራችንን፣ አዳዲስ ሐሳቦችን መመርመራችንንና ሥራን የሚያቀሉ ተግባራዊ መንገዶችን መፈለጋችንን እንቀጥላለን። ያንንም ጉጉት በምንገነባው ሁሉ ውስጥ እናመጣለን።"
            />
          </p>
        </div>
      </section>

      <CTASection title={<T en="Let's talk about your business" am="ስለስራዎ እንነጋገር" />} />
    </main>
  );
}

/** One line of a stepped heading; i = its indent (see .ah-i*). */
function L({ i, children }: { i?: 1 | 2 | 3; children: React.ReactNode }) {
  return <span className={i ? `ah-l ah-i${i}` : "ah-l"}>{children}</span>;
}
