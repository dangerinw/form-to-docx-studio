export interface CaseFields {
  วันที่: string;
  เวลาเริ่ม: string;
  เวลาเสร็จ: string;
  ผู้ควบคุม: string;
  ชื่อผู้ต้องหา: string;
  อายุ: string;
  สัญชาติ: string;
  ประเทศหนังสือเดินทาง: string;
  เลขหนังสือเดินทาง: string;
  สายการบิน: string;
  เที่ยวบิน: string;
  วันที่เที่ยวบิน: string;
  สนามบินต้นทาง: string;
  สนามบินปลายทาง: string;
  ประเทศปลายทาง: string;
  จุดตรวจ: string;
  กระเป๋า: string;
  หมายเลขTAG: string;
  จำนวนกระเป๋า: string;
  จำนวนหีบห่อ: string;
  น้ำหนักรวม: string;
  ภาษาล่าม: string;
  ชื่อล่าม: string;
  [key: string]: string;
}

export interface ArrestOfficer {
  id: string;
  name: string;
  role: string;
}

export interface BailInfo {
  sameAsSuspect: boolean;
  ชื่อผู้ประกัน: string;
  อายุผู้ประกัน: string;
  สัญชาติผู้ประกัน: string;
  ประเทศหนังสือเดินทางผู้ประกัน: string;
  เลขหนังสือเดินทางผู้ประกัน: string;
  อาชีพผู้ประกัน: string;
  ที่อยู่ผู้ประกัน: string;
  โทรศัพท์ผู้ประกัน: string;
  ข้อหา: string;
  จำนวนเงินค่าปรับ: string;
  จำนวนเงินประกัน: string;
  ชื่อล่าม: string;
  พยาน1: string;
  พยาน2: string;
  วันนัดส่งตัว: string;
  เวลานัดส่งตัว: string;
  สถานที่ส่งตัว: string;
  ตำแหน่งผู้ให้ประกัน: string;
}

export interface CaseExtraInfo {
  เลขแฟ้มคดี: string;
  ทิศทาง: 'ขาเข้า (ช่องเขียว)' | 'ขาออก';
  ของกลางประเภท: string;
  ราคาประเมิน: string;
  พิกัดสินค้า: string;
  บัญชีคลังที่: string;
  สถานะสาย: 'มีสาย' | 'ไม่มีสาย';
  สถานะชี้สิทธิ์: 'ต้องชี้สิทธิ์' | 'ไม่ต้องชี้สิทธิ์';
}

export interface EvidencePhotos {
  scalePhoto?: string;   // word/media/image2.jpeg (หน้า 5 ชั่งน้ำหนัก)
  xrayPhoto?: string;    // word/media/image3.jpeg (หน้า 6 บนซ้าย X-Ray)
  scenePhoto?: string;   // word/media/image4.jpeg (หน้า 6 บนขวา ผู้ต้องหา+กระเป๋าหน้าจุดเกิดเหตุ)
  custodyPhoto?: string; // word/media/image5.jpeg (หน้า 6 ล่างซ้าย ผู้ต้องหา+ของกลางหลังควบคุมตัว)
  bagPhoto?: string;     // word/media/image6.jpeg (หน้า 6 ล่างขวา เปิดกระเป๋า)
}

export interface TodoStepState {
  subtasks: boolean[];
  customLabels?: string[];
  note: string;
  extraValues?: Record<string, string>;
}

export interface CustomTodoStep {
  id: string;
  stepNo: string;
  process: string;
  items: { label: string; done: boolean }[];
  note: string;
}

export interface CaseRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  exportedAt?: string;
  fields: CaseFields;
  extra: CaseExtraInfo;
  officers?: ArrestOfficer[];
  bail?: BailInfo;
  todos: Record<string, TodoStepState>;
  customTodoSteps?: CustomTodoStep[];
}

export const createDefaultOfficers = (): ArrestOfficer[] => [
  { id: 'off_1', name: '', role: 'ผู้จับกุม' },
  { id: 'off_2', name: '', role: 'ผู้จับกุม/ผู้บันทึก' },
];

