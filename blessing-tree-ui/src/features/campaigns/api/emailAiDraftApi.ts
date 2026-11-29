import { apiFetchJson } from '@/shared/api/client';
import type { CommunicationTemplateBlock, CommunicationTemplateDraft } from '@/features/campaigns/model/campaignCommunicationTemplateBuilder';

export interface EmailAiDraft {
  subject: string;
  blocks: CommunicationTemplateBlock[];
  warnings: string[];
}

export function generateEmailAiDraft(campaignId: string, prompt: string, tone: string, draft: CommunicationTemplateDraft): Promise<EmailAiDraft> {
  return apiFetchJson(`/api/v1/campaigns/${campaignId}/communications/templates/ai-draft`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt, tone, audience: draft.audience,
      current_content: { subject: draft.subjectTemplate, blocks: draft.bodyBlocks.filter(b => b.type !== 'image') } }),
  });
}
