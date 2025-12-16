import { Router, Request, Response } from 'express';
import multer from 'multer';
import { nanoid } from 'nanoid';
import { generateReport, generateSlidePresentation } from '../services/LLM/llm';
import { parseCSV } from '../utils/csv/csvParser';
import { parseExcel } from '../utils/excel/excelParser';
import { optionalAuth, verifyAuth, AuthRequest } from '../middleware/auth';
import { saveReport, getUserReports, getReportById, updateReport, deleteReport, generateShareLink, getSharedReport } from '../services/database/reportDB';
import { REPORT_LIMITS, FILE_LIMITS, getReportGenerationConfig, calculateReportCost } from '../config/llm.config';
import { db } from '../auth/auth';
import { user } from '../auth/schema/schema';
import { eq } from 'drizzle-orm';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// Cookie name for tracking anonymous report generation
const ANONYMOUS_REPORT_COOKIE = 'narrativee_anon_report_generated';

// Generate report from uploaded CSV (allows both authenticated and anonymous users)
router.post('/generate', optionalAuth, upload.single('file'), async (req: AuthRequest, res: Response) => {
  try {
    console.log('📥 Received report generation request');

    const file = req.file;
    const { story, audience, reportStyle } = req.body;

    console.log('Request params:', {
      hasFile: !!file,
      fileName: file?.originalname,
      story: story,
      audience,
      reportStyle,
      isAuthenticated: !!req.user
    });

    if (!file) {
      console.error('❌ No file uploaded');
      return res.status(400).json({ error: 'No file uploaded' });
    }

    if (!story || !audience || !reportStyle) {
      console.error('❌ Missing required fields:', { story: !!story, audience: !!audience, reportStyle: !!reportStyle });
      return res.status(400).json({ error: 'Story and audience are required' });
    }

    // Determine limits based on user plan
    const userPlan = req.user?.plan || 'anonymous';
    const limits = FILE_LIMITS[userPlan as keyof typeof FILE_LIMITS] || FILE_LIMITS.free;

    // 1. Check File Size
    if (file.size > limits.maxSize) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
      const limitMB = (limits.maxSize / (1024 * 1024)).toFixed(0);
      console.error(`❌ File too large: ${sizeMB}MB (Limit: ${limitMB}MB)`);
      return res.status(400).json({
        error: 'File too large',
        message: `Your plan allows files up to ${limitMB}MB. This file is ${sizeMB}MB. Please sign up or upgrade to upload larger files.`
      });
    }

    // Parse File based on type
    console.log('📊 Parsing file...');
    let csvData: any[] = [];

    const isExcel = file.mimetype.includes('excel') ||
      file.mimetype.includes('spreadsheetml') ||
      file.mimetype.includes('opendocument.spreadsheet') ||
      file.originalname.endsWith('.xlsx') ||
      file.originalname.endsWith('.xls') ||
      file.originalname.endsWith('.ods') ||
      file.originalname.endsWith('.xlsb');

    if (isExcel) {
      console.log('📊 Detected Excel file');
      csvData = await parseExcel(file.buffer);
    } else {
      console.log('📊 Detected CSV file');
      csvData = await parseCSV(file.buffer.toString('utf-8'));
    }

    console.log(`✅ Parsed ${csvData.length} rows`);


    // 2. Check Row Count
    if (csvData.length > limits.maxRows) {
      console.error(`❌ Too many rows: ${csvData.length} (Limit: ${limits.maxRows})`);
      return res.status(400).json({
        error: 'Too many rows',
        message: `Your plan allows up to ${limits.maxRows} rows. This file has ${csvData.length} rows. Please sign up or upgrade to analyze larger datasets.`
      });
    }

    // Check if anonymous user already generated a report
    if (!req.user) {
      const hasGeneratedReport = req.cookies?.[ANONYMOUS_REPORT_COOKIE];

      if (hasGeneratedReport === 'true') {
        console.log('🚫 Anonymous user already generated 1 report');
        return res.status(403).json({
          error: 'Report limit reached',
          message: 'You can only generate 1 report without an account. Please sign in to create more reports.',
          requiresAuth: true,
          limit: REPORT_LIMITS.anonymous
        });
      }
    } else {
      // Authenticated user checks
      // 1. Check Plan Status for paid plans
      if (req.user.plan !== 'free' && req.user.subscriptionStatus !== 'active' && req.user.subscriptionStatus !== 'trialing') {
        // Allow if status is active or trialing.
      }

      // 1. Get Base Token Cost based on Plan
      const config = getReportGenerationConfig(req.user.plan as any);
      const baseCost = config.tokenCost || 0;

      // 2. Calculate Dynamic Cost based on rows
      const totalCost = calculateReportCost(csvData.length, baseCost);

      // 3. Check & Deduct Tokens
      if (totalCost > 0 && (req.user.tokens || 0) < totalCost) {
        console.log(`🚫 User ${req.user.id} has insufficient tokens. Required: ${totalCost}, Available: ${req.user.tokens}`);
        return res.status(403).json({
          error: 'Insufficient credits',
          message: `This report requires ${totalCost} credits (based on file size). You have ${req.user.tokens || 0} credits left.`
        });
      }

      // Deduct tokens if cost > 0
      if (totalCost > 0) {
        try {
          await db.update(user)
            .set({ tokens: (req.user.tokens || 0) - totalCost })
            .where(eq(user.id, req.user.id));
          console.log(`✅ Deducted ${totalCost} tokens for user ${req.user.id}. Remaining: ${(req.user.tokens || 0) - totalCost}`);
        } catch (err) {
          console.error('Failed to deduct tokens:', err);
        }
      }
    }

    // Generate slide presentation with plan-based LLM selection
    console.log('🎨 Generating slide presentation...');
    const slideResult = await generateSlidePresentation({
      csvData,
      story,
      audience,
      reportStyle,
      fileName: file.originalname,
      userPlan: req.user?.plan || null, // null = no auth
    });

    console.log('✅ Slides generated:', {
      id: slideResult.id,
      name: slideResult.name,
      slideCount: slideResult.slides.length
    });

    // If user is authenticated, save to database
    // Store slides as JSON in markdownContent for now (backwards compatible)
    let savedReport = null;
    if (req.user) {
      console.log('💾 Saving slide presentation to database for user:', req.user.id);
      try {
        savedReport = await saveReport({
          userId: req.user.id,
          name: slideResult.name,
          fileName: file.originalname,
          story,
          audience,
          reportStyle,
          markdownContent: JSON.stringify({ slides: slideResult.slides, format: 'slides' }),
          metadata: {
            rowCount: csvData.length,
            columns: csvData.length > 0 ? Object.keys(csvData[0]) : []
          }
        });
        console.log('✅ Slide presentation saved with ID:', savedReport.id);
      } catch (dbError) {
        console.error('❌ Failed to save slides to database:', dbError);
      }
    }

    // Return slide format response
    const response = {
      success: true,
      format: 'slides',
      presentation: {
        id: savedReport?.id || slideResult.id,
        name: slideResult.name,
        slides: slideResult.slides,
        metadata: {
          fileName: file.originalname,
          rowCount: csvData.length,
          columns: csvData.length > 0 ? Object.keys(csvData[0]) : []
        }
      },
      reportId: savedReport?.id,
      // Also include legacy template format for backwards compatibility
      template: {
        id: slideResult.id,
        name: slideResult.name,
        markdown: JSON.stringify({ slides: slideResult.slides, format: 'slides' })
      },
      metadata: {
        fileName: file.originalname,
        rowCount: csvData.length,
        columns: csvData.length > 0 ? Object.keys(csvData[0]) : []
      }
    };

    // Set cookie to track anonymous report generation (30 days expiry)
    if (!req.user) {
      res.cookie(ANONYMOUS_REPORT_COOKIE, 'true', {
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production'
      });
      console.log('🍪 Set anonymous report cookie (1/1 reports used)');
    }

    console.log('📤 Sending response');
    return res.json(response);

  } catch (error: any) {
    console.error('Report generation error:', error);
    return res.status(500).json({
      error: 'Failed to generate report',
      message: error.message
    });
  }
});

