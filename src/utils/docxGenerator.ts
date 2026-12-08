import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { saveAs } from 'file-saver';
import {
  EMPTY_BAIL_INFO,
  type ArrestOfficer,
  type BailInfo,
  type CaseFields,
  type EvidencePhotos,
} from '../types/case';
import { formatBahtAmount, numberToThaiBahtText, parseThaiDateParts } from './thaiBaht';

const BASE_URL = import.meta.env.BASE_URL;
const DEFAULT_ARREST_TEMPLATE_URL = `${BASE_URL}templates/arrest-template.docx`;
const DEFAULT_MAP_TEMPLATE_URL = `${BASE_URL}templates/map-template.docx`;
const DEFAULT_BAIL_TEMPLATE_URL = `${BASE_URL}templates/bail-template.docx`;
const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const XML_NS = 'http://www.w3.org/XML/1998/namespace';

export async function fetchDefaultTemplateBuffer(): Promise<ArrayBuffer> {
  const res = await fetch(DEFAULT_ARREST_TEMPLATE_URL);
  if (!res.ok) {
    throw new Error(`ไม่สามารถโหลดไฟล์แม่แบบบันทึกจับกุมได้ (${res.status})`);
  }
  return res.arrayBuffer();
}

export async function fetchMapTemplateBuffer(): Promise<ArrayBuffer> {
  const res = await fetch(DEFAULT_MAP_TEMPLATE_URL);
  if (!res.ok) {
    throw new Error(`ไม่สามารถโหลดไฟล์แม่แบบแผนผังจุดเกิดเหตุได้ (${res.status})`);
  }
  return res.arrayBuffer();
}

export async function fetchBailTemplateBuffer(): Promise<ArrayBuffer> {
  const res = await fetch(DEFAULT_BAIL_TEMPLATE_URL);
  if (!res.ok) {
    throw new Error(`ไม่สามารถโหลดไฟล์แม่แบบคำขอประกันได้ (${res.status})`);
  }
  return res.arrayBuffer();
}

export function extractTemplatePlaceholders(buffer: ArrayBuffer): string[] {
  const zip = new PizZip(buffer);
  const xmlFiles = [
    'word/document.xml',
    'word/header1.xml',
    'word/header2.xml',
    'word/footer1.xml',
    'word/footer2.xml',
  ];
  const found = new Set<string>();

  for (const file of xmlFiles) {
    const entry = zip.file(file);
    if (!entry) continue;
    const text = entry.asText().replace(/<[^>]+>/g, '');
    const matches = text.match(/\{\{[^}]+\}\}/g);
    if (matches) {
      for (const m of matches) {
        found.add(m.slice(2, -2).trim());
      }
    }
  }
  return Array.from(found);
}

async function dataUrlToJpegUint8Array(dataUrl: string, maxDim = 1400): Promise<Uint8Array> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
    el.src = dataUrl;
  });

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('ไม่สามารถประมวลผลรูปภาพผ่าน Canvas ได้');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('แปลงรูปภาพเป็น JPEG ไม่สำเร็จ'))),
      'image/jpeg',
      0.88
    );
  });

  const buf = await blob.arrayBuffer();
  return new Uint8Array(buf);
}

function createStyledParagraph(
  xmlDoc: Document,
  text: string,
  fontSizeHalfPt = '32',
  align: 'center' | 'left' = 'center',
  spacingBefore = '80',
  spacingAfter = '20',
  indentLeftDxa = 0
): Element {
  const p = xmlDoc.createElementNS(W_NS, 'w:p');
  const pPr = xmlDoc.createElementNS(W_NS, 'w:pPr');

  const jc = xmlDoc.createElementNS(W_NS, 'w:jc');
  jc.setAttributeNS(W_NS, 'w:val', align);
  pPr.appendChild(jc);

  if (indentLeftDxa > 0) {
    const ind = xmlDoc.createElementNS(W_NS, 'w:ind');
    ind.setAttributeNS(W_NS, 'w:left', String(indentLeftDxa));
    pPr.appendChild(ind);
  }

  const spacing = xmlDoc.createElementNS(W_NS, 'w:spacing');
  spacing.setAttributeNS(W_NS, 'w:before', spacingBefore);
  spacing.setAttributeNS(W_NS, 'w:after', spacingAfter);
  pPr.appendChild(spacing);

  const r = xmlDoc.createElementNS(W_NS, 'w:r');
  const rPr = xmlDoc.createElementNS(W_NS, 'w:rPr');

  const rFonts = xmlDoc.createElementNS(W_NS, 'w:rFonts');
  rFonts.setAttributeNS(W_NS, 'w:ascii', 'TH SarabunPSK');
  rFonts.setAttributeNS(W_NS, 'w:eastAsia', 'TH SarabunPSK');
  rFonts.setAttributeNS(W_NS, 'w:hAnsi', 'TH SarabunPSK');
  rFonts.setAttributeNS(W_NS, 'w:cs', 'TH SarabunPSK');
  rPr.appendChild(rFonts);

  const sz = xmlDoc.createElementNS(W_NS, 'w:sz');
  sz.setAttributeNS(W_NS, 'w:val', fontSizeHalfPt);
  rPr.appendChild(sz);

  const szCs = xmlDoc.createElementNS(W_NS, 'w:szCs');
  szCs.setAttributeNS(W_NS, 'w:val', fontSizeHalfPt);
  rPr.appendChild(szCs);
  rPr.appendChild(xmlDoc.createElementNS(W_NS, 'w:cs'));

  const t = xmlDoc.createElementNS(W_NS, 'w:t');
  t.setAttributeNS(XML_NS, 'xml:space', 'preserve');
  t.textContent = text;

  r.appendChild(rPr);
  r.appendChild(t);
  p.appendChild(pPr);
  p.appendChild(r);
  return p;
}

let measureCtx: CanvasRenderingContext2D | null = null;

