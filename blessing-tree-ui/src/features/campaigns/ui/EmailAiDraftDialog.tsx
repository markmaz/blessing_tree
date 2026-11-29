import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { generateEmailAiDraft, type EmailAiDraft } from '@/features/campaigns/api/emailAiDraftApi';
import type { CommunicationTemplateDraft } from '@/features/campaigns/model/campaignCommunicationTemplateBuilder';
import { getCommunicationAudienceLabel } from '@/features/campaigns/model/campaignStudioCommunicationsPresentation';
import { CampaignStudioTemplatePreviewPanel } from './CampaignStudioTemplatePreviewPanel';

interface Props {
  campaignId: string;
  draft: CommunicationTemplateDraft;
  onClose: () => void;
  onApply: (generated: EmailAiDraft, mode: 'replace' | 'append') => void;
}

export function EmailAiDraftDialog({ campaignId, draft, onClose, onApply }: Props) {
  const [prompt, setPrompt] = useState('');
  const [tone, setTone] = useState('Friendly');
  const [mode, setMode] = useState<'replace' | 'append'>('replace');
  const [result, setResult] = useState<EmailAiDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const requestId = useRef(0);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.querySelector('textarea')?.focus();
    return () => { requestId.current += 1; previous?.focus(); };
  }, []);

  async function generate() {
    if (!prompt.trim() || busy) return;
    const id = ++requestId.current;
    setBusy(true); setError(null); setResult(null);
    try {
      const generated = await generateEmailAiDraft(campaignId, prompt, tone, draft);
      if (requestId.current === id) setResult(generated);
    } catch (err) {
      if (requestId.current === id) setError(err instanceof Error ? err.message : 'Unable to generate a draft. Please try again.');
    } finally { if (requestId.current === id) setBusy(false); }
  }

  return createPortal(
    <div className="confirmation-modal__backdrop" onClick={onClose}>
      <div ref={panel} className="confirmation-modal" role="dialog" aria-modal="true" aria-labelledby="email-ai-draft-title"
        style={{ width: 'min(960px, calc(100vw - 32px))', maxWidth: 960, maxHeight: '90vh', overflowY: 'auto' }}
        onClick={e => e.stopPropagation()} onKeyDown={e => {
          if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
          if (e.key === 'Tab') {
            const elements = panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), textarea:not(:disabled), select:not(:disabled), input:not(:disabled)');
            if (!elements?.length) return;
            const first = elements[0], last = elements[elements.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
          }
        }}>
        <div className="confirmation-modal__header">
          <div><h2 id="email-ai-draft-title" className="h4">Draft with AI</h2>
            <p className="text-muted mb-0">Describe your message. Review the draft before applying it. Nothing is saved or sent.</p>
            <p className="text-muted mb-0 small">Your instructions and current template text are shared with the configured AI service.</p></div>
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onClose}><i className="bi bi-x-lg me-1" aria-hidden="true" />Close</button>
        </div>
        <div className="p-3 d-grid gap-3">
          <p className="mb-0"><strong>Audience:</strong> {getCommunicationAudienceLabel(draft.audience, [])}</p>
          <label className="form-label mb-0">What do you want to convey in this email?
            <textarea className="form-control mt-1" rows={4} maxLength={4000} value={prompt} disabled={busy}
              placeholder="Thank sponsors, list their gifts, and explain when and where to drop them off."
              onChange={e => { setPrompt(e.target.value); setResult(null); }} />
          </label>
          <label className="form-label mb-0">Tone
            <select className="form-select mt-1" value={tone} disabled={busy} onChange={e => { setTone(e.target.value); setResult(null); }}>
              <option>Friendly</option><option>Brief</option><option>Formal</option>
            </select>
          </label>
          {error && <div role="alert" className="alert alert-danger mb-0">{error}</div>}
          {busy && <p role="status">Creating your draft...</p>}
          {result && <>
            <div role="status" className="alert alert-warning mb-0"><strong>Before using this draft</strong>
              <ul className="mb-0">{result.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
            </div>
            <CampaignStudioTemplatePreviewPanel subjectTemplate={result.subject} blocks={result.blocks} />
            <fieldset><legend className="h6">How should this draft be applied?</legend>
              <label className="d-block mb-2"><input type="radio" name="ai-apply-mode" checked={mode === 'replace'} onChange={() => setMode('replace')} /> Replace current subject and all content blocks, including images.</label>
              <label className="d-block"><input type="radio" name="ai-apply-mode" checked={mode === 'append'} onChange={() => setMode('append')} /> Add below current content and keep the current subject.</label>
            </fieldset>
          </>}
        </div>
        <div className="confirmation-modal__footer d-flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}><i className="bi bi-x-circle me-1" aria-hidden="true" />Cancel</button>
          <button type="button" className="btn btn-outline-secondary" disabled={busy || !prompt.trim()} onClick={() => void generate()}>
            <i className="bi bi-stars me-1" aria-hidden="true" />{busy ? 'Generating...' : result ? 'Try Again' : 'Generate Draft'}
          </button>
          {result && <button type="button" className="btn btn-secondary" onClick={() => onApply(result, mode)}>
            <i className="bi bi-check2 me-1" aria-hidden="true" />Use This Draft
          </button>}
        </div>
      </div>
    </div>, document.body
  );
}
