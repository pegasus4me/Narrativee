import { useLanguage } from "../components/providers/language-context";

/** "or" between the email form and the Google button. */
export default function AuthDivider(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <div className="my-7 flex items-center gap-4 text-[15px] text-zinc-500">
      <span aria-hidden="true" className="h-px flex-1 bg-white/10" />
      <span className="lowercase">{t("Or")}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-white/10" />
    </div>
  );
}
