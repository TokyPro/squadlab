import puppeteer from 'puppeteer';

interface PdfOptions {
  format?: 'A4' | 'A3';
  landscape?: boolean;
  margin?: { top?: string; right?: string; bottom?: string; left?: string };
}

const DEFAULT_MARGIN = { top: '16mm', right: '14mm', bottom: '16mm', left: '14mm' };

export async function renderHtmlToPdf(html: string, options: PdfOptions = {}): Promise<Buffer> {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    const pdf = await page.pdf({
      format: options.format ?? 'A4',
      landscape: options.landscape ?? false,
      margin: options.margin ?? DEFAULT_MARGIN,
      printBackground: true,
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
