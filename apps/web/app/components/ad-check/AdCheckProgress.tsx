import type { AdCheckStep } from "@/lib/api/ad-check";

const STEPS: readonly { step: AdCheckStep; label: string }[] = [
  { step: "reading_site", label: "Reading your website" },
  { step: "finding_competitors", label: "Finding your closest competitors" },
  { step: "reading_ads", label: "Reading their ads on Meta" },
];

/** Shows which of the three steps the check is on; the whole check takes one to three minutes. */
export default function AdCheckProgress({
  step,
}: Readonly<{ step: AdCheckStep }>): React.ReactNode {
  const current = STEPS.findIndex((item) => item.step === step);
  return (
    <section
      aria-label="Check in progress"
      className="rounded-2xl border border-[#ececec] p-5"
    >
      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {STEPS.map(({ label }, index) => (
          <li
            key={label}
            className={
              index < current
                ? "text-[#747474]"
                : index === current
                  ? "font-semibold"
                  : "text-[#b0b0b0]"
            }
          >
            {index < current ? "Done: " : index === current ? "Now: " : ""}
            {label}
            {index === current ? "…" : ""}
          </li>
        ))}
      </ol>
      <p className="m-0 mt-3 text-sm text-[#747474]">
        This takes one to three minutes. Keep this tab open.
      </p>
    </section>
  );
}