function measureTextDxa(text: string): number {
  if (typeof document !== 'undefined') {
    if (!measureCtx) {
      const c = document.createElement('canvas');
      measureCtx = c.getContext('2d');
    }
    if (measureCtx) {
      measureCtx.font = '16pt "TH SarabunPSK", sans-serif';
      return Math.round(measureCtx.measureText(text).width * 15);
    }
  }
  const baseChars = text.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length;
  return baseChars * 74;
}

const SIG_DOTS = '..............................................';
const RIGHT_COL_DXA = 4440;

function getDotCenterOffsetDxa(): number {
  return measureTextDxa('ลงชื่อ') + Math.round(measureTextDxa(SIG_DOTS) / 2);
}

function computeLeftTabForCenter(text: string, centerDxa: number, minPosDxa: number): number {
  const half = Math.round(measureTextDxa(text) / 2);
  return Math.max(minPosDxa, centerDxa - half);
}

function createTabSigPairParagraphs(
  xmlDoc: Document,
  leftSig: string,
  rightSig: string | null,
  leftName: string,
  rightName: string | null
): [Element, Element] {
  const makeRun = (text: string, withTab: boolean) => {
    const r = xmlDoc.createElementNS(W_NS, 'w:r');
    const rPr = xmlDoc.createElementNS(W_NS, 'w:rPr');

    const rf = xmlDoc.createElementNS(W_NS, 'w:rFonts');
    rf.setAttributeNS(W_NS, 'w:ascii', 'TH SarabunPSK');
    rf.setAttributeNS(W_NS, 'w:eastAsia', 'TH SarabunPSK');
    rf.setAttributeNS(W_NS, 'w:hAnsi', 'TH SarabunPSK');
    rf.setAttributeNS(W_NS, 'w:cs', 'TH SarabunPSK');
    rPr.appendChild(rf);

    const sz = xmlDoc.createElementNS(W_NS, 'w:sz');
    sz.setAttributeNS(W_NS, 'w:val', '32');
    rPr.appendChild(sz);

    const szCs = xmlDoc.createElementNS(W_NS, 'w:szCs');
    szCs.setAttributeNS(W_NS, 'w:val', '32');
    rPr.appendChild(szCs);
    rPr.appendChild(xmlDoc.createElementNS(W_NS, 'w:cs'));

    r.appendChild(rPr);
    if (withTab) {
      r.appendChild(xmlDoc.createElementNS(W_NS, 'w:tab'));
    }
    const t = xmlDoc.createElementNS(W_NS, 'w:t');
    t.setAttributeNS(XML_NS, 'xml:space', 'preserve');
    t.textContent = text;
    r.appendChild(t);
    return r;
  };

  // Line 1: ลงชื่อ... left (0) + left-tab(RIGHT_COL_DXA) right
  const p1 = xmlDoc.createElementNS(W_NS, 'w:p');
  const p1Pr = xmlDoc.createElementNS(W_NS, 'w:pPr');
  const p1Tabs = xmlDoc.createElementNS(W_NS, 'w:tabs');
  const p1Tab = xmlDoc.createElementNS(W_NS, 'w:tab');
  p1Tab.setAttributeNS(W_NS, 'w:val', 'left');
  p1Tab.setAttributeNS(W_NS, 'w:pos', String(RIGHT_COL_DXA));
  p1Tabs.appendChild(p1Tab);
  p1Pr.appendChild(p1Tabs);

  const p1Sp = xmlDoc.createElementNS(W_NS, 'w:spacing');
  p1Sp.setAttributeNS(W_NS, 'w:before', '120');
  p1Sp.setAttributeNS(W_NS, 'w:after', '0');
  p1Pr.appendChild(p1Sp);

  const p1Jc = xmlDoc.createElementNS(W_NS, 'w:jc');
  p1Jc.setAttributeNS(W_NS, 'w:val', 'left');
  p1Pr.appendChild(p1Jc);
  p1.appendChild(p1Pr);

  p1.appendChild(makeRun(leftSig, false));
  if (rightSig) p1.appendChild(makeRun(rightSig, true));

  // Line 2: (name) positioned via left-tabs centered on each dotted line
  const dotCenter = getDotCenterOffsetDxa();
  const leftPos = computeLeftTabForCenter(leftName, dotCenter, 0);
  const leftEnd = leftPos + measureTextDxa(leftName);
  const rightPos = rightName
    ? computeLeftTabForCenter(rightName, RIGHT_COL_DXA + dotCenter, leftEnd + 240)
    : RIGHT_COL_DXA + dotCenter;

  const p2 = xmlDoc.createElementNS(W_NS, 'w:p');
  const p2Pr = xmlDoc.createElementNS(W_NS, 'w:pPr');
  const p2Tabs = xmlDoc.createElementNS(W_NS, 'w:tabs');

  if (leftPos > 0) {
    const cTab1 = xmlDoc.createElementNS(W_NS, 'w:tab');
    cTab1.setAttributeNS(W_NS, 'w:val', 'left');
    cTab1.setAttributeNS(W_NS, 'w:pos', String(leftPos));
    p2Tabs.appendChild(cTab1);
  }

  if (rightName) {
    const cTab2 = xmlDoc.createElementNS(W_NS, 'w:tab');
    cTab2.setAttributeNS(W_NS, 'w:val', 'left');
    cTab2.setAttributeNS(W_NS, 'w:pos', String(rightPos));
    p2Tabs.appendChild(cTab2);
  }
  if (p2Tabs.childNodes.length > 0) {
    p2Pr.appendChild(p2Tabs);
  }

  const p2Sp = xmlDoc.createElementNS(W_NS, 'w:spacing');
  p2Sp.setAttributeNS(W_NS, 'w:before', '0');
  p2Sp.setAttributeNS(W_NS, 'w:after', '60');
  p2Pr.appendChild(p2Sp);

  const p2Jc = xmlDoc.createElementNS(W_NS, 'w:jc');
  p2Jc.setAttributeNS(W_NS, 'w:val', 'left');
  p2Pr.appendChild(p2Jc);
  p2.appendChild(p2Pr);

  p2.appendChild(makeRun(leftName, leftPos > 0));
  if (rightName) p2.appendChild(makeRun(rightName, true));

  return [p1, p2];
}

