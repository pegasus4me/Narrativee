import Link from "next/link";

export default function BrandLogo({
  className,
  compact = false,
  iconOnly = false,
  wordmarkImage = false,
}: {
  className?: string;
  compact?: boolean;
  iconOnly?: boolean;
  wordmarkImage?: boolean;
}) {
  if (wordmarkImage) {
    return (
      <Link
        href="/"
        aria-label="Narrativee home"
        className={`flex items-center gap-2 ${className ?? ""}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icon.svg"
          alt=""
          aria-hidden="true"
          className="h-6 w-auto dark:hidden"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icon_white.svg"
          alt=""
          aria-hidden="true"
          className="hidden h-6 w-auto dark:block"
        />
        {!iconOnly && (
          <>
            <span
              aria-hidden="true"
              className="block aspect-[1880/520] w-28 bg-current"
              style={{ mask: "url(/logo.png) center / contain no-repeat" }}
            />
          </>
        )}
      </Link>
    );
  }

  return (
    <Link
      className={`flex w-max items-center gap-2 font-sf-rounded font-semibold leading-none tracking-[-0.04em] ${compact ? "text-[21px]" : "text-[25px] lg:text-[28px]"} ${className ?? ""}`}
      href="/"
      aria-label="Narrativee home"
    >
      <span
        aria-hidden="true"
        className={`aspect-[623/408] shrink-0 bg-current ${compact ? "w-7" : "w-8 lg:w-10"}`}
        style={{
          mask: "url(/narrativee-mark.svg) center / contain no-repeat",
        }}
      />
      {!iconOnly && <span>narrativee</span>}
    </Link>
  );
}
