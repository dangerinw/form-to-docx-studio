import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import {
  createDefaultOfficers,
  EMPTY_CASE_FIELDS,
  FIELD_KEYS,
  type ArrestOfficer,
  type CaseFields,
  type CaseRecord,
} from '../types/case';

export interface ImportedExcelRow {
  rowIndex: number;
  fields: CaseFields;
  extra: Record<string, string>;
  officers: ArrestOfficer[];
  raw: Record<string, string>;
}

function parseOfficersFromRow(raw: Record<string, string>): ArrestOfficer[] {
  const result: ArrestOfficer[] = [];

  // 1. Check numbered columns: ผู้จับกุม1, ผู้จับกุม2, ... (up to 20)
  for (let i = 1; i <= 20; i++) {
    const val = (raw[`ผู้จับกุม${i}`] || raw[`ผู้จับกุม ${i}`] || '').trim();
    const roleVal = (raw[`บทบาทผู้จับกุม${i}`] || '').trim();
    if (val) {
      result.push({
        id: `imp_${i}_${Date.now()}`,
        name: val,
        role: roleVal || (i === 2 ? 'ผู้จับกุม/ผู้บันทึก' : 'ผู้จับกุม'),
      });
    }
  }

  // 2. Fallback: check ทีมจับกุม column (comma or newline separated)
  if (result.length === 0 && raw['ทีมจับกุม']) {
    const parts = raw['ทีมจับกุม']
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    parts.forEach((name, idx) => {
      result.push({
        id: `imp_team_${idx}_${Date.now()}`,
        name,
        role: idx === 1 ? 'ผู้จับกุม/ผู้บันทึก' : 'ผู้จับกุม',
      });
    });
  }

  return result.length > 0 ? result : createDefaultOfficers();
}

export async function parseExcelFile(file: File): Promise<{
  headers: string[];
  rows: ImportedExcelRow[];
}> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('ไม่พบชีตข้อมูลในไฟล์ Excel');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(sheet, {
    header: 1,
    raw: false,
    defval: '',
  });

  if (matrix.length < 2) {
    throw new Error('ไฟล์ Excel ต้องมีแถวหัวตาราง (แถวที่ 1) และข้อมูลอย่างน้อย 1 แถว');
  }

  const headers = matrix[0].map((h) => String(h ?? '').trim());
  const rows: ImportedExcelRow[] = [];

  for (let r = 1; r < matrix.length; r++) {
    const rowCells = matrix[r];
    const hasAnyValue = rowCells.some((cell) => String(cell ?? '').trim() !== '');
    if (!hasAnyValue) continue;

    const fields: CaseFields = { ...EMPTY_CASE_FIELDS };
    const extra: Record<string, string> = {};
    const raw: Record<string, string> = {};

    headers.forEach((header, colIdx) => {
      if (!header) return;
      const val = String(rowCells[colIdx] ?? '').trim();
      raw[header] = val;
      if ((FIELD_KEYS as string[]).includes(header)) {
        fields[header] = val;
      } else {
        extra[header] = val;
      }
    });

    rows.push({
      rowIndex: r + 1,
      fields,
      extra,
      officers: parseOfficersFromRow(raw),
      raw,
    });
  }

  return { headers, rows };
}

export function downloadSampleExcelTemplate(): void {
  const headers = [
    'เลขแฟ้มคดี',
    'ของกลางประเภท',
    ...FIELD_KEYS,
    'ผู้จับกุม1',
    'ผู้จับกุม2',
    'ผู้จับกุม3',
    'ผู้จับกุม4',
  ];
  const sampleRow = [
    'กค.0507/2569-042',
    'ช่อดอกกัญชา',
    '2 ธันวาคม 2569',
    '09.15',
    '11.40',
    'นายธนากร ศิริวัฒน์',
    'MR. ARJUN MEHTA',
    '29',
    'อินเดีย',
    'สาธารณรัฐอินเดีย',
    'Z4829105',
    'Thai Lion Air',
    'SL218',
    '2 ธันวาคม 2569',
    'ท่าอากาศยานดอนเมือง',
    'มุมไบ (ฉัตรปติ ศิวาจี มหาราช)',
    'อินเดีย',
    'จุดตรวจที่ 3 (HBS-OUT 03)',
    'กระเป๋าเดินทางชนิดผ้าใบสีเทาเข้ม',
    '0312987451',
    '1',
    '6',
    '4.20',
    'ฮินดี / อังกฤษ',
    'นางนีน่า สัจจเทพ',
    'นางสาวจิราภา พันธ์จัน',
    'นายฉัตรมงคล กิติศรีวรพันธุ์',
    'นายวีรชัย มั่งมี',
    'นางสาวปิยะดา ใจงาม',
  ];

  const ws = XLSX.utils.aoa_to_sheet([headers, sampleRow]);
  ws['!cols'] = headers.map((h) => ({ wch: Math.max(String(h).length + 6, 18) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data');

  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  saveAs(
    new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    'แบบฟอร์มกรอกข้อมูล_บันทึกจับกุม.xlsx'
  );
}

export function exportCasesToExcel(cases: CaseRecord[]): void {
  const headers = [
    'เลขแฟ้มคดี',
    'ทิศทาง',
    'ของกลางประเภท',
    'ราคาประเมิน',
    'พิกัดสินค้า',
    'บ/ช คลังฯ ที่',
    'สถานะสาย',
    'สถานะชี้สิทธิ์',
    ...FIELD_KEYS,
    'ทีมจับกุม',
    'ความคืบหน้า To-Do',
    'วันที่บันทึกล่าสุด',
  ];

  const rows = cases.map((c) => {
    const totalSubtasks = Object.values(c.todos).reduce((acc, s) => acc + s.subtasks.length, 0);
    const doneSubtasks = Object.values(c.todos).reduce(
      (acc, s) => acc + s.subtasks.filter(Boolean).length,
      0
    );
    const teamText = (c.officers ?? [])
      .filter((o) => o.name.trim())
      .map((o) => `${o.name} (${o.role})`)
      .join(', ');

    return [
      c.extra.เลขแฟ้มคดี,
      c.extra.ทิศทาง,
      c.extra.ของกลางประเภท,
      c.extra.ราคาประเมิน,
      c.extra.พิกัดสินค้า,
      c.extra.บัญชีคลังที่,
      c.extra.สถานะสาย,
      c.extra.สถานะชี้สิทธิ์,
      ...FIELD_KEYS.map((k) => c.fields[k] ?? ''),
      teamText,
      `${doneSubtasks}/${totalSubtasks}`,
      new Date(c.updatedAt).toLocaleString('th-TH'),
    ];
  });

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Cases');
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const stamp = new Date().toISOString().slice(0, 10);
  saveAs(
    new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `ทะเบียนคุมคดี_${stamp}.xlsx`
  );
}
