// Slide-based presentation types for Narrativee

// ==========================================
// Core Slide Types
// ==========================================

export type SlideType =
    | 'title'
    | 'content'
    | 'chart'
    | 'summary'
    | 'two-column';

export type ContentType =
    | 'text'
    | 'bullet'
    | 'metric'
    | 'quote';

export type ChartType =
    | 'bar'
    | 'line'
    | 'area'
    | 'pie'
    | 'donut'
    | 'scatter'
    | 'radar'
    | 'funnel'
    | 'heatmap';

// ==========================================
// Content Block Types
// ==========================================

export interface SlideContent {
    id: string;
    type: ContentType;
    value: string;
    emphasis?: boolean;
}

export interface ChartDataPoint {
    [key: string]: string | number;
}

export interface ChartConfig {
    chartType: ChartType;
    title: string;
    x: string;
    y: string;
    data: ChartDataPoint[];
}

// ==========================================
// Slide Definition
// ==========================================

export interface Slide {
    id: string;
    type: SlideType;
    title?: string;
    subtitle?: string;
    content?: SlideContent[];
    chartConfig?: ChartConfig;
    leftContent?: SlideContent[];  // For two-column slides
    rightContent?: SlideContent[]; // For two-column slides
    order: number;
}

// ==========================================
// Presentation (Collection of Slides)
// ==========================================

export interface ReportMetadata {
    fileName: string;
    rowCount: number;
    columns: string[];
    createdAt?: string;
    updatedAt?: string;
}

export interface SlidePresentation {
    id: string;
    name: string;
    slides: Slide[];
    metadata?: ReportMetadata;
    theme?: 'light' | 'dark';
    // Optional editor state properties
    reportId?: string;
    currentSlideIndex?: number;
    createdAt?: Date;
    updatedAt?: Date;
}

// ==========================================
// API Response Types
// ==========================================

export interface GeneratedSlideResponse {
    success: boolean;
    presentation: SlidePresentation;
    reportId?: string;
}

// ==========================================
// Legacy Support (for backwards compatibility)
// ==========================================

export interface LegacyTemplate {
    id: string;
    name: string;
    description: string;
    markdown: string;
}

export function isLegacyFormat(data: any): data is { template: LegacyTemplate } {
    return data?.template?.markdown !== undefined;
}

export function isSlideFormat(data: any): data is { presentation: SlidePresentation } {
    return data?.presentation?.slides !== undefined;
}

// ==========================================
// Utility Functions
// ==========================================

export function createEmptySlide(type: SlideType, order: number): Slide {
    return {
        id: `slide-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type,
        title: '',
        content: [],
        order,
    };
}

export function createEmptyContent(type: ContentType): SlideContent {
    return {
        id: `content-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type,
        value: '',
    };
}
