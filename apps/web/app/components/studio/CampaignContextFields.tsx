"use client";

import type { CampaignContext } from "@/lib/api/studio";
import { useLanguage } from "../providers/language-context";
import { X } from "lucide-react";
import { countryFlag } from "./country-flag";

const countryCodes =
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(
    " ",
  );
const fieldClass =
  "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground dark:border-transparent dark:bg-[#1e1f23] dark:text-white";

export default function CampaignContextFields({
  value,
  onChange,
  disabled,
}: {
  value: CampaignContext;
  onChange: (value: CampaignContext) => void;
  disabled: boolean;
}) {
  const { language, t } = useLanguage();
  const names = new Intl.DisplayNames([language], { type: "region" });
  const countries = countryCodes
    .map((code) => ({ code, name: names.of(code) ?? code }))
    .sort((a, b) => a.name.localeCompare(b.name, language));
  const markets = value.markets ?? [];
  const setMarkets = (next: string[]) =>
    onChange({ ...value, markets: next.length ? next : undefined });
  return (
    <fieldset
      disabled={disabled}
      className="space-y-4 border-t border-border pt-4 dark:border-transparent"
    >
      <label className="block space-y-1.5 text-sm">
        <span>{t("Target market")}</span>
        <select
          aria-label={t("Target market")}
          className={fieldClass}
          value=""
          onChange={(event) =>
            event.target.value && setMarkets([...markets, event.target.value])
          }
        >
          <option value="">
            {t(markets.length ? "Add a country" : "Use brand context")}
          </option>
          {countries
            .filter((country) => !markets.includes(country.code))
            .map((country) => (
              <option key={country.code} value={country.code}>
                {countryFlag(country.code)} {country.name}
              </option>
            ))}
        </select>
      </label>
      {markets.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {markets.map((code) => (
            <li
              key={code}
              className="flex items-center gap-1 rounded-full border border-border bg-muted py-1 dark:border-transparent pl-3 pr-1 text-sm"
            >
              {countryFlag(code)} {names.of(code) ?? code}
              <button
                type="button"
                aria-label={`${t("Remove")} ${names.of(code) ?? code}`}
                className="rounded-full p-1 text-muted-foreground hover:text-foreground"
                onClick={() =>
                  setMarkets(markets.filter((market) => market !== code))
                }
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm">
          <span>{t("Start date")}</span>
          <input
            aria-label={t("Start date")}
            type="date"
            className={fieldClass}
            value={value.startDate ?? ""}
            required={Boolean(value.endDate)}
            max={value.endDate}
            onChange={(event) =>
              onChange({ ...value, startDate: event.target.value || undefined })
            }
          />
        </label>
        <label className="space-y-1.5 text-sm">
          <span>{t("End date")}</span>
          <input
            aria-label={t("End date")}
            type="date"
            className={fieldClass}
            value={value.endDate ?? ""}
            required={Boolean(value.startDate)}
            min={value.startDate}
            onChange={(event) =>
              onChange({ ...value, endDate: event.target.value || undefined })
            }
          />
        </label>
      </div>
      <label className="block space-y-1.5 text-sm">
        <span>{t("Offer")}</span>
        <select
          aria-label={t("Offer")}
          className={fieldClass}
          value={value.offer ?? ""}
          onChange={(event) =>
            onChange({
              ...value,
              offer: (event.target.value ||
                undefined) as CampaignContext["offer"],
              discountPercent: undefined,
            })
          }
        >
          <option value="">{t("Not specified")}</option>
          <option value="regular_price">{t("Regular price")}</option>
          <option value="promotion">{t("Promotion")}</option>
        </select>
      </label>
      {value.offer === "promotion" && (
        <label className="block space-y-1.5 text-sm">
          <span>{t("Discount percentage (optional)")}</span>
          <input
            aria-label={t("Discount percentage (optional)")}
            type="number"
            min={1}
            max={99}
            step={1}
            className={fieldClass}
            value={value.discountPercent ?? ""}
            placeholder="%"
            onChange={(event) =>
              onChange({
                ...value,
                discountPercent: event.target.value
                  ? Number(event.target.value)
                  : undefined,
              })
            }
          />
        </label>
      )}
    </fieldset>
  );
}
