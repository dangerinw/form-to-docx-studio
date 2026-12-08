import React, { useRef, useState } from 'react';
import {
  Calendar,
  Columns2,
  Download,
  Eye,
  FileCheck2,
  FileText,
  ImagePlus,
  MapPin,
  Plane,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  User,
  Users,
} from 'lucide-react';
import {
  FIELD_KEYS,
  OFFENSE_PRESETS,
  type ArrestOfficer,
  type BailInfo,
  type CaseExtraInfo,
  type CaseFields,
  type EvidencePhotos,
} from '../types/case';
import { numberToThaiBahtText } from '../utils/thaiBaht';
import { DocxPreviewPane, type PreviewDocKind } from './DocxPreviewPane';

interface CaseFormViewProps {
  fields: CaseFields;
  extra: CaseExtraInfo;
  photos: EvidencePhotos;
  officers: ArrestOfficer[];
  bail: BailInfo;
  editingCaseId: string | null;
  arrestTemplateBuffer: ArrayBuffer | null;
  mapTemplateBuffer: ArrayBuffer | null;
  bailTemplateBuffer: ArrayBuffer | null;
  templateName: string;
  templatePlaceholders: string[];
  isGenerating: boolean;
  onFieldChange: (key: keyof CaseFields, value: string) => void;
  onExtraChange: <K extends keyof CaseExtraInfo>(key: K, value: CaseExtraInfo[K]) => void;
  onPhotoChange: (key: keyof EvidencePhotos, dataUrl?: string) => void;
  onBailChange: <K extends keyof BailInfo>(key: K, value: BailInfo[K]) => void;
  onSetOfficerCount: (count: number) => void;
  onAddOfficer: () => void;
  onRemoveOfficer: (id: string) => void;
  onOfficerChange: (id: string, key: 'name' | 'role', value: string) => void;
  onFillCurrentDateTime: () => void;
  onFillSampleData: () => void;
  onResetForm: () => void;
  onGenerateDocx: () => void;
  onGenerateMapDocx: () => void;
  onGenerateBailDocx: () => void;
  onSaveCase: () => void;
  onOpenPreview: (kind: PreviewDocKind) => void;
  onUploadTemplate: (file: File) => void;
  onResetTemplate: () => void;
}

const PHOTO_SLOTS: { key: keyof EvidencePhotos; label: string; hint: string }[] = [
  {
    key: 'scalePhoto',
    label: '1. ภาพชั่งน้ำหนักของกลาง',
    hint: 'หน้า 5: ในตารางบัญชีรายละเอียดของกลาง',
  },
  {
    key: 'xrayPhoto',
    label: '2. ภาพหน้าจอ X-Ray',
    hint: 'หน้า 6 (บนซ้าย): ภาพเอกซเรย์กระเป๋า',
  },
  {
    key: 'scenePhoto',
    label: '3. ภาพผู้ต้องหาพร้อมกระเป๋าหน้าจุดเกิดเหตุ',
    hint: 'หน้า 6 (บนขวา): หน้าจุดตรวจค้น/สนามบิน',
  },
  {
    key: 'custodyPhoto',
    label: '4. ภาพผู้ต้องหาพร้อมของกลาง+กระเป๋าหลังควบคุมตัว',
    hint: 'หน้า 6 (ล่างซ้าย): หลังควบคุมตัว ณ ห้องปราบปราม',
  },
  {
    key: 'bagPhoto',
    label: '5. ภาพเปิดกระเป๋าของกลาง',
    hint: 'หน้า 6 (ล่างขวา): ภาพของกลางภายในกระเป๋า',
  },
];

const OFFICER_ROLES = ['ผู้จับกุม', 'ผู้จับกุม/ผู้บันทึก', 'ผู้ร่วมจับกุม'];

