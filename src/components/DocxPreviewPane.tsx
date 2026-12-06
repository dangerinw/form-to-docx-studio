import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { renderAsync } from 'docx-preview';
import type { ArrestOfficer, BailInfo, CaseFields, EvidencePhotos } from '../types/case';
import {
  renderArrestDocxBlob,
  renderBailDocxBlob,
  renderMapDocxBlob,
} from '../utils/docxGenerator';

export type PreviewDocKind = 'arrest' | 'map' | 'bail';

interface DocxPreviewPaneProps {
  templateKind?: PreviewDocKind;
  arrestTemplateBuffer: ArrayBuffer | null;
  mapTemplateBuffer: ArrayBuffer | null;
  bailTemplateBuffer: ArrayBuffer | null;
  fields: CaseFields;
  extraData?: Record<string, string>;
  photos?: EvidencePhotos;
  officers?: ArrestOfficer[];
  bail?: BailInfo;
  zoom?: number;
  fitToContainer?: boolean;
}

export const DocxPreviewPane: React.FC<DocxPreviewPaneProps> = ({
  templateKind = 'arrest',
  arrestTemplateBuffer,
  mapTemplateBuffer,
  bailTemplateBuffer,
  fields,
  extraData = {},
  photos,
  officers = [],
  bail,
  zoom = 0.72,
  fitToContainer = false,
}) => {
  const outerRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [renderVersion, setRenderVersion] = useState(0);

  const activeBuffer =
    templateKind === 'map'
      ? mapTemplateBuffer
      : templateKind === 'bail'
        ? bailTemplateBuffer
        : arrestTemplateBuffer;
  const fieldsKey = JSON.stringify(fields);
  const extraKey = JSON.stringify(extraData);
  const officersKey = JSON.stringify(officers);
  const bailKey = JSON.stringify(bail ?? null);
  const photosKey = `${photos?.scalePhoto ?? ''}|${photos?.xrayPhoto ?? ''}|${photos?.scenePhoto ?? ''}|${photos?.custodyPhoto ?? ''}|${photos?.bagPhoto ?? ''}`;

  useEffect(() => {
    if (!outerRef.current) return;
    const updateW = () => {
      if (outerRef.current) {
        setContainerWidth(outerRef.current.clientWidth);
      }
    };
    updateW();
    const ro = new ResizeObserver(updateW);
    ro.observe(outerRef.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!activeBuffer || !containerRef.current) return;
    let cancelled = false;
    let waitTimer: number | undefined;
    let activeStaging: HTMLDivElement | null = null;

    const timer = window.setTimeout(async () => {
      if (!containerRef.current || cancelled) return;
      setIsRendering(true);
      setErrorMsg('');

      const staging = document.createElement('div');
      staging.className = 'docx-preview-host';
      staging.style.position = 'fixed';
      staging.style.left = '-99999px';
      staging.style.top = '0';
      staging.style.width = 'max-content';
      staging.style.visibility = 'hidden';
      staging.style.pointerEvents = 'none';
      document.body.appendChild(staging);
      activeStaging = staging;

      try {
        const blob =
          templateKind === 'map'
            ? await renderMapDocxBlob(activeBuffer, fields, extraData, officers)
            : templateKind === 'bail'
              ? await renderBailDocxBlob(activeBuffer, fields, bail)
              : await renderArrestDocxBlob(activeBuffer, fields, extraData, photos, officers);
        if (cancelled || !containerRef.current) return;

        await renderAsync(blob, staging, undefined, {
          inWrapper: true,
          ignoreWidth: false,
          ignoreHeight: false,
          breakPages: true,
          experimental: true,
          renderHeaders: true,
          renderFooters: true,
          useBase64URL: true,
        });
        if (cancelled || !containerRef.current) return;

        // Wait for docx-preview's internal 500ms refreshTabStops() while staging is 1:1 unscaled
        await new Promise<void>((resolve) => {
          waitTimer = window.setTimeout(resolve, 540);
        });
        if (cancelled || !containerRef.current) return;

        const w = Math.max(staging.offsetWidth, staging.scrollWidth);
        const h = Math.max(staging.offsetHeight, staging.scrollHeight);
        containerRef.current.replaceChildren(...Array.from(staging.childNodes));
        setNaturalSize({ w, h });
        setRenderVersion((v) => v + 1);
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'ไม่สามารถแสดงตัวอย่างเอกสารได้');
          setRenderVersion((v) => v + 1);
        }
      } finally {
        staging.remove();
        if (activeStaging === staging) activeStaging = null;
        if (!cancelled) setIsRendering(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (waitTimer !== undefined) window.clearTimeout(waitTimer);
      activeStaging?.remove();
    };
  }, [activeBuffer, templateKind, fieldsKey, extraKey, officersKey, bailKey, photosKey]);

  let effectiveZoom = zoom;
  if (fitToContainer && naturalSize && containerWidth > 40) {
    const fitZoom = (containerWidth - 16) / naturalSize.w;
    effectiveZoom = Math.min(zoom, Math.max(0.32, fitZoom));
  }

  useLayoutEffect(() => {
    const host = containerRef.current;
    if (!host) return;
    host.style.transform = `scale(${effectiveZoom})`;
    host.style.transformOrigin = 'top left';
    host.style.width = naturalSize ? `${naturalSize.w}px` : 'max-content';
    host.style.visibility = 'visible';
  }, [effectiveZoom, naturalSize, renderVersion]);

  if (!activeBuffer) {
    return <div className="preview-status">กำลังโหลดแม่แบบเอกสาร Word...</div>;
  }

  return (
    <div ref={outerRef} className="docx-preview-outer">
      {isRendering && <div className="preview-rendering-pill">กำลังอัปเดตตัวอย่าง...</div>}
      {errorMsg && <div className="alert alert-error">{errorMsg}</div>}
      <div
        className="docx-preview-zoom-wrap"
        style={{
          margin: '0 auto',
          width: naturalSize ? `${Math.ceil(naturalSize.w * effectiveZoom)}px` : 'max-content',
          height: naturalSize ? `${Math.ceil(naturalSize.h * effectiveZoom)}px` : 'auto',
        }}
      >
        <div ref={containerRef} className="docx-preview-host" />
      </div>
    </div>
  );
};
