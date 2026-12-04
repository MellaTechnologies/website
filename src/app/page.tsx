import { Preloader } from "@/components/preloader";
import { HeroIntro } from "@/components/hero-intro";
import { HeroScene } from "@/components/hero-scene/hero-scene";
import { HowWeWork } from "@/components/how-we-work";
// import { StackedWork } from "@/components/stacked-work"; // temporarily hidden — no projects yet
import { WhyMella } from "@/components/why-mella";
import { ServicesList } from "@/components/services-list";
import { MoveButton } from "@/components/move-button";
import { CTASection, heroSky } from "@/components/ui";
import { T, type Dict } from "@/lib/i18n";

const pillars: { num: string; title: Dict; img: string; body: Dict }[] = [
  {
    num: "01",
    title: { en: "Digitize", am: "ዲጂታል ማድረግ" },
    img: "/nat-digitize.png",
    body: {
      en: "We replace the stock book, receipt pad and shared Excel file with simple tools built around how you work.",
      am: "የዕቃ መዝገብን፣ የደረሰኝ ደብተርንና የጋራ የኤክሴል ፋይልን በሥራ ዘይቤዎ ዙሪያ በተገነቡ ቀላል ሶፍትዌሮች እንተካለን።",
    },
  },
  {
    num: "02",
    title: { en: "Train", am: "ማሠልጠን" },
    img: "/nat-train.png",
    body: {
      en: "We train your staff hands-on until they're confident — so nobody slips back to the notebook.",
      am: "ሠራተኞችዎ እስኪተማመኑ ድረስ በተግባር እናሠለጥናለን — ማንም ወደ ደብተሩ አይመለስም።",
    },
  },
  {
    num: "03",
    title: { en: "Support", am: "ድጋፍ" },
    img: "/nat-support.png",
    body: {
      en: "A local team you can call or meet. We check in, fix issues fast, and grow the system with you.",
      am: "የሚደውሉለት እና በአቅራቢያዋ የሚገኝ። እንከታተላለን፣ ችግሮችን በፍጥነት እናስተካክላለን፣ ሥርዓቱንም ከእርስዎ ጋር እናሳድጋለን።",
    },
  },
];

export default function Home() {
  return (
    <>
      <Preloader />
    <main>
      {/* Hero — pinned three.js world, three chapters ("rotations"), then a fly-through the ring.
          Chapter switching and the scene live in HeroScene; this is the content. */}
      <section aria-labelledby="hero-title" className={`hs ${heroSky}`} data-hero-scene>
        <HeroScene />
        <HeroIntro />
        <div className="hs-ch hs-ch-1" data-ch>
          <h1 id="hero-title" className="hs-h hs-h1" data-drum>
            <T
              en="It's time your workflows worked for you, not the other way around."
              am="የሥራ ሂደቶችዎ እርስዎን የሚያገለግሉበት ጊዜ አሁን ነው — እርስዎ እነሱን ሳይሆን።"
            />
          </h1>
          <div data-intro="bottom" className="hs-cta">
            <MoveButton href="/contact" variant="primary">
              <T en="Contact us" am="ያግኙን" />
            </MoveButton>
          </div>
        </div>
        <div className="hs-ch hs-ch-2" data-ch>
          <h2 className="hs-h" data-drum>
            <T en="Good work deserves good systems. Let's make yours better." am="ጥሩ ሥራ ጥሩ ሥርዓት ይገባዋል። የእርስዎን እናሻሽል።" />
          </h2>
          <p className="hs-p" data-ch-sub>
            <T
              en="Your time is better spent moving your business forward. Let us simplify the systems, processes, and paperwork that slow you down."
              am="ጊዜዎ ንግድዎን ወደፊት ለማራመድ ቢውል ይሻላል። የሚያዘገዩዎትን ሥርዓቶች፣ ሂደቶችና የወረቀት ሥራዎች እኛ እናቅልልዎ።"
            />
          </p>
        </div>
        <div className="hs-ch hs-ch-3" data-ch>
          <h2 className="hs-h" data-drum>
            <T en="Easy to use, with support every step of the way." am="ለአጠቃቀም ቀላል፣ በእያንዳንዱ እርምጃ ከድጋፍ ጋር።" />
          </h2>
          <p className="hs-p" data-ch-sub>
            <T
              en="New to digital tools? No problem. We'll provide the guidance and support you need to get comfortable."
              am="ዲጂታል መሣሪያዎች ለእርስዎ አዲስ ናቸው? ችግር የለም። እስኪለምዱ ድረስ የሚያስፈልግዎትን መመሪያና ድጋፍ እንሰጣለን።"
            />
          </p>
        </div>
      </section>


      {/* How we work — pinned horizontal strip */}
      <HowWeWork pillars={pillars} />

      {/* Selected work — temporarily hidden until we have real projects to show.
          Restore by uncommenting this and the StackedWork import above. */}
      {/* <StackedWork /> */}

      {/* Why Mella — one statement on terracotta, revealed line by line */}
      <WhyMella />

      {/* Services — list under a sticky reading line (slides up over Why Mella) */}
      <ServicesList />

      <CTASection />
    </main>
    </>
  );
}
