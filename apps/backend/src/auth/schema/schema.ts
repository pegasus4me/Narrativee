import type { CampaignContext } from "../../studio/campaign-context";
import type { CampaignGoal } from "../../studio/campaign-goal";
import type { CampaignAdCopy } from "../../studio/campaign/campaign.types";
import type { AdReference } from "../../ad-references/ad-references.types";
import type {
  SocialInsight,
  SocialPost,
} from "../../competitors/social-spying.types";
import type {
  MentionAnalysis,
  SocialHandles,
} from "../../Brand/brand-listening/brand-listening.types";
import type {
  TrendAnalysis,
  TrendTerms,
} from "../../market-trends/market-trends.types";
import type {
  CampaignSetup,
  ProposalEvidence,
  ProposalStatus,
  StrategyMemo,
} from "../../strategist/strategist.types";
import { relations, sql } from "drizzle-orm";
import type {
  VisualApproval,
  ApprovalStatus,
} from "../../studio/visual-approval.types";
import {
  boolean,
  check,
  bigserial,
  bigint,
  date,
  integer,
  index,
  foreignKey,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  uniqueIndex,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

export const user = pgTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("emailVerified").notNull(),
    image: text("image"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().notNull(),
    trialCreditsRemaining: integer("trial_credits_remaining")
      .default(2000)
      .notNull(),
    trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }).default(
      sql`now() + interval '336 hours'`,
    ),
  },
  (table) => [
    check(
      "user_trial_credits_remaining_check",
      sql`${table.trialCreditsRemaining} >= 0`,
    ),
  ],
);

