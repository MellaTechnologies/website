import {
  CaseStudyPage,
  caseStudyMetadata,
  caseStudyParams,
  type CaseStudyParams,
} from "@/components/pages/case-study";

export const generateStaticParams = caseStudyParams;

export function generateMetadata(props: CaseStudyParams) {
  return caseStudyMetadata("am", props);
}

export default function CaseStudy(props: CaseStudyParams) {
  return <CaseStudyPage lang="am" {...props} />;
}
