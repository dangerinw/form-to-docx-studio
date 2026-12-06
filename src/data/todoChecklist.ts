import type { TodoStepState } from '../types/case';

export interface TodoStepDefinition {
  stepNo: string;
  process: string;
  subtasks: string[];
  remark?: string;
  requiresEOffice?: boolean;
  links?: { label: string; url: string }[];
}

export const TODO_STEPS: TodoStepDefinition[] = [
  {
    stepNo: '1*',
    process: 'ตรวจพบการกระทำความผิด',
    subtasks: ['แจ้งข้อกล่าวหา เชิญผตห. มาที่ห้องปราบปราม'],
  },
  {
    stepNo: '2*',
    process: 'พ.ร.บ. (อุ้มหายฯ)',
    subtasks: [
      'เปิดกล้องบันทึกภาพ (แจ้ง ผตห.ทราบ)',
      'แจ้งอัยการ ptd.ago.go.th',
      'แจ้ง ระบบการควบคุมตัว https://arrest.dopa.go.th/',
    ],
    links: [
      { label: 'ptd.ago.go.th', url: 'https://ptd.ago.go.th' },
      { label: 'arrest.dopa.go.th', url: 'https://arrest.dopa.go.th/' },
    ],
  },
  {
    stepNo: '3*',
    process: 'บันทึกตรวจค้นจับกุม',
    subtasks: [
      'พิมพ์บันทึกตรวจค้นจับกุม',
      'แนบสำเนา Passport/บัตรประชาชน',
      'หน้าลงตรา ตม.ขาเข้า/ออก วันที่จับกุม',
      'ตั๋วเครื่องบิน/Boardingpass',
      'ภาพ X-Ray สินค้าที่พบความผิด',
      'บัญชีรายละเอียดของกลาง',
      'แผนที่อาคาร (ที่ตรวจพบความผิด)',
    ],
    remark: '1 ชุดสำหรับแบบแจ้งฯ / 1 ชุดสำหรับบันทึกจับกุม',
  },
  {
    stepNo: '4*',
    process: 'ถ่ายรูปของกลางทั้งหมดพร้อมชั่งน้ำหนักแต่ละรายการ',
    subtasks: ['ทำบัญชีรายละเอียดของกลาง (รูป จำนวน น้ำหนัก)'],
  },
  {
    stepNo: '5*',
    process: 'ประกันตัว (ถ้ามี)',
    subtasks: ['คำขอปล่อยตัวชั่วคราว (สัญญาประกัน) กรณีไม่ระงับคดีในวันเดียวกัน'],
  },
  {
    stepNo: '6',
    process: 'ถามหน่วยงานอื่น (ถ้ามี)',
    subtasks: ['ทำปะหน้า+หนังสือครุฑสอบถามหน่วยงานฯ'],
  },
  {
    stepNo: '7',
    process: 'แจ้งนิติกรระงับคดี',
    subtasks: ['แจ้งนิติกรแล้ว (ระบุผลในช่องหมายเหตุ)'],
  },
  {
    stepNo: '8',
    process: 'แจ้งล่ามในวันที่นิติกรมาระงับคดี',
    subtasks: ['แจ้งล่ามแล้ว (ระบุหน่วยงาน/เบอร์โทรในหมายเหตุ)'],
  },
  {
    stepNo: '9',
    process: 'ทำบันทึกฯ ส่ง ฝคต.',
    subtasks: ['แนบ บันทึกฯ ตรวจค้นจับกุม + เอกสารแนบต่างๆ ตามข้อ 3'],
    remark: 'ต้องสร้าง e',
    requiresEOffice: true,
  },
  {
    stepNo: '10',
    process: 'ทำบันทึกฯ ส่ง ฝขก.',
    subtasks: [
      'แนบ บัญชีรายการของกลาง + บัญชีรายละเอียดของกลาง (ขาวดำ) + ทำบันทึกฯ รับ - ส่งของกลาง',
    ],
    remark: 'ต้องสร้าง e',
    requiresEOffice: true,
  },
  {
    stepNo: '11',
    process: 'ทำรูปประชาสัมพันธ์การจับกุมส่ง หน. ฝปป. และ ผอ. สศศ.',
    subtasks: ['ส่งเป็น JPEG ให้ในทีมช่วยกันตรวจสอบถ้าผ่านแล้วส่งให้ หน.'],
  },
  {
    stepNo: '12',
    process: 'บันทึกระบบปราบปรามฯ 149',
    subtasks: ['บันทึกแล้ว'],
  },
  {
    stepNo: '13',
    process: 'บันทึกระบบปราบปรามฯ ทั่วไป',
    subtasks: ['บันทึกแล้ว'],
  },
  {
    stepNo: '14',
    process: 'รายงานการจับกุมเบื้องต้น',
    subtasks: [
      'ทำรายงานจับกุมเบื้องต้น ให้ ผอ.สดม.ทราบ พร้อมแนบบันทึกจับกุมฯ ปริ้นจาก e-office ที่ส่งคดี',
    ],
    remark: 'ต้องสร้าง e',
    requiresEOffice: true,
  },
  {
    stepNo: '15',
    process: 'รายงาน ตามแบบ 306 ให้รองฯ ทราบ',
    subtasks: ['ใบปะหน้าเสนอรอง + แบบที่ 306 (แนบรูปสี)'],
    remark: 'ต้องสร้าง e',
    requiresEOffice: true,
  },
  {
    stepNo: '16',
    process: 'เบิกเงินรางวัล เมื่อมีการอนุมัติระงับคดีจาก กกม.',
    subtasks: ['ทำเอกสารเบิกเงินรางวัล'],
  },
];

export function createInitialTodoState(): Record<string, TodoStepState> {
  const state: Record<string, TodoStepState> = {};
  for (const step of TODO_STEPS) {
    state[step.stepNo] = {
      subtasks: step.subtasks.map(() => false),
      note: '',
    };
  }
  return state;
}
