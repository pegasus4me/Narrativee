import { meteredOpenAI } from "../usage/openai";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import {
  brandDiagnosisSchema,
  competitorAnalysisSchema,
  type BrandDiagnosis,
  type CompetitorAnalysis,
} from "./analysis.schema";
import type { FirecrawlDocument } from "./firecrawl.client";
import {
  runCompetitorDiscovery,
  type CompetitorDiscoveryTools,
  type DiscoveredCompetitor,
} from "../competitors";
import BRAND_DIAGNOSIS_SYSTEM_PROMPT from "./prompts/brand-diagnosis.prompt";
import { COMPETITOR_COMPARISON_PROMPT } from "./prompts/competitor-research.prompt";

export class OpenAIBrandSynthesizer {
  private readonly client: OpenAI;

  /** `client` replaces the metered one for callers with no account to bill, such as the public ad check. */
  constructor(
    apiKey: string,
    private readonly model = "gpt-6-luna",
    client?: OpenAI,
  ) {
    this.client = client ?? meteredOpenAI({ apiKey });
  }

  async synthesize(
    url: string,
    document: FirecrawlDocument,
  ): Promise<BrandDiagnosis> {
    const branding = document.branding ?? null;
    const brandingExcerpt = JSON.stringify(branding);
    const response = await this.client.responses.parse({
      model: this.model,
      reasoning: { effort: "low" },
      input: [
        { role: "system", content: BRAND_DIAGNOSIS_SYSTEM_PROMPT },
        {
          role: "user",
          content: JSON.stringify({
            url,
            title: document.metadata?.title ?? "",
            description: document.metadata?.description ?? "",
            // Keep the full prompt comfortably below the model's 32k input cap.
            markdown: document.markdown?.slice(0, 20_000) ?? "",
            branding: brandingExcerpt.length <= 12_000 ? branding : null,
          }),
        },
      ],
      text: {
        format: zodTextFormat(brandDiagnosisSchema, "brand_diagnosis"),
      },
    });

    if (!response.output_parsed) {
      throw new Error("OpenAI returned no structured brand diagnosis");
    }

    return response.output_parsed;
  }

  /** Names up to ten competitors and picks each one's Meta page; see runCompetitorDiscovery. */
  async discoverCompetitors(
    companyUrl: string,
    diagnosis: BrandDiagnosis,
    tools: CompetitorDiscoveryTools,
  ): Promise<DiscoveredCompetitor[]> {
    return runCompetitorDiscovery({
      client: this.client,
      model: this.model,
      companyUrl,
      diagnosis,
      tools,
    });
  }

  async compareCompetitors(
    companyUrl: string,
    diagnosis: BrandDiagnosis,
    competitors: Array<{ url: string; document: FirecrawlDocument }>,
  ): Promise<CompetitorAnalysis> {
    // Bound homepage excerpts across the selection; the transport counts the full request.
    const markdownLimit = Math.min(
      20_000,
      Math.floor(60_000 / competitors.length),
    );
    const evidence = competitors.map(({ url, document }, index) => ({
      url,
      title: document.metadata?.title ?? "",
      description: document.metadata?.description ?? "",
      markdown: document.markdown?.slice(0, markdownLimit) ?? "",
      branding: document.branding ?? null,
      screenshotIndex: usableScreenshot(document.screenshot) ? index : null,
    }));

    const content: Array<
      | { type: "input_text"; text: string }
      | { type: "input_image"; image_url: string; detail: "low" }
    > = [
      {
        type: "input_text",
        text: JSON.stringify({ companyUrl, diagnosis, competitors: evidence }),
      },
    ];
    competitors.forEach(({ document }, index) => {
      const screenshot = usableScreenshot(document.screenshot);
      if (screenshot) {
        content.push({
          type: "input_text",
          text: `Screenshot ${index}: ${competitors[index]?.url}`,
        });
        content.push({
          type: "input_image",
          image_url: screenshot,
          detail: "low",
        });
      }
    });

    const response = await this.client.responses.parse({
      model: this.model,
      reasoning: { effort: "high" },
      input: [
        {
          role: "system",
          content: COMPETITOR_COMPARISON_PROMPT,
        },
        { role: "user", content },
      ],
      text: {
        format: zodTextFormat(competitorAnalysisSchema, "competitor_analysis"),
      },
    });

    if (!response.output_parsed) {
      throw new Error("OpenAI returned no structured competitor analysis");
    }

    return response.output_parsed;
  }
}

function usableScreenshot(screenshot: string | undefined): string | null {
  if (!screenshot) return null;
  if (
    /^https:\/\//i.test(screenshot) ||
    /^data:image\/(?:png|jpeg|webp);base64,/i.test(screenshot)
  ) {
    return screenshot;
  }
  return null;
}
