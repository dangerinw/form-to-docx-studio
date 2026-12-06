import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { TODO_STEPS } from '../data/todoChecklist';
import type { CaseExtraInfo, CaseRecord } from '../types/case';
import { exportCasesToExcel } from '../utils/excelHelper';

interface TodoTrackerViewProps {
  cases: CaseRecord[];
  activeCaseId: string | null;
  onSelectCase: (id: string) => void;
  onCreateNewCase: () => void;
  onDeleteCase: (id: string) => void;
  onLoadCaseIntoForm: (record: CaseRecord) => void;
  onPreviewCaseDocx: (record: CaseRecord) => void;
  onExportCaseDocx: (record: CaseRecord) => void;
  onToggleSubtask: (caseId: string, stepNo: string, subIdx: number) => void;
  onEditSubtaskLabel: (caseId: string, stepNo: string, subIdx: number, newLabel: string) => void;
  onAddSubtask: (caseId: string, stepNo: string, label: string) => void;
  onRemoveSubtask: (caseId: string, stepNo: string, subIdx: number) => void;
  onUpdateStepNote: (caseId: string, stepNo: string, note: string) => void;
  onAddCustomStep: (caseId: string) => void;
  onUpdateCustomStep: (
    caseId: string,
    customId: string,
    patch: { stepNo?: string; process?: string; note?: string }
  ) => void;
  onToggleCustomStepItem: (caseId: string, customId: string, itemIdx: number) => void;
  onEditCustomStepItem: (caseId: string, customId: string, itemIdx: number, label: string) => void;
  onAddCustomStepItem: (caseId: string, customId: string) => void;
  onRemoveCustomStep: (caseId: string, customId: string) => void;
  onUpdateCaseExtra: <K extends keyof CaseExtraInfo>(
    caseId: string,
    key: K,
    value: CaseExtraInfo[K]
  ) => void;
}

