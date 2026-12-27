/**
 * Zero-dependency, vulnerability-free reader for legacy Excel (.xls) files.
 * Handles all three real-world .xls formats exported by POS/1C/R-Keeper/iiko/Excel:
 *  1. Binary OLE2 / CFBF + BIFF8 workbooks (Excel 97–2003)
 *  2. SpreadsheetML XML 2003 (.xls)
 *  3. HTML table exports saved with a .xls extension
 */

export interface ExtractedSheet {
  sheetName: string;
  rows: string[][];
}

const OLE2_MAGIC = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

export function isZipBuffer(buf: Buffer): boolean {
  return buf.length >= 4 && buf.subarray(0, 4).equals(ZIP_MAGIC);
}

export function isOle2Buffer(buf: Buffer): boolean {
  return buf.length >= 8 && buf.subarray(0, 8).equals(OLE2_MAGIC);
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function parseSpreadsheetMlXml(xml: string): ExtractedSheet[] {
  const sheets: ExtractedSheet[] = [];
  const wsRe = /<(?:\w+:)?Worksheet\b[^>]*?(?:ss:Name|Name)=["']([^"']*)["'][^>]*>([\s\S]*?)<\/(?:\w+:)?Worksheet>/gi;
  let wsMatch: RegExpExecArray | null;

  while ((wsMatch = wsRe.exec(xml)) !== null) {
    const sheetName = decodeHtmlEntities(wsMatch[1] || 'Menyu') || 'Menyu';
    const body = wsMatch[2];
    const rows: string[][] = [];
    const rowRe = /<(?:\w+:)?Row\b[^>]*>([\s\S]*?)<\/(?:\w+:)?Row>/gi;
    let rowMatch: RegExpExecArray | null;

    while ((rowMatch = rowRe.exec(body)) !== null && rows.length < 750) {
      const cells: string[] = [];
      const cellRe = /<(?:\w+:)?Cell\b([^>]*)>([\s\S]*?)<\/(?:\w+:)?Cell>/gi;
      let cellMatch: RegExpExecArray | null;
      let colIdx = 0;

      while ((cellMatch = cellRe.exec(rowMatch[1])) !== null && colIdx < 20) {
        const attrs = cellMatch[1] ?? '';
        const idxAttr = /(?:ss:Index|Index)=["'](\d+)["']/i.exec(attrs);
        if (idxAttr) {
          const targetIdx = Math.max(0, parseInt(idxAttr[1], 10) - 1);
          while (colIdx < targetIdx && colIdx < 20) {
            cells.push('');
            colIdx += 1;
          }
        }
        const dataMatch = /<(?:\w+:)?Data\b[^>]*>([\s\S]*?)<\/(?:\w+:)?Data>/i.exec(cellMatch[2] ?? '');
        const rawVal = dataMatch ? dataMatch[1] : (cellMatch[2] ?? '').replace(/<[^>]+>/g, '');
        cells.push(decodeHtmlEntities(rawVal));
        colIdx += 1;
      }

      while (cells.length > 0 && cells[cells.length - 1] === '') cells.pop();
      if (cells.length > 0 && cells.some((c) => c !== '')) {
        rows.push(cells);
      }
    }

    if (rows.length > 0) {
      sheets.push({ sheetName, rows });
    }
  }

  return sheets;
}

function parseHtmlTableXls(html: string): ExtractedSheet[] {
  const sheets: ExtractedSheet[] = [];
  const tableRe = /<table\b[^>]*>([\s\S]*?)<\/table>/gi;
  let tableMatch: RegExpExecArray | null;
  let tableIdx = 0;

  while ((tableMatch = tableRe.exec(html)) !== null && sheets.length < 12) {
    tableIdx += 1;
    const rows: string[][] = [];
    const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let trMatch: RegExpExecArray | null;

    while ((trMatch = trRe.exec(tableMatch[1])) !== null && rows.length < 750) {
      const cells: string[] = [];
      const tdRe = /<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi;
      let tdMatch: RegExpExecArray | null;
      while ((tdMatch = tdRe.exec(trMatch[1])) !== null && cells.length < 20) {
        const stripped = (tdMatch[1] ?? '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '');
        cells.push(decodeHtmlEntities(stripped));
      }
      while (cells.length > 0 && cells[cells.length - 1] === '') cells.pop();
      if (cells.length > 0 && cells.some((c) => c !== '')) {
        rows.push(cells);
      }
    }

    if (rows.length > 0) {
      sheets.push({ sheetName: tableIdx === 1 ? 'Menyu' : `Cədvəl ${tableIdx}`, rows });
    }
  }

  return sheets;
}

// ─── Binary OLE2 / CFBF + BIFF8 (.xls) Reader ───────────────────────────────

function extractOle2WorkbookStream(buf: Buffer): Buffer | null {
  if (buf.length < 512 || !isOle2Buffer(buf)) return null;

  const sectorShift = buf.readUInt16LE(30);
  const miniSectorShift = buf.readUInt16LE(32);
  const sectorSize = 1 << sectorShift;
  const miniSectorSize = 1 << miniSectorShift;
  if (sectorSize !== 512 && sectorSize !== 4096) return null;

  const firstDirSector = buf.readInt32LE(48);
  const miniStreamCutoff = buf.readUInt32LE(56);
  const firstMiniFatSector = buf.readInt32LE(60);
  const numMiniFatSectors = buf.readUInt32LE(64);
  const firstDifatSector = buf.readInt32LE(68);
  const numDifatSectors = buf.readUInt32LE(72);

  const sectorOffset = (secId: number) => 512 + secId * sectorSize;
  const maxSectors = Math.floor((buf.length - 512) / sectorSize);

  // Collect FAT sector IDs from header DIFAT (109 entries) + extra DIFAT chain
  const fatSectorIds: number[] = [];
  for (let i = 0; i < 109; i += 1) {
    const sid = buf.readInt32LE(76 + i * 4);
    if (sid >= 0 && sid < maxSectors) fatSectorIds.push(sid);
  }
  let difatSec = firstDifatSector;
  let difatGuard = 0;
  while (difatSec >= 0 && difatSec < maxSectors && difatGuard < numDifatSectors + 4) {
    difatGuard += 1;
    const off = sectorOffset(difatSec);
    if (off + sectorSize > buf.length) break;
    const entries = sectorSize / 4 - 1;
    for (let i = 0; i < entries; i += 1) {
      const sid = buf.readInt32LE(off + i * 4);
      if (sid >= 0 && sid < maxSectors) fatSectorIds.push(sid);
    }
    difatSec = buf.readInt32LE(off + entries * 4);
  }

  // Build FAT table
  const fat: number[] = [];
  for (const fsid of fatSectorIds) {
    const off = sectorOffset(fsid);
    if (off + sectorSize > buf.length) continue;
    for (let i = 0; i < sectorSize; i += 4) {
      fat.push(buf.readInt32LE(off + i));
    }
  }

  const readRegularChain = (startSector: number, sizeLimit?: number): Buffer => {
    const chunks: Buffer[] = [];
    const visited = new Set<number>();
    let sec = startSector;
    let total = 0;
    while (sec >= 0 && sec < maxSectors && !visited.has(sec)) {
      visited.add(sec);
      const off = sectorOffset(sec);
      if (off + sectorSize > buf.length) break;
      chunks.push(buf.subarray(off, off + sectorSize));
      total += sectorSize;
      if (sizeLimit !== undefined && total >= sizeLimit) break;
      sec = sec < fat.length ? fat[sec] : -2;
    }
    const merged = Buffer.concat(chunks);
    return sizeLimit !== undefined ? merged.subarray(0, sizeLimit) : merged;
  };

  // Read Directory entries (128 bytes each)
  const dirBuf = readRegularChain(firstDirSector);
  let rootStartSector = -2;
  let rootSize = 0;
  let wbStartSector = -2;
  let wbSize = 0;

  for (let off = 0; off + 128 <= dirBuf.length; off += 128) {
    const nameByteLen = dirBuf.readUInt16LE(off + 64);
    const objType = dirBuf.readUInt8(off + 66);
    if (objType === 0 || nameByteLen < 2 || nameByteLen > 64) continue;
    const name = dirBuf
      .subarray(off, off + nameByteLen - 2)
      .toString('utf16le')
      .trim();
    const startSec = dirBuf.readInt32LE(off + 116);
    const streamSize = dirBuf.readUInt32LE(off + 120);

    if (objType === 5) {
      rootStartSector = startSec;
      rootSize = streamSize;
    } else if (objType === 2 && /^(workbook|book)$/i.test(name)) {
      wbStartSector = startSec;
      wbSize = streamSize;
      break;
    }
  }

  if (wbStartSector < 0 || wbSize <= 0) return null;

  // Mini-stream vs regular stream
  if (wbSize < miniStreamCutoff && rootStartSector >= 0 && firstMiniFatSector >= 0 && numMiniFatSectors > 0) {
    const miniStream = readRegularChain(rootStartSector, rootSize);
    const miniFatBuf = readRegularChain(firstMiniFatSector);
    const miniFat: number[] = [];
    for (let i = 0; i + 4 <= miniFatBuf.length; i += 4) {
      miniFat.push(miniFatBuf.readInt32LE(i));
    }
    const chunks: Buffer[] = [];
    const visited = new Set<number>();
    let sec = wbStartSector;
    let total = 0;
    while (sec >= 0 && !visited.has(sec) && total < wbSize) {
      visited.add(sec);
      const off = sec * miniSectorSize;
      if (off + miniSectorSize > miniStream.length) break;
      chunks.push(miniStream.subarray(off, off + miniSectorSize));
      total += miniSectorSize;
      sec = sec < miniFat.length ? miniFat[sec] : -2;
    }
    return Buffer.concat(chunks).subarray(0, wbSize);
  }

  return readRegularChain(wbStartSector, wbSize);
}

function decodeRkNumber(rk: number): number {
  const isDiv100 = (rk & 0x01) !== 0;
  const isInt = (rk & 0x02) !== 0;
  let val: number;
  if (isInt) {
    val = rk >> 2;
  } else {
    const tmp = Buffer.alloc(8);
    tmp.writeUInt32LE(0, 0);
    tmp.writeUInt32LE((rk & 0xfffffffc) >>> 0, 4);
    val = tmp.readDoubleLE(0);
  }
  return isDiv100 ? val / 100 : val;
}

function formatNumberCell(num: number): string {
  if (!Number.isFinite(num)) return '';
  if (Math.abs(num - Math.round(num)) < 1e-9) return String(Math.round(num));
  return String(Math.round(num * 10000) / 10000);
}

function readBiffShortString(buf: Buffer, offset: number): { text: string; nextOffset: number } {
  if (offset + 2 > buf.length) return { text: '', nextOffset: buf.length };
  const charCount = buf.readUInt8(offset);
  const flags = buf.readUInt8(offset + 1);
  const isUtf16 = (flags & 0x01) !== 0;
  const start = offset + 2;
  const byteLen = isUtf16 ? charCount * 2 : charCount;
  if (start + byteLen > buf.length) {
    return { text: '', nextOffset: buf.length };
  }
  const text = isUtf16
    ? buf.subarray(start, start + byteLen).toString('utf16le')
    : buf.subarray(start, start + byteLen).toString('latin1');
  return { text, nextOffset: start + byteLen };
}

function readBiffUnicodeString(buf: Buffer, offset: number): { text: string; nextOffset: number } {
  if (offset + 3 > buf.length) return { text: '', nextOffset: buf.length };
  const charCount = buf.readUInt16LE(offset);
  const flags = buf.readUInt8(offset + 2);
  let pos = offset + 3;
  const isUtf16 = (flags & 0x01) !== 0;
  const hasExtended = (flags & 0x04) !== 0;
  const hasRich = (flags & 0x08) !== 0;
  let richRuns = 0;
  let extSize = 0;

  if (hasRich && pos + 2 <= buf.length) {
    richRuns = buf.readUInt16LE(pos);
    pos += 2;
  }
  if (hasExtended && pos + 4 <= buf.length) {
    extSize = buf.readUInt32LE(pos);
    pos += 4;
  }

  const byteLen = isUtf16 ? charCount * 2 : charCount;
  const end = Math.min(buf.length, pos + byteLen);
  const text = isUtf16
    ? buf.subarray(pos, end).toString('utf16le')
    : buf.subarray(pos, end).toString('latin1');

  return { text, nextOffset: Math.min(buf.length, end + richRuns * 4 + extSize) };
}

interface BiffRecord {
  type: number;
  offset: number;
  data: Buffer;
}

function parseSstStrings(sstAndContinues: Buffer[]): string[] {
  if (sstAndContinues.length === 0 || sstAndContinues[0].length < 8) return [];
  const totalUnique = sstAndContinues[0].readUInt32LE(4);
  const strings: string[] = [];

  let chunkIdx = 0;
  let pos = 8;

  const ensureByte = (): boolean => {
    while (chunkIdx < sstAndContinues.length && pos >= sstAndContinues[chunkIdx].length) {
      chunkIdx += 1;
      pos = 0;
    }
    return chunkIdx < sstAndContinues.length;
  };

  const readByte = (): number => {
    if (!ensureByte()) return 0;
    return sstAndContinues[chunkIdx].readUInt8(pos++);
  };

  const readUInt16 = (): number => {
    const lo = readByte();
    const hi = readByte();
    return lo | (hi << 8);
  };

  const readUInt32 = (): number => {
    const b0 = readByte();
    const b1 = readByte();
    const b2 = readByte();
    const b3 = readByte();
    return (b0 | (b1 << 8) | (b2 << 16) | (b3 << 24)) >>> 0;
  };

  const skipBytes = (count: number) => {
    let left = count;
    while (left > 0 && ensureByte()) {
      const avail = sstAndContinues[chunkIdx].length - pos;
      const step = Math.min(left, avail);
      pos += step;
      left -= step;
    }
  };

  for (let s = 0; s < totalUnique && strings.length < 50000; s += 1) {
    if (!ensureByte()) break;
    const charCount = readUInt16();
    const flags = readByte();
    let isUtf16 = (flags & 0x01) !== 0;
    const hasExtended = (flags & 0x04) !== 0;
    const hasRich = (flags & 0x08) !== 0;
    const richRuns = hasRich ? readUInt16() : 0;
    const extSize = hasExtended ? readUInt32() : 0;

    let charsLeft = charCount;
    let text = '';
    while (charsLeft > 0) {
      if (pos >= sstAndContinues[chunkIdx].length) {
        chunkIdx += 1;
        pos = 0;
        if (chunkIdx >= sstAndContinues.length) break;
        // CONTINUE record starts with a 1-byte compression flag for split strings
        const contFlags = sstAndContinues[chunkIdx].readUInt8(pos++);
        isUtf16 = (contFlags & 0x01) !== 0;
      }
      const chunk = sstAndContinues[chunkIdx];
      const availBytes = chunk.length - pos;
      const bytesPerChar = isUtf16 ? 2 : 1;
      const canReadChars = Math.min(charsLeft, Math.floor(availBytes / bytesPerChar));
      if (canReadChars <= 0) {
        pos = chunk.length;
        continue;
      }
      const byteLen = canReadChars * bytesPerChar;
      text += isUtf16
        ? chunk.subarray(pos, pos + byteLen).toString('utf16le')
        : chunk.subarray(pos, pos + byteLen).toString('latin1');
      pos += byteLen;
      charsLeft -= canReadChars;
    }

    if (richRuns > 0) skipBytes(richRuns * 4);
    if (extSize > 0) skipBytes(extSize);
    strings.push(text.replace(/\s+/g, ' ').trim());
  }

  return strings;
}

function parseBiff8Workbook(stream: Buffer): ExtractedSheet[] {
  const records: BiffRecord[] = [];
  let pos = 0;
  while (pos + 4 <= stream.length) {
    const type = stream.readUInt16LE(pos);
    const len = stream.readUInt16LE(pos + 2);
    if (pos + 4 + len > stream.length) break;
    records.push({ type, offset: pos, data: stream.subarray(pos + 4, pos + 4 + len) });
    pos += 4 + len;
  }

  const boundSheets: Array<{ name: string; bofOffset: number }> = [];
  let sstStrings: string[] = [];

  for (let i = 0; i < records.length; i += 1) {
    const rec = records[i];
    if (rec.type === 0x0085 && rec.data.length >= 8) {
      // BOUNDSHEET
      const bofOffset = rec.data.readUInt32LE(0);
      const sheetType = rec.data.readUInt8(5); // 0 = worksheet
      if (sheetType === 0) {
        const { text } = readBiffShortString(rec.data, 6);
        boundSheets.push({ name: text.trim() || `Vərəq ${boundSheets.length + 1}`, bofOffset });
      }
    } else if (rec.type === 0x00fc) {
      // SST + following CONTINUE (0x003c) records
      const chunks: Buffer[] = [rec.data];
      while (i + 1 < records.length && records[i + 1].type === 0x003c) {
        i += 1;
        chunks.push(records[i].data);
      }
      sstStrings = parseSstStrings(chunks);
    }
  }

  const sheets: ExtractedSheet[] = [];
  for (const bs of boundSheets.slice(0, 12)) {
    const startIdx = records.findIndex((r) => r.offset >= bs.bofOffset && r.type === 0x0809);
    if (startIdx < 0) continue;

    const rowMap = new Map<number, Map<number, string>>();
    let lastFormulaCell: { r: number; c: number } | null = null;

    const setCell = (r: number, c: number, val: string) => {
      if (r < 0 || r >= 800 || c < 0 || c >= 20) return;
      const clean = val.replace(/\s+/g, ' ').trim();
      if (!clean) return;
      let cols = rowMap.get(r);
      if (!cols) {
        cols = new Map<number, string>();
        rowMap.set(r, cols);
      }
      cols.set(c, clean);
    };

    for (let i = startIdx + 1; i < records.length; i += 1) {
      const rec = records[i];
      if (rec.type === 0x000a) break; // EOF of worksheet

      if (rec.type === 0x00fd && rec.data.length >= 10) {
        // LABELSST
        const r = rec.data.readUInt16LE(0);
        const c = rec.data.readUInt16LE(2);
        const sstIdx = rec.data.readUInt32LE(6);
        if (sstIdx < sstStrings.length) setCell(r, c, sstStrings[sstIdx]);
        lastFormulaCell = null;
      } else if ((rec.type === 0x0204 || rec.type === 0x00d6) && rec.data.length >= 9) {
        // LABEL / RSTRING
        const r = rec.data.readUInt16LE(0);
        const c = rec.data.readUInt16LE(2);
        const { text } = readBiffUnicodeString(rec.data, 6);
        setCell(r, c, text);
        lastFormulaCell = null;
      } else if (rec.type === 0x0203 && rec.data.length >= 14) {
        // NUMBER
        const r = rec.data.readUInt16LE(0);
        const c = rec.data.readUInt16LE(2);
        const num = rec.data.readDoubleLE(6);
        setCell(r, c, formatNumberCell(num));
        lastFormulaCell = null;
      } else if (rec.type === 0x027e && rec.data.length >= 10) {
        // RK
        const r = rec.data.readUInt16LE(0);
        const c = rec.data.readUInt16LE(2);
        const rk = rec.data.readInt32LE(6);
        setCell(r, c, formatNumberCell(decodeRkNumber(rk)));
        lastFormulaCell = null;
      } else if (rec.type === 0x00bd && rec.data.length >= 12) {
        // MULRK
        const r = rec.data.readUInt16LE(0);
        const firstCol = rec.data.readUInt16LE(2);
        const lastCol = rec.data.readUInt16LE(rec.data.length - 2);
        let p = 4;
        for (let c = firstCol; c <= lastCol && p + 6 <= rec.data.length - 2; c += 1) {
          const rk = rec.data.readInt32LE(p + 2);
          setCell(r, c, formatNumberCell(decodeRkNumber(rk)));
          p += 6;
        }
        lastFormulaCell = null;
      } else if (rec.type === 0x0006 && rec.data.length >= 20) {
        // FORMULA (cached result)
        const r = rec.data.readUInt16LE(0);
        const c = rec.data.readUInt16LE(2);
        const byte6 = rec.data.readUInt8(12);
        const byte7 = rec.data.readUInt8(13);
        if (byte6 === 0xff && byte7 === 0xff) {
          // Special value: type 0 = string in following STRING (0x0207) record
          const specialType = rec.data.readUInt8(6);
          lastFormulaCell = specialType === 0 ? { r, c } : null;
        } else {
          const num = rec.data.readDoubleLE(6);
          setCell(r, c, formatNumberCell(num));
          lastFormulaCell = null;
        }
      } else if (rec.type === 0x0207 && lastFormulaCell && rec.data.length >= 3) {
        // STRING cached result of previous FORMULA
        const { text } = readBiffUnicodeString(rec.data, 0);
        setCell(lastFormulaCell.r, lastFormulaCell.c, text);
        lastFormulaCell = null;
      } else {
        lastFormulaCell = null;
      }
    }

    const sortedRowNums = Array.from(rowMap.keys()).sort((a, b) => a - b);
    const rows: string[][] = [];
    for (const rNum of sortedRowNums) {
      const cols = rowMap.get(rNum)!;
      const maxC = Math.max(...Array.from(cols.keys()));
      const rowArr: string[] = [];
      for (let c = 0; c <= maxC; c += 1) {
        rowArr.push(cols.get(c) ?? '');
      }
      if (rowArr.some((cell) => cell !== '')) {
        rows.push(rowArr);
      }
    }

    if (rows.length > 0) {
      sheets.push({ sheetName: bs.name, rows });
    }
  }

  return sheets;
}

/**
 * Extracts sheets from a legacy .xls buffer (BIFF8 OLE2, SpreadsheetML XML, or HTML table).
 */
export function extractLegacyXlsSheets(buffer: Buffer): ExtractedSheet[] {
  if (isOle2Buffer(buffer)) {
    const wbStream = extractOle2WorkbookStream(buffer);
    if (!wbStream) return [];
    return parseBiff8Workbook(wbStream);
  }

  const text = buffer.toString('utf8');
  if (/<(?:\w+:)?Worksheet\b/i.test(text) && /<(?:\w+:)?Row\b/i.test(text)) {
    return parseSpreadsheetMlXml(text);
  }
  if (/<table\b/i.test(text) && /<tr\b/i.test(text)) {
    return parseHtmlTableXls(text);
  }

  return [];
}
