import React, { useState } from 'react';
import { Download, Printer, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { ArrestOfficer, BailInfo, CaseFields, EvidencePhotos } from '../types/case';
import { DocxPreviewPane, type PreviewDocKind } from './DocxPreviewPane';

interface DocumentPreviewModalProps {
  isOpen: boolean;
  initialKind?: PreviewDocKind;
  arrestTemplateBuffer: ArrayBuffer | null;
  mapTemplateBuffer: ArrayBuffer | null;
  bailTemplateBuffer: ArrayBuffer | null;
  fields: CaseFields;
  extraData?: Record<string, string>;
  photos?: EvidencePhotos;
  officers?: ArrestOfficer[];
  bail?: BailInfo;
  onClose: () => void;
  onDownload: (kind: PreviewDocKind) => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  isOpen,
  initialKind = 'arrest',
  arrestTemplateBuffer,
  mapTemplateBuffer,
  bailTemplateBuffer,
  fields,
  extraData = {},
  photos,
  officers = [],
  bail,
  onClose,
  onDownload,
}) => {
  const [zoom, setZoom] = useState(0.82);
  const [docKind, setDocKind] = useState<PreviewDocKind>(initialKind);

  React.useEffect(() => {
    if (isOpen) setDocKind(initialKind);
  }, [isOpen, initialKind]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet modal-sheet-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header no-print">
          <div>
            <h3>ตัวอย่างเอกสาร Word จริง (Preview)</h3>
            <div className="preview-kind-tabs">
              <button
                type="button"
                className={`btn btn-xs ${docKind === 'arrest' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setDocKind('arrest')}
              >
                บันทึกการตรวจค้น - จับกุม
              </button>
              <button
                type="button"
                className={`btn btn-xs ${docKind === 'map' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setDocKind('map')}
              >
                แผนผังแสดงจุดเกิดเหตุ
              </button>
              <button
                type="button"
                className={`btn btn-xs ${docKind === 'bail' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setDocKind('bail')}
              >
                คำร้อง &amp; สัญญาประกัน
              </button>
            </div>
          </div>
          <div className="btn-row">
            <div className="zoom-controls">
              <button
                type="button"
                className="btn btn-outline btn-xs"
                onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
                title="ย่อ"
              >
                <ZoomOut size={14} />
              </button>
              <span className="zoom-label">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                className="btn btn-outline btn-xs"
                onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
                title="ขยาย"
              >
                <ZoomIn size={14} />
              </button>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}>
              <Printer size={15} /> พิมพ์
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onDownload(docKind)}
            >
              <Download size={15} /> ดาวน์โหลด .docx
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="modal-docx-scroll">
          <DocxPreviewPane
            templateKind={docKind}
            arrestTemplateBuffer={arrestTemplateBuffer}
            mapTemplateBuffer={mapTemplateBuffer}
            bailTemplateBuffer={bailTemplateBuffer}
            fields={fields}
            extraData={extraData}
            photos={photos}
            officers={officers}
            bail={bail}
            zoom={zoom}
          />
        </div>
      </div>
    </div>
  );
};
