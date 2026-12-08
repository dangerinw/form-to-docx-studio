import React, { useEffect, useState } from 'react';
import { CheckSquare, FileText, ShieldCheck } from 'lucide-react';
import { CaseFormView } from './components/CaseFormView';
import { TodoTrackerView } from './components/TodoTrackerView';
import { DocumentPreviewModal } from './components/DocumentPreviewModal';
import type { PreviewDocKind } from './components/DocxPreviewPane';
import { createInitialTodoState, TODO_STEPS } from './data/todoChecklist';
import {
  createDefaultOfficers,
  EMPTY_BAIL_INFO,
  EMPTY_CASE_EXTRA,
  EMPTY_CASE_FIELDS,
  type ArrestOfficer,
  type BailInfo,
  type CaseExtraInfo,
  type CaseFields,
  type CaseRecord,
  type EvidencePhotos,
} from './types/case';
import {
  downloadSingleArrestDocx,
  downloadSingleBailDocx,
  downloadSingleMapDocx,
  extractTemplatePlaceholders,
  fetchBailTemplateBuffer,
  fetchDefaultTemplateBuffer,
  fetchMapTemplateBuffer,
} from './utils/docxGenerator';

type ActiveTab = 'form' | 'tracker';

const STORAGE_KEY = 'customs_case_records_v1';

const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

function formatThaiDateNow(): { dateStr: string; timeStr: string } {
  const now = new Date();
  const day = now.getDate();
  const month = THAI_MONTHS[now.getMonth()];
  const yearBE = now.getFullYear() + 543;
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return {
    dateStr: `${day} ${month} ${yearBE}`,
    timeStr: `${hh}.${mm}`,
  };
}