function alignTemplateSignatureNameParagraph(
  xmlDoc: Document,
  p: Element,
  leftText: string,
  rightText: string | null,
  baseOffsetDxa = 0
): void {
  const pPr = p.getElementsByTagNameNS(W_NS, 'pPr')[0];
  if (!pPr) return;
  const oldTabs = pPr.getElementsByTagNameNS(W_NS, 'tabs')[0];
  if (oldTabs) pPr.removeChild(oldTabs);

  const dotCenter = getDotCenterOffsetDxa();
  const leftPos = computeLeftTabForCenter(leftText, baseOffsetDxa + dotCenter, baseOffsetDxa > 0 ? 1440 : 0);
  const leftEnd = leftPos + measureTextDxa(leftText);
  const rightPos = rightText
    ? computeLeftTabForCenter(rightText, RIGHT_COL_DXA + dotCenter, leftEnd + 240)
    : RIGHT_COL_DXA + dotCenter;

  const newTabs = xmlDoc.createElementNS(W_NS, 'w:tabs');
  if (leftPos > 0) {
    const t1 = xmlDoc.createElementNS(W_NS, 'w:tab');
    t1.setAttributeNS(W_NS, 'w:val', 'left');
    t1.setAttributeNS(W_NS, 'w:pos', String(leftPos));
    newTabs.appendChild(t1);
  }

  if (rightText) {
    const t2 = xmlDoc.createElementNS(W_NS, 'w:tab');
    t2.setAttributeNS(W_NS, 'w:val', 'left');
    t2.setAttributeNS(W_NS, 'w:pos', String(rightPos));
    newTabs.appendChild(t2);
  }
  if (newTabs.childNodes.length > 0) {
    pPr.insertBefore(newTabs, pPr.firstChild);
  }

  // If leftPos === 0, remove leading <w:tab/> inside a run (NOT <w:tabs><w:tab/> in pPr!)
  if (leftPos === 0) {
    const runTabs = Array.from(p.getElementsByTagNameNS(W_NS, 'tab')).filter(
      (el) => el.parentNode && (el.parentNode as Element).localName === 'r'
    );
    if (runTabs[0]) runTabs[0].parentNode?.removeChild(runTabs[0]);
  }
}

function injectOfficersIntoArrestXml(
  xmlString: string,
  officers: ArrestOfficer[],
  suspectName: string,
  interpreterName: string,
  supervisorName: string
): string {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlString, 'application/xml');
  const body = xmlDoc.getElementsByTagNameNS(W_NS, 'body')[0];
  if (!body) return xmlString;

  const list =
    officers.length > 0
      ? officers
      : [
          { id: 'def1', name: '', role: 'ผู้จับกุม' },
          { id: 'def2', name: '', role: 'ผู้จับกุม/ผู้บันทึก' },
        ];

  const allParas = Array.from(xmlDoc.getElementsByTagNameNS(W_NS, 'p'));
  let inPage4 = false;
  for (const p of allParas) {
    if (p.parentNode !== body) continue;
    const text = (p.textContent ?? '').trim();
    if (text.includes('หลักฐานประกอบบันทึกการตรวจค้น-จับกุม')) inPage4 = true;
    if (text.includes('/บัญชี')) inPage4 = false;

    if (inPage4 && text === '({{ชื่อผู้ต้องหา}})') {
      alignTemplateSignatureNameParagraph(
        xmlDoc,
        p,
        `(${suspectName || '                        '})`,
        null,
        3200
      );
    } else if (inPage4 && text === '({{ชื่อล่าม}})') {
      alignTemplateSignatureNameParagraph(
        xmlDoc,
        p,
        `(${interpreterName || '                        '})`,
        null,
        3200
      );
    } else if (text.includes('{{ชื่อผู้ต้องหา}}') && text.includes('{{ชื่อล่าม}}')) {
      alignTemplateSignatureNameParagraph(
        xmlDoc,
        p,
        `(${suspectName || '                        '})`,
        `(${interpreterName || '                        '})`,
        0
      );
    } else if (text.trim() === '({{ผู้ควบคุม}})') {
      alignTemplateSignatureNameParagraph(
        xmlDoc,
        p,
        `(${supervisorName || '                        '})`,
        null,
        inPage4 ? 3200 : 0
      );
    } else if (text.includes('ลงชื่อ') && text.includes('ผู้จับกุม') && !text.includes('ผู้ควบคุม')) {
      let nextEl = p.nextElementSibling;
      while (nextEl && nextEl.localName !== 'p') {
        nextEl = nextEl.nextElementSibling;
      }

      for (let i = 0; i < list.length; i += 2) {
        const left = list[i];
        const right = list[i + 1];
        const leftSig = `ลงชื่อ${SIG_DOTS}${(left.role || 'ผู้จับกุม').trim()}`;
        const leftName = `(${left.name.trim() || '                        '})`;
        const rightSig = right
          ? `ลงชื่อ${SIG_DOTS}${(right.role || 'ผู้จับกุม').trim()}`
          : null;
        const rightName = right ? `(${right.name.trim() || '                        '})` : null;

        const [p1, p2] = createTabSigPairParagraphs(xmlDoc, leftSig, rightSig, leftName, rightName);
        body.insertBefore(p1, p);
        body.insertBefore(p2, p);
      }

      body.removeChild(p);
      if (nextEl && (nextEl.textContent ?? '').includes('()')) {
        body.removeChild(nextEl);
      }
    }
  }

  return new XMLSerializer().serializeToString(xmlDoc);
}