export const onboardingProfile = pgTable("onboarding_profile", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  workspaceType: text("workspace_type").notNull(),
  workspaceName: text("workspace_name").notNull(),
  agencySize: text("agency_size"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expiresAt").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("accountId").notNull(),
  providerId: text("providerId").notNull(),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  accessTokenExpiresAt: timestamp("accessTokenExpiresAt"),
  refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const waitlistEntry = pgTable("waitlist_entry", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  utmSource: text("utm_source"),
  utmMedium: text("utm_medium"),
  utmCampaign: text("utm_campaign"),
  utmContent: text("utm_content"),
  utmTerm: text("utm_term"),
  fbclid: text("fbclid"),
  surveyRole: text("survey_role"),
  surveyFirstUseCase: text("survey_first_use_case"),
  surveyCurrentWorkflow: text("survey_current_workflow"),
  surveyMainPain: text("survey_main_pain"),
  surveyFounderConversation: boolean("survey_founder_conversation"),
  surveyCompletedAt: timestamp("survey_completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/** The email of an account that ran the full competitor ad check, with what it last checked. */
export const adCheckLead = pgTable("ad_check_lead", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  /** The brand site the account last checked. */
  url: text("url").notNull().default(""),
  competitors: jsonb("competitors").$type<string[]>().notNull(),
  country: text("country").notNull(),
  runs: integer("runs").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  lastRunAt: timestamp("last_run_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const brand = pgTable(
  "brand",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    url: text("url"),
    creationKeyHash: text("creation_key_hash").unique(),
    guestTokenHash: text("guest_token_hash"),
    // Opted in from the workspace header; the daily competitor-spying task reads competitors' new ads.
    competitorSpying: boolean("competitor_spying").default(false).notNull(),
    // Null until brand listening first reads them from the scanned homepage's links.
    socialHandles: jsonb("social_handles").$type<SocialHandles>(),
    // Category searches market trends watch; chosen once by the model, null until then.
    trendTerms: jsonb("trend_terms").$type<TrendTerms>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("brand_user_created_idx").on(table.userId, table.createdAt),
  ],
);

export const metaConnection = pgTable("meta_connection", {
  brandId: uuid("brand_id")
    .primaryKey()
    .references(() => brand.id, { onDelete: "cascade" }),
  metaUserId: text("meta_user_id").notNull(),
  metaUserName: text("meta_user_name").notNull(),
  encryptedAccessToken: text("encrypted_access_token").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  adAccountId: text("ad_account_id"),
  adAccountName: text("ad_account_name"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const metaOauthState = pgTable(
  "meta_oauth_state",
  {
    stateHash: text("state_hash").primaryKey(),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
  },
  (table) => [
    index("meta_oauth_state_brand_idx").on(table.brandId),
    index("meta_oauth_state_user_idx").on(table.userId),
    index("meta_oauth_state_expiry_idx").on(table.expiresAt),
  ],
);

export const brandBrainItem = pgTable(
  "brand_brain_item",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    category: text("category").notNull(),
    content: text("content").notNull(),
    source: text("source").default("user").notNull(),
    sourceKey: text("source_key"),
    sourceUrl: text("source_url"),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (table) => [
    index("brand_brain_item_brand_idx").on(table.brandId, table.createdAt),
    uniqueIndex("brand_brain_item_source_idx").on(
      table.brandId,
      table.sourceKey,
    ),
  ],
);

export const brandProduct = pgTable(
  "brand_product",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (table) => [
    index("brand_product_brand_idx").on(table.brandId, table.createdAt),
    uniqueIndex("brand_product_id_brand_idx").on(table.id, table.brandId),
  ],
);

/** A brand's competitor, found by the onboarding scan agent or added by the user. */
export const brandCompetitor = pgTable(
  "brand_competitor",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    // Pulls exactly this advertiser's ads from the Meta Ad Library, without keyword noise.
    metaPageId: text("meta_page_id"),
    domain: text("domain"),
    tiktokHandle: text("tiktok_handle"),
    type: text("type", { enum: ["direct", "substitute"] }).notNull(),
    source: text("source", { enum: ["agent", "user"] }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    // Archived rather than deleted, so a later scan does not bring back a removed competitor.
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (table) => [
    index("brand_competitor_brand_idx").on(table.brandId, table.createdAt),
  ],
);

/** A competitor's Meta ad, stored the first time the competitor-spying task sees it. */
export const competitorAd = pgTable(
  "competitor_ad",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    competitorId: uuid("competitor_id")
      .notNull()
      .references(() => brandCompetitor.id, { onDelete: "cascade" }),
    metaAdId: text("meta_ad_id").notNull(),
    ad: jsonb("ad").$type<AdReference>().notNull(),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    /** The last monitoring pass that still found the ad running; its stored image link is that fresh. */
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("competitor_ad_competitor_meta_idx").on(
      table.competitorId,
      table.metaAdId,
    ),
    index("competitor_ad_brand_seen_idx").on(table.brandId, table.firstSeenAt),
  ],
);

/** A viral social post the social-spying task decoded, stored the first time it is seen for a brand. */
export const socialFind = pgTable(
  "social_find",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    // Null for posts found by searching the brand's category rather than a saved competitor.
    competitorId: uuid("competitor_id").references(() => brandCompetitor.id, {
      onDelete: "set null",
    }),
    platform: text("platform", { enum: ["tiktok"] }).notNull(),
    postId: text("post_id").notNull(),
    source: text("source", { enum: ["competitor", "category"] }).notNull(),
    post: jsonb("post").$type<SocialPost>().notNull(),
    insight: jsonb("insight").$type<SocialInsight>().notNull(),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("social_find_brand_post_idx").on(
      table.brandId,
      table.platform,
      table.postId,
    ),
    index("social_find_brand_seen_idx").on(table.brandId, table.firstSeenAt),
  ],
);

/** Something said about the brand on its own socials, Trustpilot or Reddit, stored the first time brand listening reads it. */
export const brandMention = pgTable(
  "brand_mention",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    source: text("source", {
      enum: ["instagram", "tiktok", "trustpilot", "reddit"],
    }).notNull(),
    externalId: text("external_id").notNull(),
    url: text("url").notNull(),
    text: text("text").notNull(),
    rating: integer("rating"),
    likes: integer("likes").default(0).notNull(),
    // The post a comment answers, or a Reddit thread's subreddit and title.
    context: text("context"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    // Null until the model has read the mention.
    analysis: jsonb("analysis").$type<MentionAnalysis>(),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("brand_mention_source_idx").on(
      table.brandId,
      table.source,
      table.externalId,
    ),
    index("brand_mention_brand_seen_idx").on(table.brandId, table.firstSeenAt),
  ],
);

/** A search rising in the brand's category on Google Trends, stored the first time it is seen. */
export const marketTrend = pgTable(
  "market_trend",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    term: text("term").notNull(),
    query: text("query").notNull(),
    growth: integer("growth").notNull(),
    isBreakout: boolean("is_breakout").default(false).notNull(),
    geo: text("geo").notNull(),
    url: text("url").notNull(),
    // Null until the model has read the search.
    analysis: jsonb("analysis").$type<TrendAnalysis>(),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("market_trend_query_idx").on(table.brandId, table.query),
    index("market_trend_brand_seen_idx").on(table.brandId, table.firstSeenAt),
  ],
);

export const brandBrainAsset = pgTable(
  "brand_brain_asset",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    productId: uuid("product_id"),
    kind: text("kind").notNull(),
    category: text("category").notNull(),
    caption: text("caption").default("").notNull(),
    source: text("source").default("user").notNull(),
    sourceKey: text("source_key"),
    sourceUrl: text("source_url"),
    objectKey: text("object_key").notNull().unique(),
    filename: text("filename").notNull(),
    mimeType: text("mime_type").notNull(),
    bytes: integer("bytes").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (table) => [
    foreignKey({
      name: "brand_brain_asset_product_brand_fk",
      columns: [table.productId, table.brandId],
      foreignColumns: [brandProduct.id, brandProduct.brandId],
    }).onDelete("cascade"),
    index("brand_brain_asset_product_idx").on(table.productId),
    index("brand_brain_asset_brand_idx").on(table.brandId, table.createdAt),
    uniqueIndex("brand_brain_asset_source_idx").on(
      table.brandId,
      table.sourceKey,
    ),
  ],
);

export const siteAnalysis = pgTable(
  "site_analysis",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    brandId: uuid("brand_id").references(() => brand.id, {
      onDelete: "cascade",
    }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    url: text("url").notNull(),
    status: text("status").default("queued").notNull(),
    progress: integer("progress").default(0).notNull(),
    rawDocument: jsonb("raw_document"),
    diagnosis: jsonb("diagnosis"),
    competitorCandidates: jsonb("competitor_candidates"),
    selectedCompetitorUrls: jsonb("selected_competitor_urls"),
    competitorAnalysis: jsonb("competitor_analysis"),
    error: text("error"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("site_analysis_brand_idx").on(table.brandId)],
);

export const discoveryMessage = pgTable(
  "discovery_message",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    analysisId: uuid("analysis_id")
      .notNull()
      .references(() => siteAnalysis.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("discovery_message_analysis_created_idx").on(
      table.analysisId,
      table.createdAt,
    ),
  ],
);

export const brandAgentSettings = pgTable(
  "brand_agent_settings",
  {
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    agent: text("agent").$type<"research" | "brand" | "creator">().notNull(),
    model: text("model"),
    imageModel: text("image_model"),
    videoModel: text("video_model"),
    responseLength: text("response_length")
      .$type<"brief" | "balanced" | "detailed">()
      .default("balanced")
      .notNull(),
    instructions: text("instructions").default("").notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.brandId, table.agent] })],
);

export const studioCampaign = pgTable(
  "studio_campaign",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    goal: text("goal").$type<CampaignGoal>(),
    context: jsonb("context").$type<CampaignContext>().notNull().default({}),
    shareToken: text("share_token"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("studio_campaign_share_token_idx").on(table.shareToken),
    check(
      "studio_campaign_goal_check",
      sql`${table.goal} IN ('sales', 'launch', 'leads', 'awareness')`,
    ),
    check(
      "studio_campaign_context_object_check",
      sql`jsonb_typeof(${table.context}) = 'object'`,
    ),
    index("studio_campaign_user_idx").on(table.userId),
    index("studio_campaign_brand_idx").on(table.brandId),
    uniqueIndex("studio_campaign_owner_idx").on(
      table.id,
      table.brandId,
      table.userId,
    ),
    check(
      "studio_campaign_title_check",
      sql`length(trim(${table.title})) BETWEEN 1 AND 100`,
    ),
  ],
);

export const studioProject = pgTable(
  "studio_project",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => brandProduct.id, {
      onDelete: "set null",
    }),
    title: text("title"),
    workflowEnabled: boolean("workflow_enabled").default(false).notNull(),
    campaignId: uuid("campaign_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("studio_project_user_idx").on(table.userId),
    index("studio_project_brand_idx").on(table.brandId),
    index("studio_project_campaign_idx").on(table.campaignId),
    foreignKey({
      name: "studio_project_campaign_fk",
      columns: [table.campaignId, table.brandId, table.userId],
      foreignColumns: [
        studioCampaign.id,
        studioCampaign.brandId,
        studioCampaign.userId,
      ],
    }),
  ],
);

export const studioMessage = pgTable(
  "studio_message",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigserial("sequence", { mode: "number" }).notNull(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => studioProject.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    agent: text("agent").$type<"research" | "brand" | "creator">(),
    thread: text("thread")
      .$type<"team" | "research" | "brand" | "creator">()
      .default("team")
      .notNull(),
    content: text("content").notNull(),
    approvalData: jsonb("approval_data").$type<VisualApproval>(),
    approvalStatus: text("approval_status").$type<ApprovalStatus>(),
    approvedBy: text("approved_by").references(() => user.id, {
      onDelete: "set null",
    }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("studio_message_project_sequence_idx").on(
      table.projectId,
      table.sequence,
    ),
    index("studio_message_thread_sequence_idx").on(
      table.projectId,
      table.thread,
      table.sequence,
    ),
  ],
);

export const studioCanvas = pgTable("studio_canvas", {
  projectId: uuid("project_id")
    .primaryKey()
    .references(() => studioProject.id, { onDelete: "cascade" }),
  snapshot: jsonb("snapshot").notNull(),
  revision: integer("revision").default(1).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const studioAsset = pgTable(
  "studio_asset",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => studioProject.id, { onDelete: "cascade" }),
    objectKey: text("object_key").notNull().unique(),
    mimeType: text("mime_type").notNull(),
    bytes: integer("bytes").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    // Meta primary text, headline and button written with a generated creative.
    adCopy: jsonb("ad_copy").$type<CampaignAdCopy>(),
    // "upload": added by the owner or imported as an ad reference, never a generated creative.
    source: text("source")
      .$type<"generated" | "upload">()
      .notNull()
      .default("generated"),
    // Set when the owner keeps this creative in their favorites.
    favoritedAt: timestamp("favorited_at", { withTimezone: true }),
    // Set on a video animated from this project's generated static creative.
    animatedFrom: uuid("animated_from").references(
      (): AnyPgColumn => studioAsset.id,
      { onDelete: "cascade" },
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("studio_asset_project_idx").on(table.projectId)],
);

export const creativeAdLink = pgTable(
  "creative_ad_link",
  {
    assetId: uuid("asset_id")
      .notNull()
      .references(() => studioAsset.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    metaAdId: text("meta_ad_id").notNull(),
    method: text("method").$type<"filename" | "code" | "manual">().notNull(),
    // Set for filename links; ties the creative to its image-level numbers inside multi-image ads.
    imageHash: text("image_hash"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.assetId, table.metaAdId] }),
    index("creative_ad_link_brand_idx").on(table.brandId),
    check(
      "creative_ad_link_method_check",
      sql`${table.method} IN ('filename', 'code', 'manual')`,
    ),
  ],
);

export const metaAdInsightDaily = pgTable(
  "meta_ad_insight_daily",
  {
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    metaAdId: text("meta_ad_id").notNull(),
    date: date("date").notNull(),
    adName: text("ad_name").notNull(),
    currency: text("currency").notNull(),
    spend: numeric("spend").notNull(),
    impressions: bigint("impressions", { mode: "number" }).notNull(),
    clicks: bigint("clicks", { mode: "number" }).notNull(),
    purchases: numeric("purchases").notNull(),
    purchaseValue: numeric("purchase_value").notNull(),
    attributionSetting: text("attribution_setting"),
    syncedAt: timestamp("synced_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.brandId, table.metaAdId, table.date] }),
  ],
);

export const metaAdImageInsightDaily = pgTable(
  "meta_ad_image_insight_daily",
  {
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    metaAdId: text("meta_ad_id").notNull(),
    imageHash: text("image_hash").notNull(),
    date: date("date").notNull(),
    spend: numeric("spend").notNull(),
    impressions: bigint("impressions", { mode: "number" }).notNull(),
    clicks: bigint("clicks", { mode: "number" }).notNull(),
    purchases: numeric("purchases").notNull(),
    purchaseValue: numeric("purchase_value").notNull(),
    syncedAt: timestamp("synced_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.brandId, table.metaAdId, table.imageHash, table.date],
    }),
  ],
);

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}));