export const TodoTrackerView: React.FC<TodoTrackerViewProps> = ({
  cases,
  activeCaseId,
  onSelectCase,
  onCreateNewCase,
  onDeleteCase,
  onLoadCaseIntoForm,
  onPreviewCaseDocx,
  onExportCaseDocx,
  onToggleSubtask,
  onEditSubtaskLabel,
  onAddSubtask,
  onRemoveSubtask,
  onUpdateStepNote,
  onAddCustomStep,
  onUpdateCustomStep,
  onToggleCustomStepItem,
  onEditCustomStepItem,
  onAddCustomStepItem,
  onRemoveCustomStep,
  onUpdateCaseExtra,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingSubtask, setEditingSubtask] = useState<{
    stepNo: string;
    subIdx: number;
    text: string;
  } | null>(null);
  const [addingToStep, setAddingToStep] = useState<{ stepNo: string; text: string } | null>(null);

  const filteredCases = cases.filter((c) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      c.fields.ชื่อผู้ต้องหา.toLowerCase().includes(q) ||
      c.extra.เลขแฟ้มคดี.toLowerCase().includes(q) ||
      c.fields.เลขหนังสือเดินทาง.toLowerCase().includes(q)
    );
  });

  const activeCase = cases.find((c) => c.id === activeCaseId) ?? filteredCases[0] ?? null;

  const getProgress = (record: CaseRecord) => {
    let total = 0;
    let done = 0;
    for (const step of TODO_STEPS) {
      const state = record.todos[step.stepNo];
      const count = state ? state.subtasks.length : step.subtasks.length;
      total += count;
      if (state) {
        done += state.subtasks.filter(Boolean).length;
      }
    }
    for (const cs of record.customTodoSteps ?? []) {
      total += cs.items.length;
      done += cs.items.filter((it) => it.done).length;
    }
    return { done, total, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
  };

  return (
    <div className="tracker-layout">
      {/* Left Sidebar: Case List */}
      <aside className="tracker-sidebar card no-print">
        <div className="card-header">
          <div className="card-title-group">
            <FolderOpen size={18} className="icon-accent" />
            <h2>แฟ้มคดี ({cases.length})</h2>
          </div>
          <button type="button" className="btn btn-primary btn-xs" onClick={onCreateNewCase}>
            <Plus size={14} /> คดีใหม่
          </button>
        </div>

        <div className="search-box">
          <Search size={15} />
          <input
            type="text"
            placeholder="ค้นหาชื่อ / เลขแฟ้ม / Passport"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {cases.length > 0 && (
          <button
            type="button"
            className="btn btn-outline btn-xs full-width"
            style={{ marginBottom: 10 }}
            onClick={() => exportCasesToExcel(cases)}
          >
            <FileSpreadsheet size={14} /> ส่งออกทะเบียนคุมคดี (.xlsx)
          </button>
        )}

        <div className="case-list">
          {filteredCases.length === 0 ? (
            <div className="empty-state-sm">
              ยังไม่มีแฟ้มคดีที่บันทึกไว้ กดปุ่ม &ldquo;บันทึกเข้าแฟ้มคดี&rdquo; จากหน้าฟอร์ม หรือ &ldquo;คดีใหม่&rdquo;
            </div>
          ) : (
            filteredCases.map((item) => {
              const prog = getProgress(item);
              const isSelected = activeCase?.id === item.id;
              return (
                <div
                  key={item.id}
                  className={`case-item ${isSelected ? 'case-item-active' : ''}`}
                  onClick={() => onSelectCase(item.id)}
                >
                  <div className="case-item-top">
                    <span className="case-item-name">
                      {item.fields.ชื่อผู้ต้องหา || 'ไม่ระบุชื่อผู้ต้องหา'}
                    </span>
                    <span className="badge badge-info">{prog.pct}%</span>
                  </div>
                  <div className="case-item-sub">
                    {item.extra.เลขแฟ้มคดี ? `แฟ้ม: ${item.extra.เลขแฟ้มคดี}` : 'ยังไม่ระบุเลขแฟ้ม'} •{' '}
                    {item.fields.วันที่ || 'ไม่ระบุวันที่'}
                  </div>
                  <div className="mini-progress">
                    <div className="mini-progress-fill" style={{ width: `${prog.pct}%` }} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Main Content: 16-Step + Custom To-Do List */}
      <div className="tracker-main">
        {!activeCase ? (
          <div className="card empty-state">
            <FolderOpen size={40} />
            <h3>ยังไม่ได้เลือกแฟ้มคดี</h3>
            <p>กรอกข้อมูลในแท็บฟอร์มแล้วกดบันทึก หรือกดปุ่ม &ldquo;คดีใหม่&rdquo; เพื่อเริ่มติดตามงาน 16 ขั้นตอน</p>
          </div>
        ) : (
          <>
            {/* Case Header & Printable Top Form */}
            <section className="card">
              <div className="card-header no-print">
                <div className="card-title-group">
                  <CheckCircle2 size={20} className="icon-accent" />
                  <div>
                    <h2>
                      To do List: {activeCase.fields.ชื่อผู้ต้องหา || 'ไม่ระบุชื่อผู้ต้องหา'}
                    </h2>
                    <p className="muted-sm">
                      ความคืบหน้า {getProgress(activeCase).done} จาก {getProgress(activeCase).total} รายการย่อย
                    </p>
                  </div>
                </div>
                <div className="btn-row">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onLoadCaseIntoForm(activeCase)}
                  >
                    แก้ไขข้อมูลในฟอร์ม
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onPreviewCaseDocx(activeCase)}
                  >
                    <Eye size={14} /> Preview
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onExportCaseDocx(activeCase)}
                  >
                    <FileText size={14} /> ออกบันทึกจับกุม .docx
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => window.print()}
                  >
                    <Printer size={14} /> พิมพ์ To-Do (A4)
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => {
                      if (window.confirm('ต้องการลบแฟ้มคดีนี้ใช่หรือไม่?')) {
                        onDeleteCase(activeCase.id);
                      }
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="print-only-header">
                <h3>แบบตรวจสอบรายการดำเนินการคดี (To do List)</h3>
              </div>

              <div className="todo-meta-grid">
                <label className="field">
                  <span>ประเภทกรณีจับกุม</span>
                  <select
                    value={activeCase.extra.ทิศทาง}
                    onChange={(e) =>
                      onUpdateCaseExtra(
                        activeCase.id,
                        'ทิศทาง',
                        e.target.value as CaseExtraInfo['ทิศทาง']
                      )
                    }
                  >
                    <option value="ขาเข้า (ช่องเขียว)">☐ กรณีจับกุมขาเข้า (ช่องเขียว)</option>
                    <option value="ขาออก">☐ กรณีจับกุมขาออก</option>
                  </select>
                </label>
                <label className="field">
                  <span>วันที่จับกุม</span>
                  <input type="text" readOnly value={activeCase.fields.วันที่ || '-'} />
                </label>
                <label className="field">
                  <span>แฟ้มคดีที่</span>
                  <input
                    type="text"
                    placeholder="ระบุเลขแฟ้มคดี"
                    value={activeCase.extra.เลขแฟ้มคดี}
                    onChange={(e) => onUpdateCaseExtra(activeCase.id, 'เลขแฟ้มคดี', e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>บ/ช คลังฯ ที่</span>
                  <input
                    type="text"
                    placeholder="ระบุเลขบัญชีคลังฯ"
                    value={activeCase.extra.บัญชีคลังที่}
                    onChange={(e) =>
                      onUpdateCaseExtra(activeCase.id, 'บัญชีคลังที่', e.target.value)
                    }
                  />
                </label>
                <label className="field">
                  <span>ของกลางประเภท</span>
                  <input
                    type="text"
                    placeholder="เช่น ช่อดอกกัญชา"
                    value={activeCase.extra.ของกลางประเภท}
                    onChange={(e) =>
                      onUpdateCaseExtra(activeCase.id, 'ของกลางประเภท', e.target.value)
                    }
                  />
                </label>
                <label className="field">
                  <span>ราคาประเมิน (บาท)</span>
                  <input
                    type="text"
                    placeholder="เช่น 50,000"
                    value={activeCase.extra.ราคาประเมิน}
                    onChange={(e) =>
                      onUpdateCaseExtra(activeCase.id, 'ราคาประเมิน', e.target.value)
                    }
                  />
                </label>
                <label className="field">
                  <span>พิกัดสินค้า</span>
                  <input
                    type="text"
                    placeholder="เช่น 1211.90"
                    value={activeCase.extra.พิกัดสินค้า}
                    onChange={(e) =>
                      onUpdateCaseExtra(activeCase.id, 'พิกัดสินค้า', e.target.value)
                    }
                  />
                </label>
                <label className="field">
                  <span>สายลับ / ชี้สิทธิ์</span>
                  <div className="inline-selects">
                    <select
                      value={activeCase.extra.สถานะสาย}
                      onChange={(e) =>
                        onUpdateCaseExtra(
                          activeCase.id,
                          'สถานะสาย',
                          e.target.value as CaseExtraInfo['สถานะสาย']
                        )
                      }
                    >
                      <option value="ไม่มีสาย">ไม่มีสาย</option>
                      <option value="มีสาย">มีสาย</option>
                    </select>
                    <select
                      value={activeCase.extra.สถานะชี้สิทธิ์}
                      onChange={(e) =>
                        onUpdateCaseExtra(
                          activeCase.id,
                          'สถานะชี้สิทธิ์',
                          e.target.value as CaseExtraInfo['สถานะชี้สิทธิ์']
                        )
                      }
                    >
                      <option value="ไม่ต้องชี้สิทธิ์">ไม่ต้องชี้สิทธิ์</option>
                      <option value="ต้องชี้สิทธิ์">ต้องชี้สิทธิ์</option>
                    </select>
                  </div>
                </label>
              </div>
            </section>

            {/* 16-Step Checklist Table + Editable / Custom Items */}
            <section className="card">
              <div className="table-scroll">
                <table className="todo-table">
                  <thead>
                    <tr>
                      <th style={{ width: 65 }}>ลำดับ</th>
                      <th style={{ width: 220 }}>กระบวนการ</th>
                      <th>สิ่งที่ต้องทำ (กดแก้ไข/เพิ่มกล่อง ☐ เองได้)</th>
                      <th style={{ width: 220 }}>หมายเหตุ / ผลดำเนินการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TODO_STEPS.map((step) => {
                      const state = activeCase.todos[step.stepNo] ?? {
                        subtasks: step.subtasks.map(() => false),
                        note: '',
                      };
                      const labels = state.customLabels ?? step.subtasks;
                      const allDone = state.subtasks.length > 0 && state.subtasks.every(Boolean);

                      return (
                        <tr key={step.stepNo} className={allDone ? 'row-done' : ''}>
                          <td className="step-no">{step.stepNo}</td>
                          <td>
                            <div className="step-process">{step.process}</div>
                            {step.requiresEOffice && (
                              <span className="badge badge-eoffice">ต้องสร้าง e-office</span>
                            )}
                            {step.remark && !step.requiresEOffice && (
                              <div className="step-remark-hint">{step.remark}</div>
                            )}
                          </td>
                          <td>
                            <div className="subtask-list">
                              {labels.map((label, subIdx) => {
                                const isEditingThis =
                                  editingSubtask?.stepNo === step.stepNo &&
                                  editingSubtask.subIdx === subIdx;

                                return (
                                  <div key={subIdx} className="subtask-row-editable">
                                    {isEditingThis ? (
                                      <div className="subtask-edit-box no-print">
                                        <input
                                          type="text"
                                          value={editingSubtask.text}
                                          autoFocus
                                          onChange={(e) =>
                                            setEditingSubtask({
                                              ...editingSubtask,
                                              text: e.target.value,
                                            })
                                          }
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter' && editingSubtask.text.trim()) {
                                              onEditSubtaskLabel(
                                                activeCase.id,
                                                step.stepNo,
                                                subIdx,
                                                editingSubtask.text.trim()
                                              );
                                              setEditingSubtask(null);
                                            }
                                          }}
                                        />
                                        <button
                                          type="button"
                                          className="btn btn-primary btn-xs"
                                          onClick={() => {
                                            if (editingSubtask.text.trim()) {
                                              onEditSubtaskLabel(
                                                activeCase.id,
                                                step.stepNo,
                                                subIdx,
                                                editingSubtask.text.trim()
                                              );
                                            }
                                            setEditingSubtask(null);
                                          }}
                                        >
                                          <Check size={12} />
                                        </button>
                                        <button
                                          type="button"
                                          className="btn btn-ghost btn-xs"
                                          onClick={() => setEditingSubtask(null)}
                                        >
                                          <X size={12} />
                                        </button>
                                      </div>
                                    ) : (
                                      <>
                                        <label className="subtask-item">
                                          <input
                                            type="checkbox"
                                            checked={Boolean(state.subtasks[subIdx])}
                                            onChange={() =>
                                              onToggleSubtask(activeCase.id, step.stepNo, subIdx)
                                            }
                                          />
                                          <span className={state.subtasks[subIdx] ? 'text-strike' : ''}>
                                            {label}
                                          </span>
                                        </label>
                                        <div className="subtask-actions no-print">
                                          <button
                                            type="button"
                                            className="icon-btn"
                                            title="แก้ไขข้อความ"
                                            onClick={() =>
                                              setEditingSubtask({
                                                stepNo: step.stepNo,
                                                subIdx,
                                                text: label,
                                              })
                                            }
                                          >
                                            <Pencil size={12} />
                                          </button>
                                          {labels.length > 1 && (
                                            <button
                                              type="button"
                                              className="icon-btn icon-btn-danger"
                                              title="ลบช่องนี้"
                                              onClick={() =>
                                                onRemoveSubtask(activeCase.id, step.stepNo, subIdx)
                                              }
                                            >
                                              <Trash2 size={12} />
                                            </button>
                                          )}
                                        </div>
                                      </>
                                    )}
                                  </div>
                                );
                              })}

                              {addingToStep?.stepNo === step.stepNo ? (
                                <div className="subtask-edit-box no-print">
                                  <input
                                    type="text"
                                    placeholder="พิมพ์ข้อความรายการใหม่..."
                                    value={addingToStep.text}
                                    autoFocus
                                    onChange={(e) =>
                                      setAddingToStep({ ...addingToStep, text: e.target.value })
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' && addingToStep.text.trim()) {
                                        onAddSubtask(
                                          activeCase.id,
                                          step.stepNo,
                                          addingToStep.text.trim()
                                        );
                                        setAddingToStep(null);
                                      }
                                    }}
                                  />
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-xs"
                                    onClick={() => {
                                      if (addingToStep.text.trim()) {
                                        onAddSubtask(
                                          activeCase.id,
                                          step.stepNo,
                                          addingToStep.text.trim()
                                        );
                                      }
                                      setAddingToStep(null);
                                    }}
                                  >
                                    เพิ่ม
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-xs"
                                    onClick={() => setAddingToStep(null)}
                                  >
                                    <X size={12} />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-xs add-subtask-btn no-print"
                                  onClick={() => setAddingToStep({ stepNo: step.stepNo, text: '' })}
                                >
                                  <Plus size={12} /> เพิ่มช่อง ☐
                                </button>
                              )}

                              {step.links && (
                                <div className="step-links no-print">
                                  {step.links.map((lk) => (
                                    <a
                                      key={lk.url}
                                      href={lk.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="ext-link"
                                    >
                                      {lk.label} <ExternalLink size={11} />
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>
                          <td>
                            <input
                              type="text"
                              className="note-input"
                              placeholder="บันทึกเพิ่มเติม..."
                              value={state.note}
                              onChange={(e) =>
                                onUpdateStepNote(activeCase.id, step.stepNo, e.target.value)
                              }
                            />
                          </td>
                        </tr>
                      );
                    })}

                    {/* Custom User-Added Rows */}
                    {(activeCase.customTodoSteps ?? []).map((cs) => {
                      const allDone = cs.items.length > 0 && cs.items.every((it) => it.done);
                      return (
                        <tr key={cs.id} className={allDone ? 'row-done' : ''}>
                          <td className="step-no">
                            <input
                              type="text"
                              className="custom-step-no-input"
                              value={cs.stepNo}
                              onChange={(e) =>
                                onUpdateCustomStep(activeCase.id, cs.id, {
                                  stepNo: e.target.value,
                                })
                              }
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="note-input"
                              placeholder="ชื่อขั้นตอน/กระบวนการ..."
                              value={cs.process}
                              onChange={(e) =>
                                onUpdateCustomStep(activeCase.id, cs.id, {
                                  process: e.target.value,
                                })
                              }
                            />
                          </td>
                          <td>
                            <div className="subtask-list">
                              {cs.items.map((item, idx) => (
                                <div key={idx} className="subtask-row-editable">
                                  <input
                                    type="checkbox"
                                    checked={item.done}
                                    onChange={() =>
                                      onToggleCustomStepItem(activeCase.id, cs.id, idx)
                                    }
                                    style={{ width: 15, height: 15 }}
                                  />
                                  <input
                                    type="text"
                                    className="note-input"
                                    placeholder="ข้อความรายการ..."
                                    value={item.label}
                                    onChange={(e) =>
                                      onEditCustomStepItem(activeCase.id, cs.id, idx, e.target.value)
                                    }
                                  />
                                </div>
                              ))}
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs add-subtask-btn no-print"
                                onClick={() => onAddCustomStepItem(activeCase.id, cs.id)}
                              >
                                <Plus size={12} /> เพิ่มช่อง ☐
                              </button>
                            </div>
                          </td>
                          <td>
                            <div className="custom-note-cell">
                              <input
                                type="text"
                                className="note-input"
                                placeholder="หมายเหตุ..."
                                value={cs.note}
                                onChange={(e) =>
                                  onUpdateCustomStep(activeCase.id, cs.id, {
                                    note: e.target.value,
                                  })
                                }
                              />
                              <button
                                type="button"
                                className="icon-btn icon-btn-danger no-print"
                                title="ลบแถวนี้"
                                onClick={() => onRemoveCustomStep(activeCase.id, cs.id)}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="no-print" style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onAddCustomStep(activeCase.id)}
                >
                  <Plus size={14} /> เพิ่มขั้นตอน / แถวใหม่ใน To-Do List
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
};
