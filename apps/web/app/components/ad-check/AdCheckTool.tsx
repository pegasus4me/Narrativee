"use client";

import AdCheckCta from "./AdCheckCta";
import AdCheckForm from "./AdCheckForm";
import AdCheckImport from "./AdCheckImport";
import AdCheckLoginGate from "./AdCheckLoginGate";
import AdCheckProgress from "./AdCheckProgress";
import AdCheckReport from "./AdCheckReport";
import { useAdCheck } from "./use-ad-check";

/** The competitor ad check: site form, progress, locked preview or ranked ads, import and the product call to action. */
export default function AdCheckTool(): React.ReactNode {
  const { view, website, isSignedIn, isStarting, error, start, trackLoginClick } =
    useAdCheck();
  const isRunning =
    isStarting ||
    (view !== null && view.step !== "done" && view.step !== "failed");

  return (
    <div className="flex flex-col gap-8">
      <AdCheckForm isDisabled={isRunning} onSubmit={(next) => void start(next)} />
      <div aria-live="polite" className="flex flex-col gap-8">
        {(error ?? view?.error) && (
          <p role="alert" className="m-0 rounded-2xl bg-[#fdf1f1] p-4 text-[#8f1d1d]">
            {error ?? view?.error}
          </p>
        )}
        {view && isRunning && <AdCheckProgress step={view.step} />}
        {view?.step === "done" && view.reports === null && view.totals && (
          <AdCheckLoginGate
            competitorNames={view.competitors.map(({ name }) => name)}
            adCount={view.totals.ads}
            onLogin={trackLoginClick}
          />
        )}
        {view?.step === "done" && view.reports && (
          <>
            {view.reports.map((report) => (
              <AdCheckReport key={report.name} report={report} />
            ))}
            {isSignedIn && (
              <AdCheckImport
                checkId={view.id}
                competitorCount={view.reports.length}
                website={website}
              />
            )}
            <p className="m-0 text-sm text-[#747474]">
              Days live are counted from the start date Meta publishes for each
              ad. An ad that stays live for months is usually one the brand
              keeps paying for, but Meta does not publish spend or results, so
              treat the ranking as a signal and open each ad to judge it.
            </p>
            <AdCheckCta />
          </>
        )}
      </div>
    </div>
  );
}
