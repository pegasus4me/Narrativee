import Link from "next/link";
import { useLanguage } from "../components/providers/language-context";

/** Consent line under the auth forms; `lead` says what the visitor is doing ("By signing in…"). */
export default function AuthLegal({ lead }: { lead: string }): React.ReactNode {
  const { t } = useLanguage();
  return (
    <p className="mt-8 text-center text-[15px] leading-6 text-zinc-400">
      {t(lead)}{" "}
      <Link
        href="/privacy"
        className="font-semibold text-zinc-200 hover:underline"
      >
        {t("Privacy Policy")}
      </Link>
      .
    </p>
  );
}
