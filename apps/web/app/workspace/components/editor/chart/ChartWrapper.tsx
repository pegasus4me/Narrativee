"use client";

import React, { Suspense, useEffect, useState } from 'react';

// Lazy load the actual Chart component.
// This ensures 'Chart.tsx' (and Nivo) are NEVER loaded on the server.
const LazyChart = React.lazy(() => import('./Chart'));

// Supports both old format (type) and new slide format (chartType)
// All available chart types
type ChartTypeOption = 'bar' | 'line' | 'area' | 'pie' | 'donut' | 'scatter' | 'radar' | 'funnel' | 'heatmap';

interface ChartConfigInput {
  type?: ChartTypeOption;
  chartType?: ChartTypeOption;
  title?: string;
  xField?: string;
  yField?: string;
  x?: string;  // Alias for xField in slide format
  y?: string;  // Alias for yField in slide format
  data?: any[];
}

// Normalized config with required type
interface NormalizedChartConfig {
  type: ChartTypeOption;
  title?: string;
  xField?: string;
  yField?: string;
  data?: any[];
}

// Normalize config to use consistent field names
function normalizeConfig(config: ChartConfigInput): NormalizedChartConfig {
  return {
    type: config.type || config.chartType || 'bar', // Default to bar if neither specified
    title: config.title,
    xField: config.xField || config.x,
    yField: config.yField || config.y,
    data: config.data,
  };
}

export default function ChartWrapper({ config }: { config: ChartConfigInput }) {
  const [isClient, setIsClient] = useState(false);

  // Normalize the config to handle both old and new formats
  const normalizedConfig = normalizeConfig(config);

  // Double protection: Ensure we only render after hydration
  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) {
    return (
      <div className="w-full h-[400px] bg-gray-50 flex items-center justify-center border border-gray-100 rounded-lg">
        <span className="text-gray-400 text-sm">Initializing chart...</span>
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-[300px]">
      <Suspense
        fallback={
          <div className="w-full h-[400px] bg-gray-50 flex items-center justify-center border border-gray-100 rounded-lg">
            <span className="text-gray-400 text-sm">Loading visualization...</span>
          </div>
        }
      >
        <LazyChart config={normalizedConfig} />
      </Suspense>
    </div>
  );
}