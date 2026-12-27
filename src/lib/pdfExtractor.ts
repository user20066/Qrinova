import { getDocumentProxy } from 'unpdf';
import type { PdfStructuredLine } from './universalMenuParser';

interface PdfTextAtom {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isBold: boolean;
}

export interface PdfExtractionResult {
  pageCount: number;
  lines: PdfStructuredLine[];
  rawText: string;
  isScannedOrEmpty: boolean;
}

function detectColumnGutters(atoms: PdfTextAtom[], pageWidth: number): number[] {
  if (atoms.length < 8 || pageWidth < 360) return [];
  const priceTokenRe = /(?:^|\s)\d{1,5}(?:[.,]\d{1,2})?(?:\s*(?:azn|₼|manat|m\.?|₽|€|\$|,-))?$/i;

  // Try 3-column split first on wide landscape pages
  if (pageWidth >= 680 && atoms.length >= 18) {
    const findBestGutter = (minX: number, maxX: number): number | null => {
      let bestX: number | null = null;
      let lowest = Infinity;
      for (let gx = minX; gx <= maxX; gx += 8) {
        let crossings = 0;
        for (const a of atoms) {
          if (a.x < gx - 2 && a.x + a.width > gx + 2) crossings += 1;
        }
        if (crossings < lowest) {
          lowest = crossings;
          bestX = gx;
        }
      }
      return bestX !== null && lowest <= Math.max(2, atoms.length * 0.04) ? bestX : null;
    };

    const g1 = findBestGutter(pageWidth * 0.28, pageWidth * 0.39);
    const g2 = findBestGutter(pageWidth * 0.61, pageWidth * 0.72);
    if (g1 !== null && g2 !== null) {
      const c1 = atoms.filter((a) => a.x + a.width * 0.5 < g1);
      const c2 = atoms.filter((a) => a.x + a.width * 0.5 >= g1 && a.x + a.width * 0.5 < g2);
      const c3 = atoms.filter((a) => a.x + a.width * 0.5 >= g2);
      const p1 = c1.filter((a) => priceTokenRe.test(a.str.trim())).length;
      const p2 = c2.filter((a) => priceTokenRe.test(a.str.trim())).length;
      const p3 = c3.filter((a) => priceTokenRe.test(a.str.trim())).length;
      if (p1 >= 2 && p2 >= 2 && p3 >= 2) {
        return [g1, g2];
      }
    }
  }

  // Standard 2-column split
  const midMin = pageWidth * 0.42;
  const midMax = pageWidth * 0.58;
  const leftAtoms = atoms.filter((a) => a.x + a.width <= midMax);
  const rightAtoms = atoms.filter((a) => a.x >= midMin);

  if (leftAtoms.length < 4 || rightAtoms.length < 4) return [];

  let bestGutterX: number | null = null;
  let lowestCrossings = Infinity;

  for (let gx = midMin; gx <= midMax; gx += 8) {
    let crossings = 0;
    for (const a of atoms) {
      if (a.x < gx - 2 && a.x + a.width > gx + 2) crossings += 1;
    }
    if (crossings < lowestCrossings) {
      lowestCrossings = crossings;
      bestGutterX = gx;
    }
  }

  if (bestGutterX === null || lowestCrossings > Math.max(2, atoms.length * 0.04)) {
    return [];
  }

  const leftPriceCount = atoms.filter(
    (a) => a.x + a.width <= bestGutterX! + 4 && priceTokenRe.test(a.str.trim()),
  ).length;
  const rightPriceCount = atoms.filter(
    (a) => a.x >= bestGutterX! - 4 && priceTokenRe.test(a.str.trim()),
  ).length;

  return leftPriceCount >= 2 && rightPriceCount >= 2 ? [bestGutterX] : [];
}