// Get all reports for authenticated user
router.get('/my-reports', verifyAuth, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const reports = await getUserReports(req.user.id);
    return res.json({ success: true, reports });
  } catch (error: any) {
    console.error('Error fetching user reports:', error);
    return res.status(500).json({
      error: 'Failed to fetch reports',
      message: error.message
    });
  }
});

// Get specific report by ID
router.get('/:reportId', verifyAuth, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { reportId } = req.params;
    const report = await getReportById(reportId, req.user.id);

    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    return res.json({ success: true, report });
  } catch (error: any) {
    console.error('Error fetching report:', error);
    return res.status(500).json({
      error: 'Failed to fetch report',
      message: error.message
    });
  }
});

// Update specific report by ID
router.put('/:reportId', verifyAuth, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { reportId } = req.params;
    const { name, markdownContent, reportStyle } = req.body;

    const updatedReport = await updateReport(reportId, req.user.id, {
      name,
      markdownContent,
      reportStyle
    });

    if (!updatedReport) {
      return res.status(404).json({ error: 'Report not found or unauthorized' });
    }

    return res.json({ success: true, report: updatedReport });
  } catch (error: any) {
    console.error('Error updating report:', error);
    return res.status(500).json({
      error: 'Failed to update report',
      message: error.message
    });
  }
});

