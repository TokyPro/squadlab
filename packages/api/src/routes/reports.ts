import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/client.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { generateWeeklyReport, buildReportHtml } from '../services/reportGenerator.js';

const router = Router();
router.use(authenticate);

function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

// GET /reports — list reports
router.get('/', async (_req, res, next) => {
  try {
    const reports = await prisma.report.findMany({
      orderBy: [{ year: 'desc' }, { weekNumber: 'desc' }],
      take: 20,
    });
    res.json({ success: true, data: reports });
  } catch (err) {
    next(err);
  }
});

// POST /reports/generate — ad-hoc generation
router.post('/generate', requireRole('MANAGER', 'TEAM_LEAD'), async (_req, res, next) => {
  try {
    const now = new Date();
    const weekNumber = getWeekNumber(now);
    const year = now.getFullYear();

    const aiSummary = await generateWeeklyReport(weekNumber, year);
    const html = buildReportHtml(aiSummary, weekNumber, year);

    let puppeteerPdf: Buffer | null = null;
    try {
      const puppeteer = await import('puppeteer');
      const browser = await puppeteer.default.launch({ headless: true, args: ['--no-sandbox'] });
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });
      puppeteerPdf = Buffer.from(await page.pdf({ format: 'A4', margin: { top: 20, right: 20, bottom: 20, left: 20 } }));
      await browser.close();
    } catch {
      // Puppeteer unavailable in this environment — return HTML
    }

    // Persist report metadata
    await prisma.report.create({
      data: {
        type: 'AD_HOC',
        weekNumber,
        year,
        title: `Rapport ad-hoc S${weekNumber} ${year}`,
        aiSummary: aiSummary.slice(0, 500),
      },
    });

    if (puppeteerPdf) {
      res.set('Content-Type', 'application/pdf');
      res.set('Content-Disposition', `attachment; filename="rapport-squad-lab-S${weekNumber}-${year}.pdf"`);
      res.send(puppeteerPdf);
    } else {
      res.set('Content-Type', 'text/html; charset=utf-8');
      res.send(html);
    }
  } catch (err) {
    next(err);
  }
});

// GET /reports/:id/download
router.get('/:id/download', async (req, res, next) => {
  try {
    const report = await prisma.report.findUnique({
      where: { id: req.params['id'] as string },
    });
    if (!report) {
      res.status(404).json({ success: false, error: 'Rapport non trouvé' });
      return;
    }
    // Regenerate HTML for download
    const html = buildReportHtml(report.aiSummary, report.weekNumber, report.year);
    res.set('Content-Type', 'text/html; charset=utf-8');
    res.set('Content-Disposition', `attachment; filename="rapport-squad-lab-S${report.weekNumber}-${report.year}.html"`);
    res.send(html);
  } catch (err) {
    next(err);
  }
});

export default router;
