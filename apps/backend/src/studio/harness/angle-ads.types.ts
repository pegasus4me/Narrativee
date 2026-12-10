/** Where the ad for one approved angle stands; the server makes it after research. */
export type AngleAdStatus =
  | { readonly state: "queued" }
  | { readonly state: "running" }
  | {
      readonly state: "done";
      /** Advertisers whose ads served as style references. */
      readonly basedOn: readonly string[];
      /** The creatives this angle's ad produced, to read their Meta results; absent on ads made before results were tracked. */
      readonly assetIds?: readonly string[];
    }
  | { readonly state: "failed"; readonly error: string };

/** Each angle's ad, by angle ID. */
export type AngleAds = Readonly<Record<string, AngleAdStatus>>;