function injectOfficersIntoMapXml(
  xmlString: string,
  officers: ArrestOfficer[],
  supervisorName: string,
  suspectName: string,
  interpreterName: string
): string {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlString, 'application/xml');
  const tbl = xmlDoc.getElementsByTagNameNS(W_NS, 'tbl')[0];
  if (!tbl) return xmlString;

  // Balance Col 0 and Col 1 widths evenly (5166 + 5166 = 10332 dxa, keeping Col 2 at 3969 dxa)
  // so both columns share identical signature widths & fit long role titles on one line
  const tblGrid = tbl.getElementsByTagNameNS(W_NS, 'tblGrid')[0];
  if (tblGrid) {
    const gridCols = Array.from(tblGrid.getElementsByTagNameNS(W_NS, 'gridCol'));
    if (gridCols.length >= 2) {
      gridCols[0].setAttributeNS(W_NS, 'w:w', '5166');
      gridCols[1].setAttributeNS(W_NS, 'w:w', '5166');
    }
  }

  const rows = Array.from(tbl.getElementsByTagNameNS(W_NS, 'tr'));
  for (const r of rows) {
    const tcs = Array.from(r.getElementsByTagNameNS(W_NS, 'tc'));
    for (let ci = 0; ci < 2 && ci < tcs.length; ci++) {
      const tcPr = tcs[ci].getElementsByTagNameNS(W_NS, 'tcPr')[0];
      const tcW = tcPr?.getElementsByTagNameNS(W_NS, 'tcW')[0];
      if (tcW) tcW.setAttributeNS(W_NS, 'w:w', '5166');
    }
  }

  const topRow = rows[0];
  const sigRow = rows[2];
  if (!topRow || !sigRow) return xmlString;

  const topCells = Array.from(topRow.getElementsByTagNameNS(W_NS, 'tc'));
  const cells = Array.from(sigRow.getElementsByTagNameNS(W_NS, 'tc'));
  if (topCells.length < 2 || cells.length < 3) return xmlString;

  const clearCellKeepPr = (tc: Element) => {
    const children = Array.from(tc.childNodes);
    for (const ch of children) {
      if (ch.nodeType === 1 && (ch as Element).localName !== 'tcPr') {
        tc.removeChild(ch);
      }
    }
  };

  clearCellKeepPr(topCells[0]);
  clearCellKeepPr(topCells[1]);
  cells.forEach(clearCellKeepPr);

  const MAP_SIG_DOTS = '................................';
  const mapDotCenter = measureTextDxa('(ลงชื่อ)') + Math.round(measureTextDxa(MAP_SIG_DOTS) / 2);

  // Trim Row 1 spacer height slightly so Row 0 -> Row 2 matches inter-officer spacing naturally
  const spacerRow = rows[1];
  if (spacerRow) {
    const spacerPs = Array.from(spacerRow.getElementsByTagNameNS(W_NS, 'p'));
    for (const spP of spacerPs) {
      const spPr = spP.getElementsByTagNameNS(W_NS, 'pPr')[0];
      if (!spPr) continue;
      const oldSp = spPr.getElementsByTagNameNS(W_NS, 'spacing')[0];
      if (oldSp) {
        oldSp.setAttributeNS(W_NS, 'w:before', '0');
        oldSp.setAttributeNS(W_NS, 'w:after', '0');
        oldSp.setAttributeNS(W_NS, 'w:line', '220');
        oldSp.setAttributeNS(W_NS, 'w:lineRule', 'exact');
      }
    }
  }

  const appendMapSigBlock = (
    cell: Element,
    roleLabel: string,
    rawName: string,
    blockBeforeDxa: string
  ) => {
    const nameText = rawName.trim() ? rawName.trim() : '                          ';
    const fullName = `(${nameText})`;
    const nameIndent = Math.max(0, mapDotCenter - Math.round(measureTextDxa(fullName) / 2));
    cell.appendChild(
      createStyledParagraph(
        xmlDoc,
        `(ลงชื่อ)${MAP_SIG_DOTS}${roleLabel}`,
        '32',
        'left',
        blockBeforeDxa,
        '0',
        0
      )
    );
    cell.appendChild(
      createStyledParagraph(xmlDoc, fullName, '32', 'left', '0', '0', nameIndent)
    );
  };

  // Row 0: Suspect (Col 0) & Interpreter (Col 1) with the exact same geometry as Row 2
  appendMapSigBlock(topCells[0], 'ผู้ต้องหา', suspectName, '0');
  appendMapSigBlock(topCells[1], 'ล่าม', interpreterName, '0');

  const list =
    officers.length > 0
      ? officers
      : [
          { id: 'm1', name: '', role: 'ผู้จับกุม' },
          { id: 'm2', name: '', role: 'ผู้จับกุม/ผู้บันทึก' },
        ];

  const supColIdx = list.length % 2 === 1 ? 1 : 0;
  const colBlockCounts = [0, 0];
  list.forEach((_, idx) => {
    colBlockCounts[idx % 2]++;
  });
  colBlockCounts[supColIdx]++;
  const maxPerCol = Math.max(colBlockCounts[0], colBlockCounts[1]);
  const interBlockBefore = maxPerCol <= 3 ? '240' : maxPerCol === 4 ? '140' : '60';

  // Row 2: Distribute arresting officers across Cell 0 & Cell 1 only (Cell 2 is vMerge'd with Row 0)
  const placedCounts = [0, 0];
  list.forEach((off, idx) => {
    const colIdx = idx % 2;
    const roleText = (off.role || 'ผู้จับกุม').trim();
    const displayRole = roleText.startsWith('เจ้าหน้าที่') ? roleText : `เจ้าหน้าที่${roleText}`;
    const beforeDxa = placedCounts[colIdx] === 0 ? '0' : interBlockBefore;
    appendMapSigBlock(cells[colIdx], displayRole, off.name, beforeDxa);
    placedCounts[colIdx]++;
  });

  // Put supervisor visibly in Cell 0 or Cell 1 (whichever balances rows)
  const supBeforeDxa = placedCounts[supColIdx] === 0 ? '0' : interBlockBefore;
  appendMapSigBlock(cells[supColIdx], 'เจ้าหน้าที่ผู้ควบคุมการจับกุม', supervisorName, supBeforeDxa);

  return new XMLSerializer().serializeToString(xmlDoc);
}

const DRAWING_NS = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

