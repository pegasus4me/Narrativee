import { accountHistory, type AccountHistory } from "./account-history";
import { connectedAdAccount } from "./creative-performance.service";
import { fetchAdsByIds, fetchAdTotals } from "./meta-ads";
import { MetaError } from "./meta-oauth";

const DAY_MS = 86_400_000;
// A year covers seasonal peaks without reading creative that no longer reflects the brand.
const HISTORY_DAYS = 365;

const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

/**
 * Reads the brand's last year of Meta ads and what each returned, digested for the strategist.
 * Null when the brand has no connected ad account or the account has no spend.
 */
export async function readAccountHistory(
  brandId: string,
): Promise<AccountHistory | null> {
  let account;
  try {
    account = await connectedAdAccount(brandId);
  } catch (error) {
    if (error instanceof MetaError && error.status === 409) return null;
    throw error;
  }
  const now = Date.now();
  const period = {
    since: isoDay(now - HISTORY_DAYS * DAY_MS),
    until: isoDay(now),
  };
  const totals = await fetchAdTotals(
    account.token,
    account.accountId,
    period.since,
    period.until,
  );
  const spent = totals.filter(({ spend }) => spend > 0);
  if (!spent.length) return null;
  const ads = await fetchAdsByIds(
    account.token,
    spent.map(({ adId }) => adId),
  );
  return accountHistory(period, spent, ads);
}
