import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { CampaignStudioTemplateWorkspace } from './CampaignStudioTemplateWorkspace';
import type { CommunicationTemplateDraft } from '../model/campaignCommunicationTemplateBuilder';
vi.mock('./EmailAiDraftDialog', () => ({ EmailAiDraftDialog: ({ onApply }: { onApply: (draft: unknown, mode: string) => void }) => <>
  <button onClick={() => onApply({ subject: 'New subject', blocks: [{ id: 'new', type: 'text', content: 'New content' }] }, 'append')}>Append draft</button>
  <button onClick={() => onApply({ subject: 'New subject', blocks: [{ id: 'new', type: 'text', content: 'New content' }] }, 'replace')}>Replace draft</button>
</> }));
afterEach(cleanup);
it.each(['append', 'replace'])('applies %s only to editor state and preserves template metadata', mode => {
  const draft: CommunicationTemplateDraft = { name: 'Thanks', templateKey: 'thanks', audience: 'SPONSOR', isActive: true, subjectTemplate: 'Original', bodyBlocks: [{ id: 'old', type: 'image', src: 'https://example.test/image.png', altText: 'Logo', caption: '' }] };
  const change = vi.fn(), save = vi.fn();
  render(<MemoryRouter initialEntries={['/campaigns/c']}><Routes><Route path="/campaigns/:campaignId" element={<CampaignStudioTemplateWorkspace draft={draft} audienceCatalog={[]} activeTab="metadata" isSaving={false} isExisting canEdit onChangeDraft={change} onSave={save} onChangeTab={vi.fn()} onInsertMergeField={vi.fn()} onFocusTarget={vi.fn()} />} /></Routes></MemoryRouter>);
  fireEvent.click(screen.getByText('Draft with AI'));
  fireEvent.click(screen.getByText(mode === 'append' ? 'Append draft' : 'Replace draft'));
  const updated = change.mock.calls[0][0](draft);
  expect(updated.subjectTemplate).toBe(mode === 'append' ? 'Original' : 'New subject');
  expect(updated.bodyBlocks).toHaveLength(mode === 'append' ? 2 : 1);
  expect(updated.name).toBe(draft.name);
  expect(updated.audience).toBe(draft.audience);
  expect(updated.templateKey).toBe(draft.templateKey);
  expect(save).not.toHaveBeenCalled();
});