function clearDrawingRotationForMedia(zip: PizZip, mediaTarget: string): void {
  const relsEntry = zip.file('word/_rels/document.xml.rels');
  const docEntry = zip.file('word/document.xml');
  if (!relsEntry || !docEntry) return;

  const parser = new DOMParser();
  const relsDoc = parser.parseFromString(relsEntry.asText(), 'text/xml');
  const relIds = new Set<string>();
  for (const rel of Array.from(relsDoc.getElementsByTagName('Relationship'))) {
    const target = rel.getAttribute('Target') || '';
    const id = rel.getAttribute('Id') || '';
    if (id && (target === mediaTarget || target.endsWith('/' + mediaTarget))) {
      relIds.add(id);
    }
  }
  if (relIds.size === 0) return;

  const xmlDoc = parser.parseFromString(docEntry.asText(), 'text/xml');
  let changed = false;

  for (const drawing of Array.from(xmlDoc.getElementsByTagNameNS(W_NS, 'drawing'))) {
    const blips = Array.from(drawing.getElementsByTagNameNS(DRAWING_NS, 'blip'));
    const matchesTarget = blips.some((b) => {
      const embed = b.getAttributeNS(REL_NS, 'embed') || b.getAttribute('r:embed') || '';
      return relIds.has(embed);
    });
    if (!matchesTarget) continue;

    for (const xfrm of Array.from(drawing.getElementsByTagNameNS(DRAWING_NS, 'xfrm'))) {
      const rotRaw = xfrm.getAttribute('rot');
      if (!rotRaw) continue;
      const quarterTurns = Math.round(Number(rotRaw) / 5400000);
      xfrm.removeAttribute('rot');
      xfrm.removeAttribute('flipH');
      xfrm.removeAttribute('flipV');
      changed = true;

      if (Math.abs(quarterTurns) % 2 === 1) {
        const swapExt = (el: Element) => {
          const cx = el.getAttribute('cx');
          const cy = el.getAttribute('cy');
          if (cx && cy) {
            el.setAttribute('cx', cy);
            el.setAttribute('cy', cx);
          }
        };
        for (const ext of Array.from(xfrm.getElementsByTagNameNS(DRAWING_NS, 'ext'))) {
          swapExt(ext);
        }
        for (const wpExt of Array.from(drawing.getElementsByTagNameNS('*', 'extent'))) {
          swapExt(wpExt);
        }
      }
    }
  }

  if (changed) {
    zip.file('word/document.xml', new XMLSerializer().serializeToString(xmlDoc));
  }
}

