import type { CampaignAdCopy } from "./api/studio";

/** The English label Meta shows on each button; the UI translates it. */
export const META_CALL_TO_ACTION_LABELS: Readonly<
  Record<CampaignAdCopy["callToAction"], string>
> = {
  SHOP_NOW: "Shop now",
  LEARN_MORE: "Learn more",
  ORDER_NOW: "Order now",
  SIGN_UP: "Sign Up",
  GET_OFFER: "Get offer",
  SUBSCRIBE: "Subscribe",
};
