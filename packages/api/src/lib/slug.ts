const ACCENTS: Record<string, string> = {
  à:'a',á:'a',â:'a',ã:'a',ä:'a',å:'a',
  è:'e',é:'e',ê:'e',ë:'e',
  ì:'i',í:'i',î:'i',ï:'i',
  ò:'o',ó:'o',ô:'o',õ:'o',ö:'o',
  ù:'u',ú:'u',û:'u',ü:'u',
  ý:'y',ÿ:'y',
  ç:'c',ñ:'n',
};

export function slugify(text: string, maxLen = 60): string {
  return text
    .toLowerCase()
    .replace(/[àáâãäåèéêëìíîïòóôõöùúûüýÿçñ]/g, (c) => ACCENTS[c] ?? c)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen);
}

export function buildPdfFilename(type: string, slug?: string, date = new Date()): string {
  const d = date.toISOString().slice(0, 10);
  const parts = ['squad-lab', type, ...(slug ? [slug] : []), d];
  return `${parts.join('-')}.pdf`;
}