// Delete specific report by ID
router.delete('/:reportId', verifyAuth, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { reportId } = req.params;
    const deleted = await deleteReport(reportId, req.user.id);

    if (!deleted) {
      return res.status(404).json({ error: 'Report not found or unauthorized' });
    }

    return res.json({ success: true, message: 'Report deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting report:', error);
    return res.status(500).json({
      error: 'Failed to delete report',
      message: error.message
    });
  }
});

// Migrate localStorage report to database
router.post('/migrate', verifyAuth, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { name, fileName, markdownContent, metadata } = req.body;

    if (!name || !fileName || !markdownContent) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    console.log('📦 Migrating localStorage report for user:', req.user.id);

    // Save to database
    const report = await saveReport({
      userId: req.user.id,
      name,
      fileName,
      story: 'Migrated from localStorage',
      audience: 'General',
      reportStyle: 'executive',
      markdownContent,
      metadata: metadata || {}
    });

    console.log('✅ Report migrated with ID:', report.id);

    return res.json({ success: true, report });
  } catch (error: any) {
    console.error('Error migrating report:', error);
    return res.status(500).json({
      error: 'Failed to migrate report',
      message: error.message
    });
  }
});

// Generate share link for a report
router.post('/:reportId/share', verifyAuth, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { reportId } = req.params;

    console.log('📤 Generating share link for report:', reportId);

    // Generate unique share ID (10 characters, URL-safe)
    const shareId = nanoid(10);

    // Update report with share ID
    const report = await generateShareLink(reportId, req.user.id, shareId);

    if (!report) {
      return res.status(404).json({ error: 'Report not found or unauthorized' });
    }

    const shareUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/share/${shareId}`;

    console.log('✅ Share link generated:', shareUrl);

    return res.json({
      success: true,
      shareUrl,
      shareId: report.shareId
    });
  } catch (error: any) {
    console.error('Error generating share link:', error);
    return res.status(500).json({
      error: 'Failed to generate share link',
      message: error.message
    });
  }
});

// Get shared report (public access, no auth)
router.get('/share/:shareId', async (req: Request, res: Response) => {
  try {
    const { shareId } = req.params;

    console.log('🔍 Fetching shared report:', shareId);

    const report = await getSharedReport(shareId);

    if (!report) {
      return res.status(404).json({ error: 'Shared report not found' });
    }

    console.log('✅ Shared report found:', report.id);

    return res.json({
      success: true,
      report
    });
  } catch (error: any) {
    console.error('Error fetching shared report:', error);
    return res.status(500).json({
      error: 'Failed to fetch shared report',
      message: error.message
    });
  }
});

export default router;
