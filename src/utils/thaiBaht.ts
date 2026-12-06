const THAI_DIGITS = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
const THAI_PLACES = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน'];

function convertIntSection(numStr: string): string {
  const digits = numStr.replace(/^0+/, '');
  if (!digits) return '';
  if (digits.length > 6) {
    const high = digits.slice(0, digits.length - 6);
    const low = digits.slice(digits.length - 6);
    return convertIntSection(high) + 'ล้าน' + convertIntSection(low);
  }

  let out = '';
  const len = digits.length;
  for (let i = 0; i < len; i++) {
    const d = Number(digits[i]);
    const pos = len - i - 1;
    if (d === 0) continue;

    if (pos === 0 && d === 1 && len > 1 && digits[len - 2] !== '0') {
      out += 'เอ็ด';
    } else if (pos === 1 && d === 2) {
      out += 'ยี่สิบ';
    } else if (pos === 1 && d === 1) {
      out += 'สิบ';
    } else {
      out += THAI_DIGITS[d] + THAI_PLACES[pos];
    }
  }
  return out;
}

export function numberToThaiBahtText(raw: string): string {
  const cleaned = raw.replace(/[,\s.-]+$/g, '').replace(/[,\s]/g, '');
  if (!cleaned || !/^\d+(\.\d{1,2})?$/.test(cleaned)) return '';

  const [intPart, decPart] = cleaned.split('.');
  const bahtVal = Number(intPart);
  const satangVal = decPart ? Number(decPart.padEnd(2, '0').slice(0, 2)) : 0;

  if (bahtVal === 0 && satangVal === 0) return 'ศูนย์บาทถ้วน';

  let res = '';
  if (bahtVal > 0) {
    res += convertIntSection(intPart) + 'บาท';
  }
  if (satangVal === 0) {
    res += 'ถ้วน';
  } else {
    res += convertIntSection(String(satangVal)) + 'สตางค์';
  }
  return res;
}

export function formatBahtAmount(raw: string): string {
  const cleaned = raw.replace(/[,\s]/g, '').replace(/\.-$/g, '');
  if (!cleaned) return '';
  const num = Number(cleaned);
  if (Number.isNaN(num)) return raw;
  if (Number.isInteger(num)) {
    return `${num.toLocaleString('en-US')}.-`;
  }
  return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function parseThaiDateParts(dateStr: string): {
  day: string;
  month: string;
  year: string;
} {
  const parts = dateStr.trim().split(/\s+/);
  if (parts.length >= 3) {
    return {
      day: parts[0],
      month: parts[1],
      year: parts[2],
    };
  }
  return { day: '', month: '', year: '' };
}