export async function renderArrestDocxBlob(
  templateBuffer: ArrayBuffer,
  fields: CaseFields,
  extraData: Record<string, string> = {},
  photos?: EvidencePhotos,
  officers: ArrestOfficer[] = []
): Promise<Blob> {
  const zip = new PizZip(templateBuffer);

  // Replace dynamic arresting officer signature blocks & align signature tabs in document.xml
  const docEntry = zip.file('word/document.xml');
  if (docEntry) {
    const updatedXml = injectOfficersIntoArrestXml(
      docEntry.asText(),
      officers,
      (fields.ชื่อผู้ต้องหา || '').trim(),
      (fields.ชื่อล่าม || '').trim(),
      (fields.ผู้ควบคุม || '').trim()
    );
    zip.file('word/document.xml', updatedXml);
  }

  // Swap embedded evidence photos if user uploaded replacements & clear template frame rotation
  const photoSlots: [keyof EvidencePhotos, string][] = [
    ['scalePhoto', 'media/image2.jpeg'],
    ['xrayPhoto', 'media/image3.jpeg'],
    ['scenePhoto', 'media/image4.jpeg'],
    ['custodyPhoto', 'media/image5.jpeg'],
    ['bagPhoto', 'media/image6.jpeg'],
  ];
  for (const [key, mediaRel] of photoSlots) {
    const dataUrl = photos?.[key];
    const zipMediaPath = `word/${mediaRel}`;
    if (dataUrl && zip.file(zipMediaPath)) {
      const bytes = await dataUrlToJpegUint8Array(dataUrl);
      zip.file(zipMediaPath, bytes);
      clearDrawingRotationForMedia(zip, mediaRel);
    }
  }

  const doc = new Docxtemplater(zip, {
    delimiters: { start: '{{', end: '}}' },
    paragraphLoop: true,
    linebreaks: true,
    nullGetter: () => '',
  });

  const cleanText = (v?: string) => (v ?? '').replace(/\s{2,}/g, ' ').trim();

  const renderPayload: Record<string, string> = {};
  for (const [k, v] of Object.entries(extraData)) {
    renderPayload[k.trim()] = cleanText(v);
  }
  for (const [k, v] of Object.entries(fields)) {
    renderPayload[k.trim()] = cleanText(v);
  }
  renderPayload['ชื่อล่าม'] = cleanText(fields.ชื่อล่าม) || '                        ';

  doc.render(renderPayload);

  return doc.getZip().generate({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}

export async function renderMapDocxBlob(
  mapTemplateBuffer: ArrayBuffer,
  fields: CaseFields,
  extraData: Record<string, string> = {},
  officers: ArrestOfficer[] = []
): Promise<Blob> {
  const zip = new PizZip(mapTemplateBuffer);
  const docEntry = zip.file('word/document.xml');
  if (docEntry) {
    const updatedXml = injectOfficersIntoMapXml(
      docEntry.asText(),
      officers,
      fields.ผู้ควบคุม,
      fields.ชื่อผู้ต้องหา,
      fields.ชื่อล่าม
    );
    zip.file('word/document.xml', updatedXml);
  }

  const doc = new Docxtemplater(zip, {
    delimiters: { start: '{{', end: '}}' },
    paragraphLoop: true,
    linebreaks: true,
    nullGetter: () => '',
  });

  const renderPayload: Record<string, string> = {
    ของกลางประเภท: extraData['ของกลางประเภท'] || 'ช่อดอกกัญชา',
  };
  for (const [k, v] of Object.entries(extraData)) {
    renderPayload[k.trim()] = v ?? '';
  }
  for (const [k, v] of Object.entries(fields)) {
    renderPayload[k.trim()] = v ?? '';
  }
  renderPayload['ชื่อล่าม'] = fields.ชื่อล่าม?.trim()
    ? fields.ชื่อล่าม.trim()
    : '                        ';

  doc.render(renderPayload);

  return doc.getZip().generate({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}

function setUniformBailRunStyle(rPr: Element | null, xmlDoc: Document): Element {
  const nextRPr = xmlDoc.createElementNS(W_NS, 'w:rPr');
  const rFonts = xmlDoc.createElementNS(W_NS, 'w:rFonts');
  rFonts.setAttributeNS(W_NS, 'w:ascii', 'TH SarabunPSK');
  rFonts.setAttributeNS(W_NS, 'w:eastAsia', 'TH SarabunPSK');
  rFonts.setAttributeNS(W_NS, 'w:hAnsi', 'TH SarabunPSK');
  rFonts.setAttributeNS(W_NS, 'w:cs', 'TH SarabunPSK');
  nextRPr.appendChild(rFonts);

  const color = xmlDoc.createElementNS(W_NS, 'w:color');
  color.setAttributeNS(W_NS, 'w:val', '000000');
  nextRPr.appendChild(color);

  const sz = xmlDoc.createElementNS(W_NS, 'w:sz');
  sz.setAttributeNS(W_NS, 'w:val', '28');
  nextRPr.appendChild(sz);

  const szCs = xmlDoc.createElementNS(W_NS, 'w:szCs');
  szCs.setAttributeNS(W_NS, 'w:val', '28');
  nextRPr.appendChild(szCs);
  nextRPr.appendChild(xmlDoc.createElementNS(W_NS, 'w:cs'));

  if (rPr && rPr.parentNode) {
    rPr.parentNode.replaceChild(nextRPr, rPr);
  }
  return nextRPr;
}

function normalizeBailSignatureLineRuns(sigPara: Element): void {
  const runs = Array.from(sigPara.childNodes).filter(
    (n): n is Element => n.nodeType === 1 && (n as Element).localName === 'r'
  );
  let seenTab = false;
  for (const r of runs) {
    const hasTab = r.getElementsByTagNameNS(W_NS, 'tab').length > 0;
    const text = (r.textContent || '').trim();
    if (hasTab) {
      // Collapse duplicate dotted tabs so a single tab spans uniformly to the right tab stop
      if (seenTab) {
        r.parentNode?.removeChild(r);
      } else {
        seenTab = true;
      }
      continue;
    }
    // Remove space-only filler runs (e.g. dotted spaces before tab)
    if (!text) {
      r.parentNode?.removeChild(r);
    }
  }
}

function normalizeBailCenteredLine(
  xmlDoc: Document,
  p: Element,
  leftDxa: number,
  rightDxa: number
): Element[] {
  const extractedAnchors: Element[] = [];

  // Pull out floating page-number anchors (e.g., หน้า 2/3, หน้า 3/3) so they cannot overlap text
  const topRuns = Array.from(p.childNodes).filter(
    (n): n is Element => n.nodeType === 1 && (n as Element).localName === 'r'
  );
  for (const r of topRuns) {
    const hasDrawing =
      r.getElementsByTagNameNS('*', 'AlternateContent').length > 0 ||
      r.getElementsByTagNameNS(W_NS, 'drawing').length > 0 ||
      r.getElementsByTagNameNS(W_NS, 'pict').length > 0;
    if (hasDrawing) {
      p.removeChild(r);
      extractedAnchors.push(r);
    }
  }

  // Normalize all <w:r> elements (including inside <w:sdtContent>) and strip leading/trailing padding spaces
  const allRuns = Array.from(p.getElementsByTagNameNS(W_NS, 'r'));
  for (const r of allRuns) {
    const existingRPr =
      Array.from(r.childNodes).find(
        (n): n is Element => n.nodeType === 1 && (n as Element).localName === 'rPr'
      ) || null;
    const nextRPr = setUniformBailRunStyle(existingRPr, xmlDoc);
    if (!existingRPr) {
      r.insertBefore(nextRPr, r.firstChild);
    }

    const ts = Array.from(r.getElementsByTagNameNS(W_NS, 't'));
    for (const t of ts) {
      if (t.textContent !== null) {
        t.textContent = t.textContent.replace(/^\s+|\s+$/g, (m) => (m.length > 0 ? '' : ''));
      }
    }
    const textAfter = (r.textContent || '').trim();
    if (!textAfter && r.getElementsByTagNameNS(W_NS, 'tab').length === 0) {
      r.parentNode?.removeChild(r);
    }
  }

  let pPr = Array.from(p.childNodes).find(
    (n): n is Element => n.nodeType === 1 && (n as Element).localName === 'pPr'
  );
  if (!pPr) {
    pPr = xmlDoc.createElementNS(W_NS, 'w:pPr');
    p.insertBefore(pPr, p.firstChild);
  }

  for (const tag of ['tabs', 'ind', 'jc', 'spacing']) {
    const oldEl = Array.from(pPr.childNodes).find(
      (n): n is Element => n.nodeType === 1 && (n as Element).localName === tag
    );
    if (oldEl) pPr.removeChild(oldEl);
  }

  const sp = xmlDoc.createElementNS(W_NS, 'w:spacing');
  sp.setAttributeNS(W_NS, 'w:before', '0');
  sp.setAttributeNS(W_NS, 'w:after', '0');
  sp.setAttributeNS(W_NS, 'w:line', '320');
  sp.setAttributeNS(W_NS, 'w:lineRule', 'auto');
  pPr.appendChild(sp);

  const ind = xmlDoc.createElementNS(W_NS, 'w:ind');
  ind.setAttributeNS(W_NS, 'w:left', String(Math.max(0, leftDxa)));
  ind.setAttributeNS(W_NS, 'w:right', String(Math.max(0, rightDxa)));
  ind.setAttributeNS(W_NS, 'w:firstLine', '0');
  pPr.appendChild(ind);

  const jc = xmlDoc.createElementNS(W_NS, 'w:jc');
  jc.setAttributeNS(W_NS, 'w:val', 'center');
  pPr.appendChild(jc);

  return extractedAnchors;
}

function injectBailSignatureAlignmentXml(xmlString: string): string {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlString, 'text/xml');
  const body = xmlDoc.getElementsByTagNameNS(W_NS, 'body')[0];
  if (!body) return xmlString;

  // Read page printable width from sectPr (default A4: 11906 - 1701 - 1134 = 9071 dxa)
  const sectPr = body.getElementsByTagNameNS(W_NS, 'sectPr')[0];
  const pgSz = sectPr?.getElementsByTagNameNS(W_NS, 'pgSz')[0];
  const pgMar = sectPr?.getElementsByTagNameNS(W_NS, 'pgMar')[0];
  const pageW = Number(pgSz?.getAttributeNS(W_NS, 'w') || pgSz?.getAttribute('w:w') || '11906');
  const marL = Number(pgMar?.getAttributeNS(W_NS, 'left') || pgMar?.getAttribute('w:left') || '1701');
  const marR = Number(pgMar?.getAttributeNS(W_NS, 'right') || pgMar?.getAttribute('w:right') || '1134');
  const contentW = Math.max(4000, pageW - marL - marR);
  const labelWidth14Dxa = 440; // width of "ลงชื่อ" at 14pt TH SarabunPSK / Sarabun

  const paragraphs = Array.from(body.childNodes).filter(
    (n): n is Element => n.nodeType === 1 && (n as Element).localName === 'p'
  );

  for (let i = 0; i < paragraphs.length - 1; i++) {
    const p = paragraphs[i];
    const text = (p.textContent || '').trim();
    if (!text.startsWith('ลงชื่อ')) continue;

    const pPr = Array.from(p.childNodes).find(
      (n): n is Element => n.nodeType === 1 && (n as Element).localName === 'pPr'
    );
    const tabEl = pPr?.getElementsByTagNameNS(W_NS, 'tab')[0];
    const indEl = pPr?.getElementsByTagNameNS(W_NS, 'ind')[0];
    const firstLineDxa = Number(
      indEl?.getAttributeNS(W_NS, 'firstLine') || indEl?.getAttribute('w:firstLine') || '4536'
    );
    const tabPosDxa = Number(
      tabEl?.getAttributeNS(W_NS, 'pos') || tabEl?.getAttribute('w:pos') || '6946'
    );

    normalizeBailSignatureLineRuns(p);

    const dotCenterDxa = Math.round((firstLineDxa + labelWidth14Dxa + tabPosDxa) / 2);
    const boxRightDxa = 300;
    const boxLeftDxa = Math.max(0, 2 * dotCenterDxa - (contentW - boxRightDxa));

    const namePara = paragraphs[i + 1];
    const detachedAnchors: Element[] = [];
    detachedAnchors.push(...normalizeBailCenteredLine(xmlDoc, namePara, boxLeftDxa, boxRightDxa));

    let anchorAfter: Element = namePara;
    const nextPara = paragraphs[i + 2];
    if (nextPara && (nextPara.textContent || '').includes('{{ตำแหน่งผู้ให้ประกัน}}')) {
      detachedAnchors.push(...normalizeBailCenteredLine(xmlDoc, nextPara, boxLeftDxa, boxRightDxa));
      anchorAfter = nextPara;
    }

    if (detachedAnchors.length > 0) {
      const holder = xmlDoc.createElementNS(W_NS, 'w:p');
      const hPPr = xmlDoc.createElementNS(W_NS, 'w:pPr');
      const hSp = xmlDoc.createElementNS(W_NS, 'w:spacing');
      hSp.setAttributeNS(W_NS, 'w:before', '40');
      hSp.setAttributeNS(W_NS, 'w:after', '0');
      hSp.setAttributeNS(W_NS, 'w:line', '200');
      hSp.setAttributeNS(W_NS, 'w:lineRule', 'exact');
      hPPr.appendChild(hSp);
      holder.appendChild(hPPr);
      for (const anchorRun of detachedAnchors) {
        holder.appendChild(anchorRun);
      }
      body.insertBefore(holder, anchorAfter.nextSibling);
    }
  }

  const serializer = new XMLSerializer();
  return serializer.serializeToString(xmlDoc);
}

export async function renderBailDocxBlob(
  bailTemplateBuffer: ArrayBuffer,
  fields: CaseFields,
  bailInput?: BailInfo
): Promise<Blob> {
  const bail = bailInput ?? EMPTY_BAIL_INFO;
  const zip = new PizZip(bailTemplateBuffer);
  const bailDocEntry = zip.file('word/document.xml');
  if (bailDocEntry) {
    zip.file('word/document.xml', injectBailSignatureAlignmentXml(bailDocEntry.asText()));
  }
  const doc = new Docxtemplater(zip, {
    delimiters: { start: '{{', end: '}}' },
    paragraphLoop: true,
    linebreaks: true,
    nullGetter: () => '',
  });

  const dateParts = parseThaiDateParts(fields.วันที่);
  const gName = bail.sameAsSuspect ? fields.ชื่อผู้ต้องหา : bail.ชื่อผู้ประกัน;
  const gAge = bail.sameAsSuspect ? fields.อายุ : bail.อายุผู้ประกัน;
  const gNat = bail.sameAsSuspect ? fields.สัญชาติ : bail.สัญชาติผู้ประกัน;
  const gPassCountry = bail.sameAsSuspect
    ? fields.ประเทศหนังสือเดินทาง
    : bail.ประเทศหนังสือเดินทางผู้ประกัน;
  const gPassNo = bail.sameAsSuspect ? fields.เลขหนังสือเดินทาง : bail.เลขหนังสือเดินทางผู้ประกัน;

  const cashFormatted = bail.จำนวนเงินประกัน.trim()
    ? formatBahtAmount(bail.จำนวนเงินประกัน)
    : '               ';
  const cashWords = bail.จำนวนเงินประกัน.trim()
    ? numberToThaiBahtText(bail.จำนวนเงินประกัน)
    : '                    ';

  const fineFormatted = bail.จำนวนเงินค่าปรับ.trim()
    ? formatBahtAmount(bail.จำนวนเงินค่าปรับ)
    : '               ';
  const fineWords = bail.จำนวนเงินค่าปรับ.trim()
    ? numberToThaiBahtText(bail.จำนวนเงินค่าปรับ)
    : '                    ';

  const renderPayload: Record<string, string> = {
    วันประกัน: dateParts.day || '    ',
    เดือนประกัน: dateParts.month || '        ',
    ปีประกัน: dateParts.year || '    ',
    ชื่อผู้ประกัน: gName || '',
    อายุผู้ประกัน: gAge || '',
    สัญชาติผู้ประกัน: gNat || '',
    อาชีพผู้ประกัน: bail.อาชีพผู้ประกัน || '',
    ที่อยู่ผู้ประกัน: bail.ที่อยู่ผู้ประกัน || '',
    โทรศัพท์ผู้ประกัน: bail.โทรศัพท์ผู้ประกัน || '',
    ประเทศหนังสือเดินทางผู้ประกัน: gPassCountry || '',
    เลขหนังสือเดินทางผู้ประกัน: gPassNo || '',
    ชื่อผู้ต้องหา: fields.ชื่อผู้ต้องหา || '',
    ข้อหา: bail.ข้อหา || EMPTY_BAIL_INFO.ข้อหา,
    จำนวนเงินค่าปรับ: fineFormatted,
    จำนวนเงินค่าปรับตัวอักษร: fineWords,
    จำนวนเงินประกัน: cashFormatted,
    จำนวนเงินประกันตัวอักษร: cashWords,
    ชื่อล่าม: (bail.ชื่อล่าม || fields.ชื่อล่าม || '').trim()
      ? (bail.ชื่อล่าม || fields.ชื่อล่าม).trim()
      : '                        ',
    พยาน1: bail.พยาน1.trim() ? bail.พยาน1.trim() : '                        ',
    พยาน2: bail.พยาน2.trim() ? bail.พยาน2.trim() : '                        ',
    วันนัดส่งตัว: bail.วันนัดส่งตัว || '',
    เวลานัดส่งตัว: bail.เวลานัดส่งตัว || '',
    สถานที่ส่งตัว: bail.สถานที่ส่งตัว || 'สำนักงานศุลกากรท่าอากาศยานดอนเมือง',
    ผู้ควบคุม: fields.ผู้ควบคุม || '',
    ตำแหน่งผู้ให้ประกัน: bail.ตำแหน่งผู้ให้ประกัน || 'นักวิชาการศุลกากรชำนาญการ',
  };

  doc.render(renderPayload);

  return doc.getZip().generate({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}

export async function downloadSingleBailDocx(
  bailTemplateBuffer: ArrayBuffer,
  fields: CaseFields,
  bail?: BailInfo,
  customName?: string
): Promise<string> {
  const blob = await renderBailDocxBlob(bailTemplateBuffer, fields, bail);
  const suspect = sanitizeFilename(fields.ชื่อผู้ต้องหา || 'ไม่ระบุชื่อ');
  const filename = customName || `คำร้องและสัญญาประกัน_${suspect}.docx`;
  saveAs(blob, filename);
  return filename;
}

export function sanitizeFilename(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '_').replace(/\s+/g, ' ').trim();
}

export async function downloadSingleArrestDocx(
  templateBuffer: ArrayBuffer,
  fields: CaseFields,
  extraData: Record<string, string> = {},
  photos?: EvidencePhotos,
  officers: ArrestOfficer[] = [],
  customName?: string
): Promise<string> {
  const blob = await renderArrestDocxBlob(templateBuffer, fields, extraData, photos, officers);
  const suspect = sanitizeFilename(fields.ชื่อผู้ต้องหา || 'ไม่ระบุชื่อ');
  const filename = customName || `บันทึกตรวจค้นจับกุม_${suspect}.docx`;
  saveAs(blob, filename);
  return filename;
}

export async function downloadSingleMapDocx(
  mapTemplateBuffer: ArrayBuffer,
  fields: CaseFields,
  extraData: Record<string, string> = {},
  officers: ArrestOfficer[] = [],
  customName?: string
): Promise<string> {
  const blob = await renderMapDocxBlob(mapTemplateBuffer, fields, extraData, officers);
  const suspect = sanitizeFilename(fields.ชื่อผู้ต้องหา || 'ไม่ระบุชื่อ');
  const filename = customName || `แผนผังจุดเกิดเหตุ_${suspect}.docx`;
  saveAs(blob, filename);
  return filename;
}

export async function downloadBatchArrestZip(
  templateBuffer: ArrayBuffer,
  items: { fields: CaseFields; extraData?: Record<string, string>; officers?: ArrestOfficer[] }[]
): Promise<void> {
  const bundle = new PizZip();
  const usedNames = new Set<string>();

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const blob = await renderArrestDocxBlob(
      templateBuffer,
      item.fields,
      item.extraData ?? {},
      undefined,
      item.officers ?? []
    );
    const arrBuf = await blob.arrayBuffer();
    const suspect = sanitizeFilename(item.fields.ชื่อผู้ต้องหา || `รายการ_${i + 1}`);
    const caseNo = sanitizeFilename(item.extraData?.['เลขแฟ้มคดี'] || '');
    const baseName = caseNo ? `${caseNo}_${suspect}` : `บันทึกตรวจค้นจับกุม_${suspect}`;
    let fileName = `${baseName}.docx`;
    let n = 1;
    while (usedNames.has(fileName)) {
      n++;
      fileName = `${baseName}_${n}.docx`;
    }
    usedNames.add(fileName);
    bundle.file(fileName, arrBuf);
  }

  const zipBlob = bundle.generate({ type: 'blob' });
  const stamp = new Date().toISOString().slice(0, 10);
  saveAs(zipBlob, `บันทึกตรวจค้นจับกุม_ชุดเอกสาร_${stamp}.zip`);
}
