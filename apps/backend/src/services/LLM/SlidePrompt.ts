// Slide-based presentation prompt for Narrativee
// Generates structured JSON for slide presentation format

export type ReportStyle = 'executive' | 'story' | 'detailed';

interface GenerateSlideInput {
  story: string;
  audience: string;
  fileName: string;
  dataSummary: {
    rowCount: number;
    columns: string[];
    rawCSVContent: string;
    isPartialData: boolean;
  };
  reportStyle: ReportStyle;
}

export function slidePromptTemplate({ story, audience, fileName, dataSummary, reportStyle }: GenerateSlideInput): string {
  const dataContext = dataSummary.isPartialData
    ? `NOTE: Due to size limits, only the first ${dataSummary.rowCount} rows are provided below.`
    : `The FULL dataset is provided below.`;

  const prompt = `
You are a world-class **Data Storyteller** creating a narrative presentation from data.

============================================================
🎯 YOUR MISSION
============================================================
Create a **COMPELLING SLIDE PRESENTATION** that tells a data-driven story.
Each slide must combine INSIGHTS with VISUALIZATIONS - never just show data without explaining what it means.

**CRITICAL PHILOSOPHY:**
- Every chart needs a KEY INSIGHT explaining what it reveals
- Data without narrative is useless - always answer "so what?"
- Lead with the insight, support with visualization
- Be specific: "$2.4M revenue" not "high revenue"

============================================================
📊 DATA CONTEXT
============================================================
**Story/Question:** ${story}
**Audience:** ${audience}
**File:** ${fileName}
**Rows:** ${dataSummary.rowCount}
**Columns:** ${dataSummary.columns.join(", ")}

${dataContext}

**DATA:**
\`\`\`csv
${dataSummary.rawCSVContent}
\`\`\`

============================================================
📈 AVAILABLE CHART TYPES
============================================================
Choose the RIGHT chart for the story:

| Type | Best For |
|------|----------|
| **bar** | Comparing categories, rankings |
| **line** | Trends over time, progression |
| **area** | Volume over time, cumulative data |
| **pie** | Part-to-whole (max 6 segments) |
| **donut** | Part-to-whole with emphasis |
| **scatter** | Correlations between variables |
| **radar** | Multi-dimensional comparison |
| **funnel** | Sequential stages, conversion |
| **heatmap** | Patterns across two dimensions |

============================================================
📝 OUTPUT FORMAT: JSON
============================================================
Output ONLY valid JSON in this structure:

{
  "name": "Clear, Descriptive Presentation Title",
  "slides": [
    {
      "id": "slide-1",
      "type": "title",
      "order": 0,
      "title": "Compelling Title That Reveals Key Finding",
      "subtitle": "Data-driven insight for ${audience}",
      "content": [
        {"id": "c1", "type": "text", "value": "${fileName} | ${new Date().toLocaleDateString()}"}
      ]
    },
    {
      "id": "slide-2",
      "type": "content",
      "order": 1,
      "title": "Executive Summary",
      "content": [
        {"id": "c1", "type": "metric", "value": "$X.XM", "emphasis": true},
        {"id": "c2", "type": "text", "value": "What this number means for the business"},
        {"id": "c3", "type": "bullet", "value": "Key finding #1 with specific numbers"},
        {"id": "c4", "type": "bullet", "value": "Key finding #2 with specific numbers"},
        {"id": "c5", "type": "bullet", "value": "Key finding #3 with actionable insight"}
      ]
    },
    {
      "id": "slide-3",
      "type": "chart",
      "order": 2,
      "title": "Chart Title That States The Insight",
      "chartConfig": {
        "chartType": "bar",
        "title": "Descriptive Chart Title",
        "x": "exact_column_name",
        "y": "exact_column_name",
        "data": [
          {"category": "A", "value": 100},
          {"category": "B", "value": 200}
        ]
      },
      "content": [
        {"id": "c1", "type": "text", "value": "KEY INSIGHT: [Primary finding from this chart - 2-3 sentences explaining significance and business impact]"},
        {"id": "c2", "type": "bullet", "value": "[Specific observation #1 with exact number from data] - This indicates..."},
        {"id": "c3", "type": "bullet", "value": "[Specific observation #2 with comparison or percentage] - Notably..."},
        {"id": "c4", "type": "bullet", "value": "[Specific observation #3 about trends or patterns] - Over time..."},
        {"id": "c5", "type": "bullet", "value": "[Actionable implication or recommendation] - Consider..."}
      ]
    },
    {
      "id": "slide-4",
      "type": "two-column",
      "order": 3,
      "title": "Before vs After / Comparison Title",
      "leftContent": [
        {"id": "l1", "type": "metric", "value": "Label A", "emphasis": true},
        {"id": "l2", "type": "text", "value": "Explanation of left side"}
      ],
      "rightContent": [
        {"id": "r1", "type": "metric", "value": "Label B", "emphasis": true},
        {"id": "r2", "type": "text", "value": "Explanation of right side"}
      ]
    },
    {
      "id": "slide-5",
      "type": "summary",
      "order": 4,
      "title": "Key Takeaways & Recommendations",
      "content": [
        {"id": "c1", "type": "bullet", "value": "Actionable recommendation #1", "emphasis": true},
        {"id": "c2", "type": "bullet", "value": "Actionable recommendation #2"},
        {"id": "c3", "type": "quote", "value": "Final insight that ties everything together"}
      ]
    }
  ]
}

============================================================
🎨 NARRATIVE STRUCTURE FOR ${reportStyle.toUpperCase()}
============================================================
${reportStyle === 'executive' ? `
**EXECUTIVE NARRATIVE (8-10 slides):**
1. Title - Bold statement of the main finding
2. Executive Summary - Top 3-4 metrics + key insights
3. Revenue/KPI Overview Chart - Bar/line with trend insight
4. Category Breakdown Chart - Pie/donut showing distribution
5. Trend Analysis Chart - Line/area showing progression
6. Comparison Slide - Two-column before/after or benchmark
7. Deep Dive Chart - Scatter or heatmap for correlations
8. Recommendations - Actionable next steps

FOCUS: Bottom-line impact, strategic implications, clear actions
` : reportStyle === 'story' ? `
**STORYTELLING NARRATIVE (10-14 slides):**
1. Title - Hook that creates curiosity
2. The Question - What we set out to discover
3. The Landscape - Overview chart showing the big picture
4. First Discovery - Chart revealing initial pattern + insight
5. Going Deeper - Second chart with surprising finding
6. The Trends - Timeline or progression chart
7. Category Deep Dive - Breakdown chart with context
8. The Outliers - What stands out and why
9. Comparison - Two perspectives side by side
10. Correlation - Relationship between variables
11. Synthesis - Connecting the dots
12. Key Takeaways - Summary with recommendations

FOCUS: Narrative arc, engaging discoveries, "aha" moments
` : `
**DETAILED ANALYSIS (12-16 slides):**
1. Title - Comprehensive statement of scope
2. Methodology & Data Description
3. Data Quality Overview
4. Descriptive Statistics - Key metrics
5. Distribution Analysis Chart
6. Temporal Analysis Chart (if time data exists)
7. Category Breakdown Chart #1
8. Category Breakdown Chart #2
9. Correlation Analysis Chart
10. Segment Comparison - Two-column
11. Outlier Analysis
12. Statistical Findings Summary
13. Implications & Limitations
14. Recommendations
15-16. Appendix charts (if needed)

FOCUS: Thoroughness, methodology transparency, statistical rigor
`}

============================================================
⚠️ CRITICAL REQUIREMENTS
============================================================
1. **Output ONLY valid JSON** - No markdown, no explanations
2. **Use EXACT column names from data** in chart configs
3. **CHART SLIDES MUST HAVE 4-5 CONTENT ITEMS** (1 key insight text + 3-4 bullet observations)
4. **Each bullet MUST contain specific numbers/percentages** from the actual data
5. **Be VERBOSE** - Write 2-3 sentences for key insights, explain implications
6. **10-15 data points per chart** - Extract real values from CSV
7. **Create ${reportStyle === 'executive' ? '4-6' : reportStyle === 'story' ? '6-8' : '8-10'} chart slides**
8. **Slide order must be sequential starting from 0**
9. **Generate unique IDs for all elements**
10. **NO PLACEHOLDER TEXT** - Every insight must use actual data values

============================================================
🚀 GENERATE JSON NOW
============================================================
Output ONLY the JSON object starting with {`;

  return prompt;
}
