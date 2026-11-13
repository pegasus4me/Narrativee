import Link from "next/link";
import { authLink } from "@/lib/auth-destination";

const AD_CHECK_PATH = "/competitor-ad-check";
const BUTTON =
  "inline-flex h-12 items-center justify-center rounded-xl px-6 text-base font-semibold";

/** Shows what the check found and asks the visitor to log in to see the ranked ads. */
export default function AdCheckLoginGate({
  competitorNames,
  adCount,
  onLogin,
}: Readonly<{
  competitorNames: readonly string[];
  adCount: number;
  onLogin: () => void;
}>): React.ReactNode {
  return (
    <section
      aria-labelledby="ad-check-gate-title"
      className="rounded-3xl border border-[#171717] p-5 sm:p-6"
    >
      <h2
        id="ad-check-gate-title"
        className="m-0 text-2xl font-semibold tracking-[-0.03em]"
      >
        We found {competitorNames.length}{" "}
        {competitorNames.length === 1 ? "competitor" : "competitors"} running{" "}
        {adCount} active {adCount === 1 ? "ad" : "ads"}
      </h2>
      <p className="m-0 mt-2 text-[#525252]">
        {competitorNames.join(", ")}. Create a free account or log in to see
        their ads ranked by days live, with the angle each one leads with.
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <Link
          href={authLink("signup", AD_CHECK_PATH)}
          onClick={onLogin}
          className={`${BUTTON} bg-[#171717] text-white hover:bg-black`}
        >
          Create a free account
        </Link>
        <Link
          href={authLink("signin", AD_CHECK_PATH)}
          onClick={onLogin}
          className={`${BUTTON} border border-[#dcdcdc] text-[#171717] hover:bg-[#f5f5f5]`}
        >
          Log in
        </Link>
      </div>
    </section>
  );
}
