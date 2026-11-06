import AdFormatsDemo from "./AdFormatsDemo";
import AdPerformanceDemo from "./AdPerformanceDemo";
import BrandLearningDemo from "./BrandLearningDemo";
import AngleProposalsDemo from "./AngleProposalsDemo";
import MediaSlot from "./MediaSlot";
import ResearchActivityDemo from "./ResearchActivityDemo";
import type { StepVisual } from "./landing-content";

const SCREENSHOT_SIZES = "(min-width: 768px) 50vw, 100vw";

/** The picture beside a workflow step: a live demo, or a screenshot slot. */
export default function StepVisualView({
  visual,
}: {
  readonly visual: StepVisual;
}): React.ReactNode {
  switch (visual.kind) {
    case "brand-learning":
      return <BrandLearningDemo />;
    case "research-activity":
      return <ResearchActivityDemo />;
    case "angle-proposals":
      return <AngleProposalsDemo />;
    case "ad-formats":
      return <AdFormatsDemo />;
    case "ad-performance":
      return <AdPerformanceDemo />;
    case "screenshot":
      return (
        <MediaSlot
          slot={visual.slot}
          sizes={SCREENSHOT_SIZES}
          className="aspect-[16/10] w-full"
        />
      );
  }
}
