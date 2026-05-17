import { api } from './api';

export interface ExportPdfOptions {
  url: string;
  filename: string;
}

export async function exportPdf({ url, filename }: ExportPdfOptions): Promise<void> {
  const response = await api.get<Blob>(url, { responseType: 'blob' });
  const blob = new Blob([response.data], { type: 'application/pdf' });
  const objectUrl = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}
