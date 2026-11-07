import Link from "next/link";

export default function BrandLogo({
  className,
  compact = false,
  iconOnly = false,
}: {
  className?: string;
  compact?: boolean;
  iconOnly?: boolean;
}) {
  return (
    <Link
      className={`flex w-max items-center gap-2 font-sf-rounded font-semibold leading-none tracking-[-0.04em] ${compact ? "text-[21px]" : "text-[25px] lg:text-[28px]"} ${className ?? ""}`}
      href="/"
      aria-label="Narrativee home"
    >
      <span
        aria-hidden="true"
        className={`aspect-[623/408] shrink-0 bg-tertiary ${compact ? "w-7" : "w-8 lg:w-10"}`}
        style={{
          mask: "url(/narrativee-mark.svg) center / contain no-repeat",
        }}
      />
      {!iconOnly && <span>narrativee</span>}
    </Link>
  );
}
