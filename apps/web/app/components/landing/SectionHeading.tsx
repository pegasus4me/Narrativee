import { useLanguage } from "../providers/language-context";

/** Centered optional eyebrow, title and subtitle that open a landing section. */
export default function SectionHeading({
  id,
  eyebrow,
  title,
  subtitle,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  subtitle: string;
}): React.ReactNode {
  const { t } = useLanguage();
  return (
    <div className="mx-auto max-w-[1100px] text-center">
      {eyebrow && (
        <p className="m-0 text-sm font-semibold text-[#8a8a8a]">{t(eyebrow)}</p>
      )}
      <h2
        id={id}
        className={`m-0 text-[48px] font-medium leading-[1.05] tracking-[-0.04em] md:text-[88px] ${eyebrow ? "mt-3" : ""}`}
      >
        {t(title)}
      </h2>
      <p className="m-0 mt-4 text-[19px] leading-[1.5] text-[#525252] dark:text-zinc-400 md:text-[24px]">
        {t(subtitle)}
      </p>
    </div>
  );
}