// OAuth clients and tokens for the MCP server; field names follow Better Auth's mcp plugin.
export const oauthApplication = pgTable("oauth_application", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  icon: text("icon"),
  metadata: text("metadata"),
  clientId: text("clientId").notNull().unique(),
  clientSecret: text("clientSecret"),
  redirectUrls: text("redirectUrls").notNull(),
  type: text("type").notNull(),
  disabled: boolean("disabled").default(false),
  userId: text("userId").references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const oauthAccessToken = pgTable("oauth_access_token", {
  id: text("id").primaryKey(),
  accessToken: text("accessToken").notNull().unique(),
  refreshToken: text("refreshToken").notNull().unique(),
  accessTokenExpiresAt: timestamp("accessTokenExpiresAt").notNull(),
  refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt").notNull(),
  clientId: text("clientId")
    .notNull()
    .references(() => oauthApplication.clientId, { onDelete: "cascade" }),
  userId: text("userId").references(() => user.id, { onDelete: "cascade" }),
  scopes: text("scopes").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const oauthConsent = pgTable("oauth_consent", {
  id: text("id").primaryKey(),
  clientId: text("clientId")
    .notNull()
    .references(() => oauthApplication.clientId, { onDelete: "cascade" }),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  scopes: text("scopes").notNull(),
  consentGiven: boolean("consentGiven").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

// Billing tables use the same database as auth. Ledger mutations are short, account-locked SQL transactions.
export const billingAccount = pgTable("billing_account", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  customerId: text("customer_id").unique(),
  subscriptionId: text("subscription_id").unique(),
  plan: text("plan").notNull().default("trial"),
  status: text("status").notNull().default("trial"),
  interval: text("interval"),
  anchor: timestamp("anchor", { withTimezone: true }),
  paidUntil: timestamp("paid_until", { withTimezone: true }),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  checkoutId: text("checkout_id"),
  checkoutUrl: text("checkout_url"),
  checkoutExpiresAt: timestamp("checkout_expires_at", { withTimezone: true }),
  checkoutKey: text("checkout_key"),
  checkoutPlan: text("checkout_plan"),
  checkoutInterval: text("checkout_interval"),
  checkoutReturnPath: text("checkout_return_path"),
  upgradeKey: text("upgrade_key"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
export const creditBucket = pgTable(
  "credit_bucket",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => billingAccount.userId, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    allowance: bigint("allowance", { mode: "number" }).notNull(),
    spent: bigint("spent", { mode: "number" }).notNull().default(0),
    reserved: bigint("reserved", { mode: "number" }).notNull().default(0),
    revoked: boolean("revoked").notNull().default(false),
  },
  (table) => [
    index("credit_bucket_user_expiry").on(table.userId, table.expiresAt),
    check("credit_bucket_allowance_check", sql`${table.allowance}>=0`),
    check("credit_bucket_spent_check", sql`${table.spent}>=0`),
    check("credit_bucket_reserved_check", sql`${table.reserved}>=0`),
  ],
);
export const billableOperation = pgTable(
  "billable_operation",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => billingAccount.userId, { onDelete: "cascade" }),
    requestKey: text("request_key").notNull(),
    action: text("action").notNull(),
    status: text("status").notNull().default("running"),
    delivered: boolean("delivered").notNull().default(false),
    result: jsonb("result"),
    error: text("error"),
    startedAt: timestamp("started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    heartbeatAt: timestamp("heartbeat_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("billable_operation_user_id_request_key_key").on(
      table.userId,
      table.requestKey,
    ),
    index("billable_operation_stale")
      .on(table.heartbeatAt)
      .where(sql`${table.status}='running'`),
  ],
);
export const providerCall = pgTable(
  "provider_call",
  {
    id: text("id").primaryKey(),
    operationId: text("operation_id")
      .notNull()
      .references(() => billableOperation.id, { onDelete: "cascade" }),
    bucketId: text("bucket_id")
      .notNull()
      .references(() => creditBucket.id),
    model: text("model").notNull(),
    rates: jsonb("rates").notNull(),
    reserved: bigint("reserved", { mode: "number" }).notNull(),
    cost: bigint("cost", { mode: "number" }),
    usage: jsonb("usage"),
    status: text("status").notNull().default("reserved"),
    absorbed: bigint("absorbed", { mode: "number" }).notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("provider_call_operation").on(table.operationId),
    index("provider_call_bucket").on(table.bucketId),
  ],
);
export const stripeEvent = pgTable(
  "stripe_event",
  {
    id: text("id").primaryKey(),
    type: text("type").notNull(),
    payload: jsonb("payload").notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    error: text("error"),
    attempts: integer("attempts").notNull().default(0),
  },
  (table) => [
    index("stripe_event_pending")
      .on(table.receivedAt)
      .where(sql`${table.processedAt} IS NULL`),
  ],
);
export const billingPayment = pgTable(
  "billing_payment",
  {
    invoiceId: text("invoice_id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => billingAccount.userId),
    subscriptionId: text("subscription_id").notNull(),
    periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
    periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
    plan: text("plan").notNull(),
    revoked: boolean("revoked").notNull().default(false),
  },
  (table) => [index("billing_payment_user").on(table.userId, table.periodEnd)],
);

/** One autopilot strategist review of a brand: what changed and the running strategy after it. */
export const strategistReview = pgTable(
  "strategist_review",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    note: text("note").notNull(),
    strategy: jsonb("strategy").$type<StrategyMemo>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("strategist_review_brand_idx").on(table.brandId, table.createdAt)],
);

/** A test the strategist proposed; the brand starts or dismisses it. */
export const strategistProposal = pgTable(
  "strategist_proposal",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    // Null for a test proposed in the conversation rather than by a daily review.
    reviewId: uuid("review_id").references(() => strategistReview.id, {
      onDelete: "cascade",
    }),
    productId: uuid("product_id").references(() => brandProduct.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    angle: text("angle").notNull(),
    whyNow: text("why_now").notNull(),
    hypothesis: text("hypothesis").notNull(),
    winSignal: text("win_signal").notNull(),
    evidence: jsonb("evidence").$type<ProposalEvidence[]>().notNull(),
    // Set for a test set up in the conversation; a daily proposal has none.
    campaign: jsonb("campaign").$type<CampaignSetup>(),
    status: text("status").$type<ProposalStatus>().default("open").notNull(),
    campaignId: uuid("campaign_id").references(() => studioCampaign.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
  },
  (table) => [
    index("strategist_proposal_brand_idx").on(
      table.brandId,
      table.status,
      table.createdAt,
    ),
  ],
);

/** One message of the brand's conversation with its strategist. */
export const strategistMessage = pgTable(
  "strategist_message",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brand.id, { onDelete: "cascade" }),
    role: text("role").$type<"brand" | "strategist">().notNull(),
    content: text("content").notNull(),
    choices: text("choices").array().default([]).notNull(),
    proposalId: uuid("proposal_id").references(() => strategistProposal.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("strategist_message_brand_idx").on(table.brandId, table.createdAt),
  ],
);
