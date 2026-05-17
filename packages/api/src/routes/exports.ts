import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import {
  getProjectExportData,
  getTeamExportData,
  getPlanningExportData,
  getDashboardExportData,
} from '../services/exportData.js';
import { renderHtmlToPdf } from '../pdf/pdfRenderer.js';
import { buildProjectReport } from '../pdf/templates/projectReport.js';
import { buildTeamReport } from '../pdf/templates/teamReport.js';
import { buildPlanningReport } from '../pdf/templates/planningReport.js';
import { buildDashboardReport } from '../pdf/templates/dashboardReport.js';
import { slugify, buildPdfFilename } from '../lib/slug.js';

const router = Router();
router.use(authenticate);

function sendPdf(res: import('express').Response, pdf: Buffer, filename: string): void {
  res.set('Content-Type', 'application/pdf');
  res.set('Content-Disposition', `attachment; filename="${filename}"`);
  res.set('Cache-Control', 'no-store');
  res.send(pdf);
}

// GET /exports/project/:id.pdf
router.get('/project/:id.pdf', async (req, res, next) => {
  try {
    const { id } = z.object({ id: z.string().uuid() }).parse({ id: req.params['id'] });
    const data = await getProjectExportData(id);
    if (!data) {
      res.status(404).json({ success: false, error: 'Projet non trouvé' });
      return;
    }
    const html = buildProjectReport(data);
    const pdf  = await renderHtmlToPdf(html);
    sendPdf(res, pdf, buildPdfFilename('projet', slugify(data.name)));
  } catch (err) {
    next(err);
  }
});

// GET /exports/team.pdf
router.get('/team.pdf', async (_req, res, next) => {
  try {
    const data = await getTeamExportData();
    const html = buildTeamReport(data);
    const pdf  = await renderHtmlToPdf(html);
    sendPdf(res, pdf, buildPdfFilename('equipe'));
  } catch (err) {
    next(err);
  }
});

// GET /exports/planning.pdf?weekFrom=N&weekTo=N&year=N
router.get('/planning.pdf', async (req, res, next) => {
  try {
    const query = z.object({
      weekFrom: z.coerce.number().int().min(1).max(53).optional(),
      weekTo:   z.coerce.number().int().min(1).max(53).optional(),
      year:     z.coerce.number().int().min(2020).max(2100).optional(),
    }).parse(req.query);
    const data = await getPlanningExportData(query.weekFrom, query.weekTo, query.year);
    const html = buildPlanningReport(data);
    const pdf  = await renderHtmlToPdf(html, { format: 'A4', landscape: true });
    sendPdf(res, pdf, buildPdfFilename('planning-gantt'));
  } catch (err) {
    next(err);
  }
});

// GET /exports/dashboard.pdf
router.get('/dashboard.pdf', async (_req, res, next) => {
  try {
    const data = await getDashboardExportData();
    const html = buildDashboardReport(data);
    const pdf  = await renderHtmlToPdf(html);
    sendPdf(res, pdf, buildPdfFilename('dashboard'));
  } catch (err) {
    next(err);
  }
});

export default router;
