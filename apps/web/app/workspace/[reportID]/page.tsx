"use client";

import { useParams } from "next/navigation";
import { useState, useEffect, useMemo } from "react";
import ReportEditor from "../components/lexical/ReportEditor";
import SlideEditor from "../components/slides/SlideEditor";
import { SlidePresentation, Slide, createEmptySlide } from "../components/slides/slideTypes";
import { authClient } from "../../../lib/auth-client";
import { reportApi } from "../../../lib/apis";
import Image from "next/image";
import logo from "../../../public/sidelogo.png"
import ReportFooter from "../../components/ReportFooter";

interface Template {
  id: string;
  name: string;
  description: string;
  markdown: string;
  sections?: any[];
}

interface ReportData {
  success: boolean;
  template: Template;
  metadata: {
    fileName: string;
    rowCount: number;
    columns: string[];
  };
}

// Helper to detect if content is slide-based
function isSlideFormat(content: string | undefined): boolean {
  if (!content) return false;
  try {
    const parsed = JSON.parse(content);
    return parsed?.format === 'slides' && Array.isArray(parsed?.slides);
  } catch {
    return false;
  }
}

// Parse slides from stored content
function parseSlides(content: string): Slide[] {
  try {
    const parsed = JSON.parse(content);
    if (parsed?.format === 'slides' && Array.isArray(parsed?.slides)) {
      return parsed.slides;
    }
  } catch (e) {
    console.error('Failed to parse slides:', e);
  }
  return [];
}

export default function WorkspacePage() {
  const params = useParams();
  const reportId = params.reportID as string;
  const { data: session } = authClient.useSession();

  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check if reportId is a valid UUID
  const isValidUUID = (id: string) => {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(id);
  };

  // Determine if this is a slide-based presentation
  const isSlidePresentation = useMemo(() => {
    return isSlideFormat(reportData?.template?.markdown);
  }, [reportData?.template?.markdown]);

  // Parse presentation for SlideEditor
  const presentation = useMemo((): SlidePresentation | null => {
    if (!isSlidePresentation || !reportData?.template?.markdown) return null;

    const slides = parseSlides(reportData.template.markdown);
    if (slides.length === 0) return null;

    return {
      id: reportId,
      reportId: reportId,
      name: reportData.template.name || 'Untitled Presentation',
      slides: slides,
      currentSlideIndex: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }, [isSlidePresentation, reportData, reportId]);

  useEffect(() => {
    console.log('Workspace page loaded for reportId:', reportId);

    const loadReportData = async () => {
      try {
        // If authenticated AND reportId is UUID, fetch from backend
        if (session?.user && isValidUUID(reportId)) {
          console.log('🔄 Fetching report from backend (authenticated user)...');

          const report = await reportApi.getReportById(reportId);
          console.log('✅ Fetched report from backend:', report);

          // Transform backend report to match frontend format
          const data: ReportData = {
            success: true,
            template: {
              id: report.id,
              name: report.name,
              description: `${report.audience} - ${report.reportStyle}`,
              markdown: report.markdownContent || '',
            },
            metadata: {
              fileName: report.fileName,
              rowCount: 0,
              columns: [],
              ...report.metadata, // Spread metadata to override defaults if they exist
            }
          };

          setReportData(data);
          setIsLoading(false);
        } else {
          // Anonymous user or localStorage report - load from localStorage
          console.log('📦 Loading from localStorage (anonymous user or local report)...');

          const storageKey = `report-${reportId}`;
          console.log('Looking for data with key:', storageKey);
          const stored = localStorage.getItem(storageKey);

          if (stored) {
            console.log('Found data in localStorage:', stored.substring(0, 100) + '...');
            const data = JSON.parse(stored);
            console.log('Parsed data:', data);
            setReportData(data);
            setIsLoading(false);
          } else {
            console.log('No data found yet, will retry in 1s');
            // Still loading from API
            setTimeout(loadReportData, 1000);
          }
        }
      } catch (error) {
        console.error('Error loading report:', error);
        setIsLoading(false);
      }
    };

    loadReportData();
  }, [reportId, session?.user]);


  return (
    <div className="h-screen flex">

      {/* Main Editor Area */}
      <main className="flex-1 flex flex-col overflow-hidden bg-[#ffffff]">
        <div className="flex-1 overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center flex-col py-20 h-full">
              <div>
                <Image src={logo} alt="logo" width={170} className="animate-pulse" />
                <h2 className="text-2xl font-semibold text-gray-900 mb-2" >
                  {isSlidePresentation ? 'Generating Your Presentation' : 'Generating Your Report'}
                </h2>
              </div>
              <p className="text-gray-600">
                Our AI is analyzing your data and creating your narrative {isSlidePresentation ? 'presentation' : 'report'}...
              </p>
            </div>
          ) : isSlidePresentation && presentation ? (
            // New Slide-based Editor
            <SlideEditor
              presentation={presentation}
              reportId={reportId}
            />
          ) : reportData && reportData.template ? (
            // Legacy Markdown Editor
            <div className="flex-1 overflow-y-auto">
              <ReportEditor
                template={reportData.template}
                reportId={reportId}
              />
            </div>
          ) : (
            <div className="text-center py-20">
              <p className="text-gray-600">Failed to load report data</p>
            </div>
          )}
        </div>

        {/* Only show footer for legacy markdown reports */}
        {reportData && !isLoading && !isSlidePresentation && (
          <ReportFooter reportData={reportData} />
        )}
      </main>
    </div>
  );
}