export const OFFENSE_PRESETS = [
  'พยายามส่งออกไปนอกราชอาณาจักรซึ่งของที่ยังมิได้ผ่านพิธีการศุลกากร ตามมาตรา 242 ประกอบมาตรา 252 แห่งพระราชบัญญัติศุลกากร พ.ศ. 2560',
  'นำเข้ามาในราชอาณาจักรซึ่งของที่ยังมิได้ผ่านพิธีการศุลกากร ตามมาตรา 242 แห่งพระราชบัญญัติศุลกากร พ.ศ. 2560',
  'ช่วยซ่อนเร้น ช่วยจำหน่าย ช่วยพาเอาไปเสีย ซื้อ รับจำนำ หรือรับไว้โดยประการใดซึ่งของอันตนพึงรู้ว่าเป็นของอันเนื่องด้วยความผิดตามมาตรา 242 ตามมาตรา 246 แห่งพระราชบัญญัติศุลกากร พ.ศ. 2560',
];

export const EMPTY_BAIL_INFO: BailInfo = {
  sameAsSuspect: true,
  ชื่อผู้ประกัน: '',
  อายุผู้ประกัน: '',
  สัญชาติผู้ประกัน: '',
  ประเทศหนังสือเดินทางผู้ประกัน: '',
  เลขหนังสือเดินทางผู้ประกัน: '',
  อาชีพผู้ประกัน: '',
  ที่อยู่ผู้ประกัน: '',
  โทรศัพท์ผู้ประกัน: '',
  ข้อหา: OFFENSE_PRESETS[0],
  จำนวนเงินค่าปรับ: '',
  จำนวนเงินประกัน: '',
  ชื่อล่าม: '',
  พยาน1: '',
  พยาน2: '',
  วันนัดส่งตัว: '',
  เวลานัดส่งตัว: '10.30 น.',
  สถานที่ส่งตัว: 'สำนักงานศุลกากรท่าอากาศยานดอนเมือง',
  ตำแหน่งผู้ให้ประกัน: 'นักวิชาการศุลกากรชำนาญการ',
};

export const EMPTY_CASE_FIELDS: CaseFields = {
  วันที่: '',
  เวลาเริ่ม: '',
  เวลาเสร็จ: '',
  ผู้ควบคุม: '',
  ชื่อผู้ต้องหา: '',
  อายุ: '',
  สัญชาติ: '',
  ประเทศหนังสือเดินทาง: '',
  เลขหนังสือเดินทาง: '',
  สายการบิน: '',
  เที่ยวบิน: '',
  วันที่เที่ยวบิน: '',
  สนามบินต้นทาง: 'ท่าอากาศยานดอนเมือง',
  สนามบินปลายทาง: '',
  ประเทศปลายทาง: '',
  จุดตรวจ: '',
  กระเป๋า: '',
  หมายเลขTAG: '',
  จำนวนกระเป๋า: '1',
  จำนวนหีบห่อ: '',
  น้ำหนักรวม: '',
  ภาษาล่าม: 'อังกฤษ',
  ชื่อล่าม: '',
};

export const EMPTY_CASE_EXTRA: CaseExtraInfo = {
  เลขแฟ้มคดี: '',
  ทิศทาง: 'ขาออก',
  ของกลางประเภท: 'ช่อดอกกัญชา',
  ราคาประเมิน: '',
  พิกัดสินค้า: '',
  บัญชีคลังที่: '',
  สถานะสาย: 'ไม่มีสาย',
  สถานะชี้สิทธิ์: 'ไม่ต้องชี้สิทธิ์',
};

export const FIELD_KEYS: (keyof CaseFields & string)[] = [
  'วันที่',
  'เวลาเริ่ม',
  'เวลาเสร็จ',
  'ผู้ควบคุม',
  'ชื่อผู้ต้องหา',
  'อายุ',
  'สัญชาติ',
  'ประเทศหนังสือเดินทาง',
  'เลขหนังสือเดินทาง',
  'สายการบิน',
  'เที่ยวบิน',
  'วันที่เที่ยวบิน',
  'สนามบินต้นทาง',
  'สนามบินปลายทาง',
  'ประเทศปลายทาง',
  'จุดตรวจ',
  'กระเป๋า',
  'หมายเลขTAG',
  'จำนวนกระเป๋า',
  'จำนวนหีบห่อ',
  'น้ำหนักรวม',
  'ภาษาล่าม',
  'ชื่อล่าม',
];
