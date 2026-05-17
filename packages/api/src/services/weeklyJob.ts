import cron from 'node-cron';
import nodemailer from 'nodemailer';
import { prisma } from '../db/client.js';
import { env } from '../lib/env.js';
import { generateWeeklyReport, buildReportHtml } from './reportGenerator.js';

function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

async function runWeeklyReport() {
  const now = new Date();
  const weekNumber = getWeekNumber(now);
  const year = now.getFullYear();

  console.log(`[WeeklyJob] Generating report S${weekNumber} ${year}...`);

  try {
    const aiSummary = await generateWeeklyReport(weekNumber, year);
    const html = buildReportHtml(aiSummary, weekNumber, year);

    // Save report to DB
    await prisma.report.create({
      data: {
        type: 'WEEKLY_AUTO',
        weekNumber,
        year,
        title: `Rapport hebdomadaire S${weekNumber} ${year}`,
        aiSummary: aiSummary.slice(0, 500),
        emailSentAt: env.SMTP_HOST ? new Date() : null,
      },
    });

    // Send email if SMTP configured
    if (env.SMTP_HOST && env.REPORT_EMAIL_TO) {
      const transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
      });

      await transporter.sendMail({
        from: `Squad Lab <${env.SMTP_USER}>`,
        to: env.REPORT_EMAIL_TO,
        subject: `[Squad Lab] Rapport hebdomadaire S${weekNumber} ${year}`,
        html,
      });
      console.log(`[WeeklyJob] Email sent to ${env.REPORT_EMAIL_TO}`);
    }

    console.log(`[WeeklyJob] Report S${weekNumber} ${year} generated successfully`);
  } catch (err) {
    console.error('[WeeklyJob] Failed to generate report:', err);
  }
}

export function startWeeklyJob() {
  // Every Monday at 08:00
  cron.schedule('0 8 * * 1', runWeeklyReport, {
    timezone: 'Europe/Paris',
  });
  console.log('✅ Weekly report job scheduled (Mon 08:00 Paris)');
}