function buildLinesFromAtoms(atoms: PdfTextAtom[], pageNum: number): PdfStructuredLine[] {
  if (atoms.length === 0) return [];
  const sorted = [...atoms].sort((a, b) => b.y - a.y || a.x - b.x);

  const rows: PdfTextAtom[][] = [];
  for (const atom of sorted) {
    const lastRow = rows[rows.length - 1];
    if (!lastRow) {
      rows.push([atom]);
      continue;
    }
    const refY = lastRow[0].y;
    const tol = Math.max(3.5, Math.max(lastRow[0].height, atom.height) * 0.45);
    if (Math.abs(atom.y - refY) <= tol) {
      lastRow.push(atom);
    } else {
      rows.push([atom]);
    }
  }

  const lines: PdfStructuredLine[] = [];
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);

    const segments: string[] = [];
    let currentSeg = '';
    let prevEnd = -Infinity;
    let maxFont = 0;
    let boldChars = 0;
    let totalChars = 0;

    for (const atom of row) {
      const piece = atom.str;
      if (!piece) continue;
      const trimmedPiece = piece.trim();
      if (trimmedPiece.length > 0) {
        maxFont = Math.max(maxFont, atom.height);
        totalChars += trimmedPiece.length;
        if (atom.isBold) boldChars += trimmedPiece.length;
      }

      if (prevEnd === -Infinity) {
        currentSeg = piece;
      } else {
        const gap = atom.x - prevEnd;
        const spaceThreshold = Math.max(1.8, atom.height * 0.16);
        const segmentThreshold = Math.max(18, atom.height * 1.65);

        if (gap >= segmentThreshold) {
          if (currentSeg.trim()) segments.push(currentSeg.replace(/\s+/g, ' ').trim());
          currentSeg = piece;
        } else if (gap >= spaceThreshold && !currentSeg.endsWith(' ') && !piece.startsWith(' ')) {
          currentSeg += ` ${piece}`;
        } else {
          currentSeg += piece;
        }
      }
      prevEnd = Math.max(prevEnd, atom.x + Math.max(atom.width, piece.length * atom.height * 0.4));
    }

    if (currentSeg.trim()) {
      segments.push(currentSeg.replace(/\s+/g, ' ').trim());
    }

    const fullText = segments.join('  ').replace(/\s{3,}/g, '  ').trim();
    if (!fullText) continue;

    lines.push({
      page: pageNum,
      y: row[0].y,
      leftX: row[0].x,
      fontSize: maxFont || 11,
      isBold: totalChars > 0 && boldChars / totalChars >= 0.5,
      text: fullText,
      segments,
    });
  }

  return lines;
}

/**
 * Extracts spatially reconstructed, font-aware text lines from a PDF buffer using unpdf.
 */
export async function extractPdfStructuredLines(buffer: Buffer): Promise<PdfExtractionResult> {
  const uint8 = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const pdf = await getDocumentProxy(uint8);
  const pageCount = Math.min(pdf.numPages, 40);
  const allLines: PdfStructuredLine[] = [];

  for (let pageNum = 1; pageNum <= pageCount; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1 });
    const textContent = await page.getTextContent();

    const atoms: PdfTextAtom[] = [];
    for (const rawItem of textContent.items) {
      if (!rawItem || typeof rawItem !== 'object' || !('str' in rawItem)) continue;
      const item = rawItem as {
        str?: string;
        width?: number;
        height?: number;
        transform?: number[];
        fontName?: string;
      };
      const str = typeof item.str === 'string' ? item.str : '';
      if (!str || !str.trim()) continue;

      const transform = Array.isArray(item.transform) ? item.transform : [11, 0, 0, 11, 0, 0];
      const scaleX = Math.abs(transform[0] ?? 0);
      const scaleY = Math.abs(transform[3] ?? 0);
      const height = Math.max(Number(item.height) || 0, scaleY, scaleX, 8);
      const x = Number(transform[4]) || 0;
      const y = Number(transform[5]) || 0;
      const width = Number(item.width) || str.length * height * 0.45;
      const fontName = String(item.fontName ?? '');
      const isBold = /bold|black|heavy|semibold|demi|extra|medium/i.test(fontName);

      atoms.push({ str, x, y, width, height, isBold });
    }

    const gutters = detectColumnGutters(atoms, viewport.width || 600);
    if (gutters.length === 2) {
      const [g1, g2] = gutters;
      allLines.push(...buildLinesFromAtoms(atoms.filter((a) => a.x + a.width * 0.5 < g1), pageNum));
      allLines.push(
        ...buildLinesFromAtoms(atoms.filter((a) => a.x + a.width * 0.5 >= g1 && a.x + a.width * 0.5 < g2), pageNum),
      );
      allLines.push(...buildLinesFromAtoms(atoms.filter((a) => a.x + a.width * 0.5 >= g2), pageNum));
    } else if (gutters.length === 1) {
      const [splitX] = gutters;
      allLines.push(...buildLinesFromAtoms(atoms.filter((a) => a.x + a.width * 0.5 < splitX), pageNum));
      allLines.push(...buildLinesFromAtoms(atoms.filter((a) => a.x + a.width * 0.5 >= splitX), pageNum));
    } else {
      allLines.push(...buildLinesFromAtoms(atoms, pageNum));
    }
  }

  const rawText = allLines.map((l) => l.text).join('\n');
  const alphaChars = (rawText.match(/[a-zA-Z0-9ƏəĞğŞşÇçÖöÜüİıА-Яа-яЁё]/g) ?? []).length;

  return {
    pageCount,
    lines: allLines,
    rawText,
    isScannedOrEmpty: alphaChars < 12,
  };
}
