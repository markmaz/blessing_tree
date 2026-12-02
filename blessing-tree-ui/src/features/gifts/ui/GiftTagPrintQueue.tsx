import { useEffect, useState } from 'react';
import { CampaignStudioDrawer } from '@/features/campaigns/ui/CampaignStudioDrawer';
import { getGiftTagTemplate } from '@/features/gifts/api/giftTagTemplateApi';
import type { GiftLabelPrintJob } from '@/features/gifts/model/giftSearchTypes';
import type { GiftTagTemplate } from '@/features/gifts/model/giftTagTemplateTypes';
import { giftTagLabelSheet, labelSheetSlots } from '@/features/gifts/model/giftTagSheet';
import { GiftTagPreview } from '@/features/gifts/ui/GiftTagPreview';
import { exportGiftTagPrintJobPdf, supportsGiftTagLabelSheet } from '@/features/gifts/ui/giftTagPdf';

export function GiftTagPrintQueue({ campaignId, job, onClose }: {
  campaignId: string;
  job: GiftLabelPrintJob;
  onClose: () => void;
}) {
  const [template, setTemplate] = useState<GiftTagTemplate | null>(null);
  const [stock, setStock] = useState<'plain' | 'ol996'>('plain');
  const [startLabel, setStartLabel] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getGiftTagTemplate(campaignId).then(
      (result) => { if (active) setTemplate(result); },
      (reason) => { if (active) setError(reason instanceof Error ? reason.message : 'Unable to load the gift tag design.'); },
    );
    return () => { active = false; };
  }, [campaignId]);

  async function exportPdf() {
    if (!template || exporting) return;
    setExporting(true);
    setError(null);
    try {
      await exportGiftTagPrintJobPdf(job, template, stock === 'ol996' ? { stock, startLabel } : { stock });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to export gift tag PDF.');
    } finally {
      setExporting(false);
    }
  }

  const count = job.items.reduce((total, item) => total + Math.max(item.copies || 1, 1), 0);
  const canUseLabels = template !== null && supportsGiftTagLabelSheet(template);

  return (
    <CampaignStudioDrawer
      isOpen
      title="Gift Tag Print Queue"
      description={`${count} tag${count === 1 ? '' : 's'} ready`}
      onClose={onClose}
      width="xwide"
    >
      <div className="campaign-team-drawer__stack">
        <section className="content-card p-3" aria-label="Print job">
          <div className="d-flex flex-wrap align-items-end justify-content-between gap-3">
            <label className="form-label mb-0">
              Paper type
              <select
                className="form-select mt-1"
                value={stock}
                disabled={!template || exporting}
                onChange={(event) => {
                  setStock(event.target.value === 'ol996' ? 'ol996' : 'plain');
                  setStartLabel(1);
                }}
              >
                <option value="plain">Plain paper (US Letter)</option>
                <option value="ol996" disabled={!canUseLabels}>{giftTagLabelSheet.name} (3 x 2 in)</option>
              </select>
            </label>
            <button type="button" className="btn btn-secondary" disabled={!template || exporting || count === 0} onClick={() => void exportPdf()}>
              <i className="bi bi-printer me-2" aria-hidden="true" />
              {exporting ? 'Exporting...' : 'Export PDF'}
            </button>
          </div>
          {!template && !error ? <p className="mt-2 mb-0" role="status">Loading tag design...</p> : null}
          {template && !canUseLabels ? <p className="mt-2 mb-0">OL996 sheets require a 3 x 2 inch tag design.</p> : null}
          {stock === 'ol996' ? (
            <fieldset className="mt-3" disabled={exporting} aria-describedby="gift-tag-sheet-print-note">
              <legend className="fs-6 fw-semibold">Start on label</legend>
              <div className="d-grid gap-2" style={{ gridTemplateColumns: 'repeat(2, 4rem)' }}>
                {Array.from({ length: labelSheetSlots }, (_, i) => i + 1).map((slot) => (
                  <div key={slot}>
                    <input
                      type="radio" className="btn-check" name="gift-tag-start-label"
                      id={`gift-tag-slot-${slot}`} value={slot} checked={startLabel === slot}
                      onChange={() => setStartLabel(slot)}
                    />
                    <label className="btn btn-outline-secondary w-100" htmlFor={`gift-tag-slot-${slot}`}>
                      {slot}
                    </label>
                  </div>
                ))}
              </div>
              <p id="gift-tag-sheet-print-note" className="mt-2 mb-0">
                Labels before this position stay blank on the first sheet only. Print at Actual size (100%).
              </p>
            </fieldset>
          ) : null}
          {error ? <p className="alert alert-danger mt-3 mb-0" role="alert">{error}</p> : null}
        </section>
        <div className="row g-3">
          {job.items.map((item) => (
            <div key={item.id} className="col-12 col-md-6 col-xl-4">
              <GiftTagPreview item={item} />
            </div>
          ))}
        </div>
      </div>
    </CampaignStudioDrawer>
  );
}