function loadCasesFromStorage(): CaseRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('form');
  const [fields, setFields] = useState<CaseFields>({ ...EMPTY_CASE_FIELDS });
  const [extra, setExtra] = useState<CaseExtraInfo>({ ...EMPTY_CASE_EXTRA });
  const [photos, setPhotos] = useState<EvidencePhotos>({});
  const [officers, setOfficers] = useState<ArrestOfficer[]>(createDefaultOfficers);
  const [bail, setBail] = useState<BailInfo>({ ...EMPTY_BAIL_INFO });
  const [editingCaseId, setEditingCaseId] = useState<string | null>(null);

  const [cases, setCases] = useState<CaseRecord[]>(loadCasesFromStorage);
  const [activeCaseId, setActiveCaseId] = useState<string | null>(() => {
    const initial = loadCasesFromStorage();
    return initial[0]?.id ?? null;
  });

  const [templateBuffer, setTemplateBuffer] = useState<ArrayBuffer | null>(null);
  const [mapTemplateBuffer, setMapTemplateBuffer] = useState<ArrayBuffer | null>(null);
  const [bailTemplateBuffer, setBailTemplateBuffer] = useState<ArrayBuffer | null>(null);
  const [templateName, setTemplateName] = useState<string>(
    'แม่แบบบันทึกจับกุม_ไม่ระงับคดี_ส่งพนักงานสอบสวน.docx'
  );
  const [templatePlaceholders, setTemplatePlaceholders] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<{
    initialKind: PreviewDocKind;
    fields: CaseFields;
    extraData: Record<string, string>;
    photos?: EvidencePhotos;
    officers: ArrestOfficer[];
    bail?: BailInfo;
  } | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
    } catch {
      showToast('ไม่สามารถบันทึกข้อมูลลง LocalStorage ได้', 'error');
    }
  }, [cases]);

  const loadDefaultTemplate = async () => {
    try {
      const buf = await fetchDefaultTemplateBuffer();
      setTemplateBuffer(buf);
      setTemplateName('แม่แบบบันทึกจับกุม_ไม่ระงับคดี_ส่งพนักงานสอบสวน.docx');
      setTemplatePlaceholders(extractTemplatePlaceholders(buf));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'โหลดไฟล์แม่แบบเริ่มต้นไม่สำเร็จ', 'error');
    }
  };

  useEffect(() => {
    loadDefaultTemplate();
    fetchMapTemplateBuffer()
      .then((buf) => setMapTemplateBuffer(buf))
      .catch(() => {
        // Map template is optional
      });
    fetchBailTemplateBuffer()
      .then((buf) => setBailTemplateBuffer(buf))
      .catch(() => {
        // Bail template is optional
      });
  }, []);

  const handleFieldChange = (key: keyof CaseFields, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const handleExtraChange = <K extends keyof CaseExtraInfo>(key: K, value: CaseExtraInfo[K]) => {
    setExtra((prev) => ({ ...prev, [key]: value }));
  };

  const handlePhotoChange = (key: keyof EvidencePhotos, dataUrl?: string) => {
    setPhotos((prev) => ({ ...prev, [key]: dataUrl }));
  };

  const handleBailChange = <K extends keyof BailInfo>(key: K, value: BailInfo[K]) => {
    setBail((prev) => ({ ...prev, [key]: value }));
  };

  const handleSetOfficerCount = (rawCount: number) => {
    const targetCount = Math.max(1, Math.min(20, rawCount));
    setOfficers((prev) => {
      if (targetCount === prev.length) return prev;
      if (targetCount < prev.length) {
        return prev.slice(0, targetCount);
      }
      const next = [...prev];
      while (next.length < targetCount) {
        const idx = next.length + 1;
        next.push({
          id: `off_${Date.now()}_${idx}`,
          name: '',
          role: idx === 2 ? 'ผู้จับกุม/ผู้บันทึก' : 'ผู้จับกุม',
        });
      }
      return next;
    });
  };

  const handleAddOfficer = () => {
    handleSetOfficerCount(officers.length + 1);
  };

  const handleRemoveOfficer = (id: string) => {
    setOfficers((prev) => (prev.length <= 1 ? prev : prev.filter((o) => o.id !== id)));
  };

  const handleOfficerChange = (id: string, key: 'name' | 'role', value: string) => {
    setOfficers((prev) => prev.map((o) => (o.id === id ? { ...o, [key]: value } : o)));
  };

  const handleFillCurrentDateTime = () => {
    const { dateStr, timeStr } = formatThaiDateNow();
    setFields((prev) => ({
      ...prev,
      วันที่: dateStr,
      เวลาเริ่ม: prev.เวลาเริ่ม || timeStr,
      วันที่เที่ยวบิน: prev.วันที่เที่ยวบิน || dateStr,
    }));
  };

  const handleFillSampleData = () => {
    const { dateStr } = formatThaiDateNow();
    setFields({
      วันที่: dateStr,
      เวลาเริ่ม: '09.15',
      เวลาเสร็จ: '11.40',
      ผู้ควบคุม: 'นายธนากร ศิริวัฒน์',
      ชื่อผู้ต้องหา: 'MR. ARJUN MEHTA',
      อายุ: '29',
      สัญชาติ: 'อินเดีย',
      ประเทศหนังสือเดินทาง: 'สาธารณรัฐอินเดีย',
      เลขหนังสือเดินทาง: 'Z4829105',
      สายการบิน: 'Thai Lion Air',
      เที่ยวบิน: 'SL218',
      วันที่เที่ยวบิน: dateStr,
      สนามบินต้นทาง: 'ท่าอากาศยานดอนเมือง',
      สนามบินปลายทาง: 'มุมไบ (ฉัตรปติ ศิวาจี มหาราช)',
      ประเทศปลายทาง: 'ประเทศอินเดีย',
      จุดตรวจ: 'หมายเลข 4',
      กระเป๋า: 'กระเป๋าเดินทางชนิดผ้าใบสีเทาเข้ม',
      หมายเลขTAG: '0312987451',
      จำนวนกระเป๋า: '1',
      จำนวนหีบห่อ: '6',
      น้ำหนักรวม: '4.20',
      ภาษาล่าม: 'ฮินดี / อังกฤษ',
      ชื่อล่าม: 'นางนีน่า สัจจเทพ',
    });
    setExtra({
      เลขแฟ้มคดี: 'กค.0507/2569-042',
      ทิศทาง: 'ขาออก',
      ของกลางประเภท: 'ช่อดอกกัญชา',
      ราคาประเมิน: '84,000',
      พิกัดสินค้า: '1211.90',
      บัญชีคลังที่: 'บช.คลัง 089/2569',
      สถานะสาย: 'ไม่มีสาย',
      สถานะชี้สิทธิ์: 'ไม่ต้องชี้สิทธิ์',
    });
    setOfficers([
      { id: 'sample_1', name: 'นางสาวจิราภา พันธ์จัน', role: 'ผู้จับกุม' },
      { id: 'sample_2', name: 'นายฉัตรมงคล กิติศรีวรพันธุ์', role: 'ผู้จับกุม/ผู้บันทึก' },
      { id: 'sample_3', name: 'นายวีรชัย มั่งมี', role: 'ผู้ร่วมจับกุม' },
      { id: 'sample_4', name: 'นางสาวปิยะดา ใจงาม', role: 'ผู้ร่วมจับกุม' },
    ]);
    setBail({
      ...EMPTY_BAIL_INFO,
      sameAsSuspect: true,
      อาชีพผู้ประกัน: 'วิศวกรซอฟต์แวร์',
      ที่อยู่ผู้ประกัน: 'โรงแรมเอเชีย แขวงถนนพญาไท เขตราชเทวี จังหวัดกรุงเทพมหานคร',
      โทรศัพท์ผู้ประกัน: '+919876543210',
      จำนวนเงินประกัน: '120000',
      ชื่อล่าม: 'นางนีน่า สัจจเทพ',
      พยาน1: 'นางสาวจิราภา พันธ์จัน',
      พยาน2: 'นายฉัตรมงคล กิติศรีวรพันธุ์',
      วันนัดส่งตัว: '4 ธันวาคม 2569',
      เวลานัดส่งตัว: '10.30 น.',
    });
    showToast('จำลองข้อมูลเคสใหม่พร้อมทีมจับกุม 4 คนและสัญญาประกันเรียบร้อยแล้ว');
  };

  const handleResetForm = () => {
    setFields({ ...EMPTY_CASE_FIELDS });
    setExtra({ ...EMPTY_CASE_EXTRA });
    setPhotos({});
    setOfficers(createDefaultOfficers());
    setBail({ ...EMPTY_BAIL_INFO });
    setEditingCaseId(null);
  };

  const handleUploadTemplate = async (file: File) => {
    try {
      const buf = await file.arrayBuffer();
      const tags = extractTemplatePlaceholders(buf);
      setTemplateBuffer(buf);
      setTemplateName(file.name);
      setTemplatePlaceholders(tags);
      showToast(`เปลี่ยนแม่แบบเป็น "${file.name}" แล้ว (พบ ${tags.length} ตัวแปร)`);
    } catch {
      showToast('ไฟล์ที่อัปโหลดไม่ใช่ .docx ที่ถูกต้อง', 'error');
    }
  };

  const handleGenerateDocx = async () => {
    if (!templateBuffer) {
      showToast('ยังไม่ได้โหลดไฟล์แม่แบบ Word (.docx)', 'error');
      return;
    }
    setIsGenerating(true);
    try {
      const savedName = await downloadSingleArrestDocx(
        templateBuffer,
        fields,
        { เลขแฟ้มคดี: extra.เลขแฟ้มคดี, ของกลางประเภท: extra.ของกลางประเภท },
        photos,
        officers
      );
      showToast(`สร้างและดาวน์โหลด "${savedName}" สำเร็จ`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการสร้างไฟล์ Word', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateMapDocx = async () => {
    if (!mapTemplateBuffer) {
      showToast('ยังไม่ได้โหลดไฟล์แม่แบบแผนผังจุดเกิดเหตุ (.docx)', 'error');
      return;
    }
    setIsGenerating(true);
    try {
      const savedName = await downloadSingleMapDocx(
        mapTemplateBuffer,
        fields,
        { เลขแฟ้มคดี: extra.เลขแฟ้มคดี, ของกลางประเภท: extra.ของกลางประเภท },
        officers
      );
      showToast(`สร้างและดาวน์โหลด "${savedName}" สำเร็จ`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการสร้างแผนผัง', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateBailDocx = async () => {
    if (!bailTemplateBuffer) {
      showToast('ยังไม่ได้โหลดไฟล์แม่แบบคำขอประกัน (.docx)', 'error');
      return;
    }
    setIsGenerating(true);
    try {
      const savedName = await downloadSingleBailDocx(bailTemplateBuffer, fields, bail);
      showToast(`สร้างและดาวน์โหลด "${savedName}" สำเร็จ`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการสร้างสัญญาประกัน', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveCase = () => {
    const nowIso = new Date().toISOString();
    if (editingCaseId) {
      setCases((prev) =>
        prev.map((c) =>
          c.id === editingCaseId
            ? {
                ...c,
                updatedAt: nowIso,
                fields: { ...fields },
                extra: { ...extra },
                officers: officers.map((o) => ({ ...o })),
                bail: { ...bail },
              }
            : c
        )
      );
      setActiveCaseId(editingCaseId);
      showToast('อัปเดตข้อมูลแฟ้มคดีเรียบร้อยแล้ว');
      return;
    }

    const newId = `case_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const newRecord: CaseRecord = {
      id: newId,
      createdAt: nowIso,
      updatedAt: nowIso,
      fields: { ...fields },
      extra: { ...extra },
      officers: officers.map((o) => ({ ...o })),
      bail: { ...bail },
      todos: createInitialTodoState(),
    };
    setCases((prev) => [newRecord, ...prev]);
    setEditingCaseId(newId);
    setActiveCaseId(newId);
    showToast('บันทึกเข้าแฟ้มคดีและสร้าง To-Do List 16 ขั้นตอนแล้ว');
  };

  const handleCreateBlankCase = () => {
    const { dateStr } = formatThaiDateNow();
    const nowIso = new Date().toISOString();
    const newId = `case_${Date.now()}`;
    const newRecord: CaseRecord = {
      id: newId,
      createdAt: nowIso,
      updatedAt: nowIso,
      fields: { ...EMPTY_CASE_FIELDS, วันที่: dateStr },
      extra: { ...EMPTY_CASE_EXTRA },
      officers: createDefaultOfficers(),
      todos: createInitialTodoState(),
    };
    setCases((prev) => [newRecord, ...prev]);
    setActiveCaseId(newId);
  };

  const handleDeleteCase = (id: string) => {
    setCases((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (activeCaseId === id) {
        setActiveCaseId(next[0]?.id ?? null);
      }
      if (editingCaseId === id) {
        setEditingCaseId(null);
      }
      return next;
    });
    showToast('ลบแฟ้มคดีเรียบร้อยแล้ว');
  };

  const handleLoadCaseIntoForm = (record: CaseRecord) => {
    setFields({ ...record.fields });
    setExtra({ ...record.extra });
    setOfficers(
      record.officers && record.officers.length > 0
        ? record.officers.map((o) => ({ ...o }))
        : createDefaultOfficers()
    );
    setBail(record.bail ? { ...record.bail } : { ...EMPTY_BAIL_INFO });
    setEditingCaseId(record.id);
    setActiveTab('form');
    showToast(`กำลังแก้ไขแฟ้มคดี: ${record.fields.ชื่อผู้ต้องหา || 'ไม่ระบุชื่อ'}`);
  };

  const handleExportCaseDocx = async (record: CaseRecord) => {
    if (!templateBuffer) {
      showToast('ยังไม่ได้โหลดไฟล์แม่แบบ Word (.docx)', 'error');
      return;
    }
    try {
      const savedName = await downloadSingleArrestDocx(
        templateBuffer,
        record.fields,
        { เลขแฟ้มคดี: record.extra.เลขแฟ้มคดี, ของกลางประเภท: record.extra.ของกลางประเภท },
        undefined,
        record.officers ?? createDefaultOfficers()
      );
      showToast(`ดาวน์โหลด "${savedName}" สำเร็จ`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'สร้างไฟล์ Word ไม่สำเร็จ', 'error');
    }
  };

  const handleToggleSubtask = (caseId: string, stepNo: string, subIdx: number) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const stepState = c.todos[stepNo] ?? { subtasks: [], note: '' };
        const nextSub = [...stepState.subtasks];
        nextSub[subIdx] = !nextSub[subIdx];
        return {
          ...c,
          updatedAt: new Date().toISOString(),
          todos: {
            ...c.todos,
            [stepNo]: { ...stepState, subtasks: nextSub },
          },
        };
      })
    );
  };

  const handleUpdateStepNote = (caseId: string, stepNo: string, note: string) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const stepState = c.todos[stepNo] ?? { subtasks: [], note: '' };
        return {
          ...c,
          updatedAt: new Date().toISOString(),
          todos: {
            ...c.todos,
            [stepNo]: { ...stepState, note },
          },
        };
      })
    );
  };

  const handleEditSubtaskLabel = (
    caseId: string,
    stepNo: string,
    subIdx: number,
    newLabel: string
  ) => {
    const def = TODO_STEPS.find((s) => s.stepNo === stepNo);
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const stepState = c.todos[stepNo] ?? {
          subtasks: (def?.subtasks ?? []).map(() => false),
          note: '',
        };
        const nextLabels = [...(stepState.customLabels ?? def?.subtasks ?? [])];
        nextLabels[subIdx] = newLabel;
        return {
          ...c,
          updatedAt: new Date().toISOString(),
          todos: {
            ...c.todos,
            [stepNo]: { ...stepState, customLabels: nextLabels },
          },
        };
      })
    );
  };

  const handleAddSubtask = (caseId: string, stepNo: string, label: string) => {
    const def = TODO_STEPS.find((s) => s.stepNo === stepNo);
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const stepState = c.todos[stepNo] ?? {
          subtasks: (def?.subtasks ?? []).map(() => false),
          note: '',
        };
        const nextLabels = [...(stepState.customLabels ?? def?.subtasks ?? []), label];
        const nextSubtasks = [...stepState.subtasks, false];
        return {
          ...c,
          updatedAt: new Date().toISOString(),
          todos: {
            ...c.todos,
            [stepNo]: { ...stepState, customLabels: nextLabels, subtasks: nextSubtasks },
          },
        };
      })
    );
  };

  const handleRemoveSubtask = (caseId: string, stepNo: string, subIdx: number) => {
    const def = TODO_STEPS.find((s) => s.stepNo === stepNo);
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const stepState = c.todos[stepNo] ?? {
          subtasks: (def?.subtasks ?? []).map(() => false),
          note: '',
        };
        const nextLabels = [...(stepState.customLabels ?? def?.subtasks ?? [])];
        const nextSubtasks = [...stepState.subtasks];
        if (nextLabels.length <= 1) return c;
        nextLabels.splice(subIdx, 1);
        nextSubtasks.splice(subIdx, 1);
        return {
          ...c,
          updatedAt: new Date().toISOString(),
          todos: {
            ...c.todos,
            [stepNo]: { ...stepState, customLabels: nextLabels, subtasks: nextSubtasks },
          },
        };
      })
    );
  };

  const handleAddCustomStep = (caseId: string) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const existing = c.customTodoSteps ?? [];
        const nextNo = String(17 + existing.length);
        return {
          ...c,
          updatedAt: new Date().toISOString(),
          customTodoSteps: [
            ...existing,
            {
              id: `cstep_${Date.now()}`,
              stepNo: nextNo,
              process: 'ขั้นตอนเพิ่มเติม',
              items: [{ label: 'รายการที่ต้องทำ', done: false }],
              note: '',
            },
          ],
        };
      })
    );
  };

  const handleUpdateCustomStep = (
    caseId: string,
    customId: string,
    patch: { stepNo?: string; process?: string; note?: string }
  ) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          updatedAt: new Date().toISOString(),
          customTodoSteps: (c.customTodoSteps ?? []).map((cs) =>
            cs.id === customId ? { ...cs, ...patch } : cs
          ),
        };
      })
    );
  };

  const handleToggleCustomStepItem = (caseId: string, customId: string, itemIdx: number) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          updatedAt: new Date().toISOString(),
          customTodoSteps: (c.customTodoSteps ?? []).map((cs) => {
            if (cs.id !== customId) return cs;
            const nextItems = cs.items.map((it, idx) =>
              idx === itemIdx ? { ...it, done: !it.done } : it
            );
            return { ...cs, items: nextItems };
          }),
        };
      })
    );
  };

  const handleEditCustomStepItem = (
    caseId: string,
    customId: string,
    itemIdx: number,
    label: string
  ) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          updatedAt: new Date().toISOString(),
          customTodoSteps: (c.customTodoSteps ?? []).map((cs) => {
            if (cs.id !== customId) return cs;
            const nextItems = cs.items.map((it, idx) =>
              idx === itemIdx ? { ...it, label } : it
            );
            return { ...cs, items: nextItems };
          }),
        };
      })
    );
  };

  const handleAddCustomStepItem = (caseId: string, customId: string) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          updatedAt: new Date().toISOString(),
          customTodoSteps: (c.customTodoSteps ?? []).map((cs) =>
            cs.id === customId
              ? { ...cs, items: [...cs.items, { label: 'รายการเพิ่มเติม', done: false }] }
              : cs
          ),
        };
      })
    );
  };

  const handleRemoveCustomStep = (caseId: string, customId: string) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          updatedAt: new Date().toISOString(),
          customTodoSteps: (c.customTodoSteps ?? []).filter((cs) => cs.id !== customId),
        };
      })
    );
  };

  const handleUpdateCaseExtra = <K extends keyof CaseExtraInfo>(
    caseId: string,
    key: K,
    value: CaseExtraInfo[K]
  ) => {
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              updatedAt: new Date().toISOString(),
              extra: { ...c.extra, [key]: value },
            }
          : c
      )
    );
  };

  return (
    <div className="app-shell">
      <header className="topbar no-print">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon">
              <ShieldCheck size={24} />
            </div>
            <div>
              <h1>ระบบจัดทำบันทึกตรวจค้น-จับกุม &amp; ติดตามคดี</h1>
              <p>ฝ่ายสืบสวนและปราบปราม • สำนักงานศุลกากรท่าอากาศยานดอนเมือง</p>
            </div>
          </div>

          <nav className="tabs">
            <button
              type="button"
              className={`tab-btn ${activeTab === 'form' ? 'tab-active' : ''}`}
              onClick={() => setActiveTab('form')}
            >
              <FileText size={16} /> กรอกฟอร์ม &amp; ออก Word
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'tracker' ? 'tab-active' : ''}`}
              onClick={() => setActiveTab('tracker')}
            >
              <CheckSquare size={16} /> แฟ้มคดี &amp; To-Do List ({cases.length})
            </button>
          </nav>
        </div>
      </header>

      <main className="main-container">
        {activeTab === 'form' && (
          <CaseFormView
            fields={fields}
            extra={extra}
            photos={photos}
            officers={officers}
            bail={bail}
            editingCaseId={editingCaseId}
            arrestTemplateBuffer={templateBuffer}
            mapTemplateBuffer={mapTemplateBuffer}
            bailTemplateBuffer={bailTemplateBuffer}
            templateName={templateName}
            templatePlaceholders={templatePlaceholders}
            isGenerating={isGenerating}
            onFieldChange={handleFieldChange}
            onExtraChange={handleExtraChange}
            onPhotoChange={handlePhotoChange}
            onBailChange={handleBailChange}
            onSetOfficerCount={handleSetOfficerCount}
            onAddOfficer={handleAddOfficer}
            onRemoveOfficer={handleRemoveOfficer}
            onOfficerChange={handleOfficerChange}
            onFillCurrentDateTime={handleFillCurrentDateTime}
            onFillSampleData={handleFillSampleData}
            onResetForm={handleResetForm}
            onGenerateDocx={handleGenerateDocx}
            onGenerateMapDocx={handleGenerateMapDocx}
            onGenerateBailDocx={handleGenerateBailDocx}
            onSaveCase={handleSaveCase}
            onOpenPreview={(kind) =>
              setPreviewTarget({
                initialKind: kind,
                fields,
                extraData: {
                  เลขแฟ้มคดี: extra.เลขแฟ้มคดี,
                  ของกลางประเภท: extra.ของกลางประเภท,
                },
                photos,
                officers,
                bail,
              })
            }
            onUploadTemplate={handleUploadTemplate}
            onResetTemplate={loadDefaultTemplate}
          />
        )}

        {activeTab === 'tracker' && (
          <TodoTrackerView
            cases={cases}
            activeCaseId={activeCaseId}
            onSelectCase={setActiveCaseId}
            onCreateNewCase={handleCreateBlankCase}
            onDeleteCase={handleDeleteCase}
            onLoadCaseIntoForm={handleLoadCaseIntoForm}
            onPreviewCaseDocx={(record) =>
              setPreviewTarget({
                initialKind: 'arrest',
                fields: record.fields,
                extraData: {
                  เลขแฟ้มคดี: record.extra.เลขแฟ้มคดี,
                  ของกลางประเภท: record.extra.ของกลางประเภท,
                },
                officers: record.officers ?? createDefaultOfficers(),
                bail: record.bail,
              })
            }
            onExportCaseDocx={handleExportCaseDocx}
            onToggleSubtask={handleToggleSubtask}
            onEditSubtaskLabel={handleEditSubtaskLabel}
            onAddSubtask={handleAddSubtask}
            onRemoveSubtask={handleRemoveSubtask}
            onUpdateStepNote={handleUpdateStepNote}
            onAddCustomStep={handleAddCustomStep}
            onUpdateCustomStep={handleUpdateCustomStep}
            onToggleCustomStepItem={handleToggleCustomStepItem}
            onEditCustomStepItem={handleEditCustomStepItem}
            onAddCustomStepItem={handleAddCustomStepItem}
            onRemoveCustomStep={handleRemoveCustomStep}
            onUpdateCaseExtra={handleUpdateCaseExtra}
          />
        )}
      </main>

      <DocumentPreviewModal
        isOpen={previewTarget !== null}
        initialKind={previewTarget?.initialKind ?? 'arrest'}
        arrestTemplateBuffer={templateBuffer}
        mapTemplateBuffer={mapTemplateBuffer}
        bailTemplateBuffer={bailTemplateBuffer}
        fields={previewTarget?.fields ?? fields}
        extraData={previewTarget?.extraData ?? {}}
        photos={previewTarget?.photos}
        officers={previewTarget?.officers ?? officers}
        bail={previewTarget?.bail ?? bail}
        onClose={() => setPreviewTarget(null)}
        onDownload={async (kind) => {
          if (!previewTarget) return;
          if (kind === 'map') {
            if (!mapTemplateBuffer) return;
            const savedName = await downloadSingleMapDocx(
              mapTemplateBuffer,
              previewTarget.fields,
              previewTarget.extraData,
              previewTarget.officers
            );
            showToast(`สร้างและดาวน์โหลด "${savedName}" สำเร็จ`);
          } else if (kind === 'bail') {
            if (!bailTemplateBuffer) return;
            const savedName = await downloadSingleBailDocx(
              bailTemplateBuffer,
              previewTarget.fields,
              previewTarget.bail ?? bail
            );
            showToast(`สร้างและดาวน์โหลด "${savedName}" สำเร็จ`);
          } else {
            if (!templateBuffer) return;
            const savedName = await downloadSingleArrestDocx(
              templateBuffer,
              previewTarget.fields,
              previewTarget.extraData,
              previewTarget.photos,
              previewTarget.officers
            );
            showToast(`สร้างและดาวน์โหลด "${savedName}" สำเร็จ`);
          }
        }}
      />

      {toast && (
        <div className={`toast no-print ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>
          {toast.text}
        </div>
      )}
    </div>
  );
};

export default App;