export const CaseFormView: React.FC<CaseFormViewProps> = ({
  fields,
  extra,
  photos,
  officers,
  bail,
  editingCaseId,
  arrestTemplateBuffer,
  mapTemplateBuffer,
  bailTemplateBuffer,
  templateName,
  templatePlaceholders,
  isGenerating,
  onFieldChange,
  onExtraChange,
  onPhotoChange,
  onBailChange,
  onSetOfficerCount,
  onAddOfficer,
  onRemoveOfficer,
  onOfficerChange,
  onFillCurrentDateTime,
  onFillSampleData,
  onResetForm,
  onGenerateDocx,
  onGenerateMapDocx,
  onGenerateBailDocx,
  onSaveCase,
  onOpenPreview,
  onUploadTemplate,
  onResetTemplate,
}) => {
  const templateInputRef = useRef<HTMLInputElement>(null);
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [livePreviewKind, setLivePreviewKind] = useState<PreviewDocKind>('arrest');

  const filledCount = FIELD_KEYS.filter((k) => (fields[k] ?? '').trim() !== '').length;

  const handleImageUpload = (key: keyof EvidencePhotos, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onPhotoChange(key, reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className={showLivePreview ? 'form-layout form-layout-split' : 'form-layout'}>
      <div className="form-main">
        {/* Card 1: Officer & Timing */}
        <section className="card">
          <div className="card-header">
            <div className="card-title-group">
              <Calendar size={18} className="icon-accent" />
              <h2>1. วันเวลา ผู้ควบคุม และเลขแฟ้มคดี</h2>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onFillCurrentDateTime}>
              <Sparkles size={14} /> ใส่วันที่/เวลาปัจจุบัน (พ.ศ.)
            </button>
          </div>
          <div className="grid-3">
            <label className="field">
              <span>วันที่จับกุม {'{{วันที่}}'}</span>
              <input
                type="text"
                placeholder="เช่น 2 ธันวาคม 2569"
                value={fields.วันที่}
                onChange={(e) => onFieldChange('วันที่', e.target.value)}
              />
            </label>
            <label className="field">
              <span>เวลาเริ่ม {'{{เวลาเริ่ม}}'}</span>
              <input
                type="text"
                placeholder="เช่น 09.15"
                value={fields.เวลาเริ่ม}
                onChange={(e) => onFieldChange('เวลาเริ่ม', e.target.value)}
              />
            </label>
            <label className="field">
              <span>เวลาเสร็จ {'{{เวลาเสร็จ}}'}</span>
              <input
                type="text"
                placeholder="เช่น 11.40"
                value={fields.เวลาเสร็จ}
                onChange={(e) => onFieldChange('เวลาเสร็จ', e.target.value)}
              />
            </label>
            <label className="field span-2">
              <span>ผู้ควบคุมการจับกุม {'{{ผู้ควบคุม}}'}</span>
              <input
                type="text"
                placeholder="ยศ/คำนำหน้า ชื่อ-นามสกุล"
                value={fields.ผู้ควบคุม}
                onChange={(e) => onFieldChange('ผู้ควบคุม', e.target.value)}
              />
            </label>
            <label className="field">
              <span>เลขแฟ้มคดี (ใช้จัดเก็บ/ตั้งชื่อโฟลเดอร์)</span>
              <input
                type="text"
                placeholder="เช่น กค.0507/2569-042"
                value={extra.เลขแฟ้มคดี}
                onChange={(e) => onExtraChange('เลขแฟ้มคดี', e.target.value)}
              />
            </label>
          </div>
        </section>

        {/* Card 2: Suspect Info */}
        <section className="card">
          <div className="card-header">
            <div className="card-title-group">
              <User size={18} className="icon-accent" />
              <h2>2. ข้อมูลผู้ต้องหาและล่าม</h2>
            </div>
          </div>
          <div className="grid-3">
            <label className="field span-2">
              <span>ชื่อ-นามสกุล ผู้ต้องหา {'{{ชื่อผู้ต้องหา}}'}</span>
              <input
                type="text"
                placeholder="เช่น MR. SWAN YEE PHYO"
                value={fields.ชื่อผู้ต้องหา}
                onChange={(e) => onFieldChange('ชื่อผู้ต้องหา', e.target.value)}
              />
            </label>
            <label className="field">
              <span>อายุ (ปี) {'{{อายุ}}'}</span>
              <input
                type="text"
                placeholder="เช่น 29"
                value={fields.อายุ}
                onChange={(e) => onFieldChange('อายุ', e.target.value)}
              />
            </label>
            <label className="field">
              <span>สัญชาติ {'{{สัญชาติ}}'}</span>
              <input
                type="text"
                placeholder="เช่น เมียนมา / อินเดีย"
                value={fields.สัญชาติ}
                onChange={(e) => onFieldChange('สัญชาติ', e.target.value)}
              />
            </label>
            <label className="field">
              <span>ประเทศหนังสือเดินทาง {'{{ประเทศหนังสือเดินทาง}}'}</span>
              <input
                type="text"
                placeholder="เช่น สาธารณรัฐอินเดีย"
                value={fields.ประเทศหนังสือเดินทาง}
                onChange={(e) => onFieldChange('ประเทศหนังสือเดินทาง', e.target.value)}
              />
            </label>
            <label className="field">
              <span>เลขที่หนังสือเดินทาง {'{{เลขหนังสือเดินทาง}}'}</span>
              <input
                type="text"
                placeholder="เช่น Z4829105"
                value={fields.เลขหนังสือเดินทาง}
                onChange={(e) => onFieldChange('เลขหนังสือเดินทาง', e.target.value)}
              />
            </label>
            <label className="field">
              <span>ภาษาล่าม {'{{ภาษาล่าม}}'}</span>
              <input
                type="text"
                placeholder="เช่น อังกฤษ / ฮินดี"
                value={fields.ภาษาล่าม}
                onChange={(e) => onFieldChange('ภาษาล่าม', e.target.value)}
              />
            </label>
            <label className="field span-2">
              <span>ของกลางประเภท (ใช้ในแผนผังจุดเกิดเหตุ &amp; To-Do)</span>
              <input
                type="text"
                placeholder="เช่น ช่อดอกกัญชา"
                value={extra.ของกลางประเภท}
                onChange={(e) => onExtraChange('ของกลางประเภท', e.target.value)}
              />
            </label>
          </div>
        </section>

        {/* Card 3: Flight & Luggage */}
        <section className="card">
          <div className="card-header">
            <div className="card-title-group">
              <Plane size={18} className="icon-accent" />
              <h2>3. เที่ยวบิน จุดตรวจ และรายละเอียดกระเป๋า/ของกลาง</h2>
            </div>
          </div>
          <div className="grid-3">
            <label className="field">
              <span>สายการบิน {'{{สายการบิน}}'}</span>
              <input
                type="text"
                placeholder="เช่น Thai Lion Air"
                value={fields.สายการบิน}
                onChange={(e) => onFieldChange('สายการบิน', e.target.value)}
              />
            </label>
            <label className="field">
              <span>เที่ยวบินที่ {'{{เที่ยวบิน}}'}</span>
              <input
                type="text"
                placeholder="เช่น SL218"
                value={fields.เที่ยวบิน}
                onChange={(e) => onFieldChange('เที่ยวบิน', e.target.value)}
              />
            </label>
            <label className="field">
              <span>วันที่เที่ยวบิน {'{{วันที่เที่ยวบิน}}'}</span>
              <input
                type="text"
                placeholder="เช่น 2 ธันวาคม 2569"
                value={fields.วันที่เที่ยวบิน}
                onChange={(e) => onFieldChange('วันที่เที่ยวบิน', e.target.value)}
              />
            </label>
            <label className="field">
              <span>สนามบินต้นทาง {'{{สนามบินต้นทาง}}'}</span>
              <input
                type="text"
                placeholder="เช่น ท่าอากาศยานดอนเมือง"
                value={fields.สนามบินต้นทาง}
                onChange={(e) => onFieldChange('สนามบินต้นทาง', e.target.value)}
              />
            </label>
            <label className="field">
              <span>สนามบินปลายทาง {'{{สนามบินปลายทาง}}'}</span>
              <input
                type="text"
                placeholder="เช่น มุมไบ"
                value={fields.สนามบินปลายทาง}
                onChange={(e) => onFieldChange('สนามบินปลายทาง', e.target.value)}
              />
            </label>
            <label className="field">
              <span>ปลายทาง {'{{ประเทศปลายทาง}}'}</span>
              <input
                type="text"
                placeholder="เช่น ประเทศอินเดีย"
                value={fields.ประเทศปลายทาง}
                onChange={(e) => onFieldChange('ประเทศปลายทาง', e.target.value)}
              />
            </label>
            <label className="field">
              <span>จุดตรวจสัมภาระ {'{{จุดตรวจ}}'}</span>
              <input
                type="text"
                placeholder="เช่น หมายเลข 4"
                value={fields.จุดตรวจ}
                onChange={(e) => onFieldChange('จุดตรวจ', e.target.value)}
              />
            </label>
            <label className="field span-2">
              <span>ลักษณะกระเป๋า {'{{กระเป๋า}}'}</span>
              <input
                type="text"
                placeholder="เช่น กระเป๋าเดินทางชนิดแข็งสีดำ"
                value={fields.กระเป๋า}
                onChange={(e) => onFieldChange('กระเป๋า', e.target.value)}
              />
            </label>
            <label className="field">
              <span>หมายเลข TAG กระเป๋า {'{{หมายเลขTAG}}'}</span>
              <input
                type="text"
                placeholder="เช่น 0312987451"
                value={fields.หมายเลขTAG}
                onChange={(e) => onFieldChange('หมายเลขTAG', e.target.value)}
              />
            </label>
            <label className="field">
              <span>จำนวนกระเป๋า (ใบ) {'{{จำนวนกระเป๋า}}'}</span>
              <input
                type="text"
                placeholder="เช่น 1"
                value={fields.จำนวนกระเป๋า}
                onChange={(e) => onFieldChange('จำนวนกระเป๋า', e.target.value)}
              />
            </label>
            <label className="field">
              <span>จำนวนหีบห่อ (หีบห่อ) {'{{จำนวนหีบห่อ}}'}</span>
              <input
                type="text"
                placeholder="เช่น 6"
                value={fields.จำนวนหีบห่อ}
                onChange={(e) => onFieldChange('จำนวนหีบห่อ', e.target.value)}
              />
            </label>
            <label className="field">
              <span>น้ำหนักรวม (กก.) {'{{น้ำหนักรวม}}'}</span>
              <input
                type="text"
                placeholder="เช่น 6.24"
                value={fields.น้ำหนักรวม}
                onChange={(e) => onFieldChange('น้ำหนักรวม', e.target.value)}
              />
            </label>
          </div>
        </section>

        {/* Card 4: Dynamic Arresting Team */}
        <section className="card">
          <div className="card-header">
            <div className="card-title-group">
              <Users size={18} className="icon-accent" />
              <div>
                <h2>4. ทีมเจ้าหน้าที่ผู้จับกุม (เพิ่ม-ลดจำนวนคนได้ไม่จำกัด)</h2>
                <p className="muted-sm">
                  สร้างช่องลงนามให้อัตโนมัติทั้งในบันทึกจับกุมและแผนผังจุดเกิดเหตุ (รองรับ 1, 2, 3, 4, 5+ คน)
                </p>
              </div>
            </div>
            <div className="officer-count-controls">
              <label className="count-picker">
                <span>จำนวนผู้จับกุม:</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={officers.length}
                  onChange={(e) => onSetOfficerCount(Number(e.target.value) || 1)}
                />
                <span>คน</span>
              </label>
              <button type="button" className="btn btn-primary btn-xs" onClick={onAddOfficer}>
                <Plus size={14} /> เพิ่มผู้จับกุม
              </button>
            </div>
          </div>

          <div className="officer-list">
            {officers.map((off, idx) => (
              <div key={off.id} className="officer-row">
                <div className="officer-index">#{idx + 1}</div>
                <input
                  type="text"
                  placeholder="คำนำหน้า/ยศ ชื่อ-นามสกุล (เช่น นางสาวจิราภา พันธ์จัน)"
                  value={off.name}
                  onChange={(e) => onOfficerChange(off.id, 'name', e.target.value)}
                />
                <select
                  value={off.role}
                  onChange={(e) => onOfficerChange(off.id, 'role', e.target.value)}
                >
                  {OFFICER_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-danger btn-xs"
                  disabled={officers.length <= 1}
                  onClick={() => onRemoveOfficer(off.id)}
                  title="ลบรายชื่อนี้"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <div className="interpreter-row">
            <label className="field">
              <span>ชื่อล่าม (ใช้กรอกในช่องลงนาม &ldquo;ล่าม&rdquo; ทุกหน้า — เว้นว่างได้หากไม่มี)</span>
              <input
                type="text"
                placeholder="เช่น นางนีน่า สัจจเทพ (หากกรอกจะใส่ลงทั้งบันทึกจับกุมและแผนผัง)"
                value={fields.ชื่อล่าม}
                onChange={(e) => {
                  onFieldChange('ชื่อล่าม', e.target.value);
                  onBailChange('ชื่อล่าม', e.target.value);
                }}
              />
            </label>
          </div>
        </section>

        {/* Card 5: Evidence Photos */}
        <section className="card">
          <div className="card-header">
            <div className="card-title-group">
              <ImagePlus size={18} className="icon-accent" />
              <h2>5. ภาพหลักฐานประกอบคดี (ถ้าไม่อัปโหลด จะใช้รูปเดิมในแม่แบบ)</h2>
            </div>
          </div>
          <div className="photo-grid">
            {PHOTO_SLOTS.map((slot) => {
              const current = photos[slot.key];
              return (
                <div key={slot.key} className="photo-slot">
                  <div className="photo-slot-title">{slot.label}</div>
                  <div className="photo-slot-hint">{slot.hint}</div>
                  {current ? (
                    <div className="photo-preview-wrap">
                      <img src={current} alt={slot.label} className="photo-preview" />
                      <button
                        type="button"
                        className="btn btn-danger btn-xs photo-remove"
                        onClick={() => onPhotoChange(slot.key, undefined)}
                      >
                        <Trash2 size={12} /> ลบรูป
                      </button>
                    </div>
                  ) : (
                    <label className="photo-upload-box">
                      <Upload size={20} />
                      <span>เลือกรูปภาพ (.jpg / .png)</span>
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => handleImageUpload(slot.key, e)}
                      />
                    </label>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Card 6: Bail Request & Contract */}
        <section className="card">
          <div className="card-header">
            <div className="card-title-group">
              <FileCheck2 size={18} className="icon-accent" />
              <div>
                <h2>6. คำร้องขอประกัน &amp; สัญญาประกัน (กรณีปล่อยตัวชั่วคราว)</h2>
                <p className="muted-sm">
                  แนบท้ายประกาศกรมศุลกากรที่ 175/2560 ข้อ 10 — แปลงตัวเลขเงินเป็นบาทถ้วนให้อัตโนมัติ
                </p>
              </div>
            </div>
            <label className="bail-toggle">
              <input
                type="checkbox"
                checked={bail.sameAsSuspect}
                onChange={(e) => onBailChange('sameAsSuspect', e.target.checked)}
              />
              <span>ผู้ต้องหาประกันตนเอง</span>
            </label>
          </div>

          {!bail.sameAsSuspect && (
            <div className="grid-3" style={{ marginBottom: 12 }}>
              <label className="field span-2">
                <span>ชื่อ-สกุล ผู้ยื่นคำร้อง / ผู้ค้ำประกัน</span>
                <input
                  type="text"
                  placeholder="ชื่อ-สกุล ผู้ประกัน"
                  value={bail.ชื่อผู้ประกัน}
                  onChange={(e) => onBailChange('ชื่อผู้ประกัน', e.target.value)}
                />
              </label>
              <label className="field">
                <span>อายุผู้ประกัน (ปี)</span>
                <input
                  type="text"
                  placeholder="เช่น 35"
                  value={bail.อายุผู้ประกัน}
                  onChange={(e) => onBailChange('อายุผู้ประกัน', e.target.value)}
                />
              </label>
              <label className="field">
                <span>สัญชาติผู้ประกัน</span>
                <input
                  type="text"
                  value={bail.สัญชาติผู้ประกัน}
                  onChange={(e) => onBailChange('สัญชาติผู้ประกัน', e.target.value)}
                />
              </label>
              <label className="field">
                <span>ประเทศหนังสือเดินทางผู้ประกัน</span>
                <input
                  type="text"
                  value={bail.ประเทศหนังสือเดินทางผู้ประกัน}
                  onChange={(e) => onBailChange('ประเทศหนังสือเดินทางผู้ประกัน', e.target.value)}
                />
              </label>
              <label className="field">
                <span>เลขที่หนังสือเดินทางผู้ประกัน</span>
                <input
                  type="text"
                  value={bail.เลขหนังสือเดินทางผู้ประกัน}
                  onChange={(e) => onBailChange('เลขหนังสือเดินทางผู้ประกัน', e.target.value)}
                />
              </label>
            </div>
          )}

          <div className="grid-3">
            <label className="field">
              <span>อาชีพผู้ประกัน</span>
              <input
                type="text"
                placeholder="เช่น นักเรียน / ธุรกิจส่วนตัว"
                value={bail.อาชีพผู้ประกัน}
                onChange={(e) => onBailChange('อาชีพผู้ประกัน', e.target.value)}
              />
            </label>
            <label className="field">
              <span>โทรศัพท์ติดต่อผู้ประกัน</span>
              <input
                type="text"
                placeholder="เช่น +919209171940"
                value={bail.โทรศัพท์ผู้ประกัน}
                onChange={(e) => onBailChange('โทรศัพท์ผู้ประกัน', e.target.value)}
              />
            </label>
            <label className="field">
              <span>เงินสดหลักประกัน ข้อ 3.1 (บาท)</span>
              <input
                type="text"
                placeholder="เช่น 120000"
                value={bail.จำนวนเงินประกัน}
                onChange={(e) => onBailChange('จำนวนเงินประกัน', e.target.value)}
              />
              {numberToThaiBahtText(bail.จำนวนเงินประกัน) && (
                <small className="baht-words-hint">
                  ({numberToThaiBahtText(bail.จำนวนเงินประกัน)})
                </small>
              )}
            </label>
            <label className="field span-2">
              <span>ที่อยู่ในไทย / โรงแรมที่พัก</span>
              <input
                type="text"
                placeholder="เช่น เลขที่ 1 ถนนข้าวสาร แขวงตลาดยอด เขตพระนคร กรุงเทพมหานคร"
                value={bail.ที่อยู่ผู้ประกัน}
                onChange={(e) => onBailChange('ที่อยู่ผู้ประกัน', e.target.value)}
              />
            </label>
            <label className="field">
              <span>เงินปรับกรณีผิดสัญญา ข้อ 2 (ถ้ามี)</span>
              <input
                type="text"
                placeholder="เว้นว่างได้"
                value={bail.จำนวนเงินค่าปรับ}
                onChange={(e) => onBailChange('จำนวนเงินค่าปรับ', e.target.value)}
              />
            </label>
            <label className="field span-3">
              <span>ฐานความผิด (ข้อหา)</span>
              <select
                value={OFFENSE_PRESETS.includes(bail.ข้อหา) ? bail.ข้อหา : '__custom__'}
                onChange={(e) => {
                  if (e.target.value !== '__custom__') {
                    onBailChange('ข้อหา', e.target.value);
                  }
                }}
                style={{ marginBottom: 6 }}
              >
                {OFFENSE_PRESETS.map((preset, i) => (
                  <option key={i} value={preset}>
                    {preset.slice(0, 85)}...
                  </option>
                ))}
                <option value="__custom__">กำหนดข้อความเอง</option>
              </select>
              <input
                type="text"
                value={bail.ข้อหา}
                onChange={(e) => onBailChange('ข้อหา', e.target.value)}
              />
            </label>
            <label className="field">
              <span>วันนัดส่งตัวครั้งที่ 1</span>
              <input
                type="text"
                placeholder="เช่น 26 ตุลาคม 2569"
                value={bail.วันนัดส่งตัว}
                onChange={(e) => onBailChange('วันนัดส่งตัว', e.target.value)}
              />
            </label>
            <label className="field">
              <span>เวลานัดส่งตัว</span>
              <input
                type="text"
                placeholder="เช่น 10.30 น."
                value={bail.เวลานัดส่งตัว}
                onChange={(e) => onBailChange('เวลานัดส่งตัว', e.target.value)}
              />
            </label>
            <label className="field">
              <span>สถานที่ส่งตัว</span>
              <input
                type="text"
                value={bail.สถานที่ส่งตัว}
                onChange={(e) => onBailChange('สถานที่ส่งตัว', e.target.value)}
              />
            </label>
            <label className="field">
              <span>ชื่อล่าม</span>
              <input
                type="text"
                placeholder="เช่น นางนีน่า สัจจเทพ"
                value={bail.ชื่อล่าม}
                onChange={(e) => onBailChange('ชื่อล่าม', e.target.value)}
              />
            </label>
            <label className="field">
              <span>พยานคนที่ 1</span>
              <input
                type="text"
                placeholder="ชื่อ-สกุล พยาน 1"
                value={bail.พยาน1}
                onChange={(e) => onBailChange('พยาน1', e.target.value)}
              />
            </label>
            <label className="field">
              <span>พยานคนที่ 2</span>
              <input
                type="text"
                placeholder="ชื่อ-สกุล พยาน 2"
                value={bail.พยาน2}
                onChange={(e) => onBailChange('พยาน2', e.target.value)}
              />
            </label>
            <label className="field span-2">
              <span>ตำแหน่งผู้ให้ประกัน (หน้า 3/3)</span>
              <input
                type="text"
                value={bail.ตำแหน่งผู้ให้ประกัน}
                onChange={(e) => onBailChange('ตำแหน่งผู้ให้ประกัน', e.target.value)}
              />
            </label>
          </div>
        </section>
      </div>

      {/* Right Sticky Action Sidebar */}
      <aside className="form-sidebar">
        <div className="card sticky-panel">
          <div className="progress-header">
            <span className="progress-label">กรอกข้อมูลแล้ว</span>
            <span className="progress-value">
              {filledCount} / {FIELD_KEYS.length} ช่อง
            </span>
          </div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${Math.round((filledCount / FIELD_KEYS.length) * 100)}%` }}
            />
          </div>

          <div className="action-stack">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={isGenerating}
              onClick={onGenerateDocx}
            >
              <Download size={18} />
              {isGenerating ? 'กำลังสร้างไฟล์ Word...' : 'ดาวน์โหลดบันทึกจับกุม (.docx)'}
            </button>

            <button
              type="button"
              className="btn btn-outline"
              disabled={isGenerating || !mapTemplateBuffer}
              onClick={onGenerateMapDocx}
            >
              <MapPin size={16} /> ดาวน์โหลดแผนผังจุดเกิดเหตุ (.docx)
            </button>

            <button
              type="button"
              className="btn btn-outline"
              disabled={isGenerating || !bailTemplateBuffer}
              onClick={onGenerateBailDocx}
            >
              <FileCheck2 size={16} /> ดาวน์โหลดคำขอ &amp; สัญญาประกัน (.docx)
            </button>

            <button type="button" className="btn btn-secondary" onClick={onSaveCase}>
              <Save size={16} />
              {editingCaseId ? 'อัปเดตข้อมูลเข้าแฟ้มคดี' : 'บันทึกเข้าแฟ้มคดี (To-Do List)'}
            </button>

            <button
              type="button"
              className="btn btn-outline"
              onClick={() => onOpenPreview('arrest')}
            >
              <Eye size={16} /> ดูตัวอย่างเอกสารเต็มจอ (Preview)
            </button>

            <button
              type="button"
              className={`btn ${showLivePreview ? 'btn-secondary' : 'btn-outline'}`}
              onClick={() => setShowLivePreview((prev) => !prev)}
            >
              <Columns2 size={16} />
              {showLivePreview ? 'ปิด Live Preview ข้างฟอร์ม' : 'เปิด Live Preview ข้างฟอร์ม'}
            </button>
          </div>

          <hr className="divider" />

          <div className="quick-tools">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onFillSampleData}>
              <Sparkles size={14} /> ใส่ข้อมูลตัวอย่าง
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onResetForm}>
              <RotateCcw size={14} /> ล้างฟอร์มใหม่
            </button>
          </div>

          <hr className="divider" />

          <div className="template-box">
            <div className="template-box-title">
              <FileText size={15} /> ไฟล์แม่แบบ Word (.docx)
            </div>
            <div className="template-name" title={templateName}>
              {templateName}
            </div>
            <div className="template-meta">
              ตรวจพบตัวแปร <strong>{templatePlaceholders.length}</strong> ช่อง • ทีมจับกุม{' '}
              <strong>{officers.length}</strong> คน
            </div>
            <div className="template-actions">
              <button
                type="button"
                className="btn btn-outline btn-xs"
                onClick={() => templateInputRef.current?.click()}
              >
                <Upload size={13} /> เปลี่ยนแม่แบบ .docx
              </button>
              {templateName !== 'แม่แบบบันทึกจับกุม_ไม่ระงับคดี_ส่งพนักงานสอบสวน.docx' && (
                <button type="button" className="btn btn-ghost btn-xs" onClick={onResetTemplate}>
                  ใช้ค่าเริ่มต้น
                </button>
              )}
              <input
                ref={templateInputRef}
                type="file"
                accept=".docx"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadTemplate(f);
                  e.target.value = '';
                }}
              />
            </div>
          </div>
        </div>
      </aside>

      {showLivePreview && (
        <section className="live-preview-panel card">
          <div className="card-header">
            <div className="preview-kind-tabs">
              <button
                type="button"
                className={`btn btn-xs ${livePreviewKind === 'arrest' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setLivePreviewKind('arrest')}
              >
                บันทึกจับกุม
              </button>
              <button
                type="button"
                className={`btn btn-xs ${livePreviewKind === 'map' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setLivePreviewKind('map')}
              >
                แผนผังจุดเกิดเหตุ
              </button>
              <button
                type="button"
                className={`btn btn-xs ${livePreviewKind === 'bail' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setLivePreviewKind('bail')}
              >
                สัญญาประกัน
              </button>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-xs"
              onClick={() => onOpenPreview(livePreviewKind)}
            >
              ขยายเต็มจอ
            </button>
          </div>
          <div className="live-preview-scroll">
            <DocxPreviewPane
              templateKind={livePreviewKind}
              arrestTemplateBuffer={arrestTemplateBuffer}
              mapTemplateBuffer={mapTemplateBuffer}
              bailTemplateBuffer={bailTemplateBuffer}
              fields={fields}
              extraData={{
                เลขแฟ้มคดี: extra.เลขแฟ้มคดี,
                ของกลางประเภท: extra.ของกลางประเภท,
              }}
              photos={photos}
              officers={officers}
              bail={bail}
              zoom={0.75}
              fitToContainer
            />
          </div>
        </section>
      )}
    </div>
  );
};
