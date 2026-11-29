import { afterEach, expect, it, vi } from 'vitest';
import { generateEmailAiDraft } from './emailAiDraftApi';

afterEach(() => vi.unstubAllGlobals());
it('sends JSON that the draft endpoint can parse and excludes image blocks', async () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ subject: 'Thanks', blocks: [], warnings: [] }), { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  await generateEmailAiDraft('campaign', 'Thank sponsors', 'Friendly', {
    templateKey: 'thanks', name: 'Thanks', audience: 'SPONSOR', subjectTemplate: 'Old', isActive: true,
    bodyBlocks: [{ id: 't', type: 'text', content: 'Hello' }, { id: 'i', type: 'image', src: 'https://example.test/logo', altText: 'Logo', caption: '' }],
  });
  const [url, options] = fetchMock.mock.calls[0];
  expect(url).toContain('/api/v1/campaigns/campaign/communications/templates/ai-draft');
  expect(options.method).toBe('POST');
  expect(options.headers.get('Content-Type')).toBe('application/json');
  expect(JSON.parse(options.body)).toEqual({ prompt: 'Thank sponsors', tone: 'Friendly', audience: 'SPONSOR', current_content: { subject: 'Old', blocks: [{ id: 't', type: 'text', content: 'Hello' }] } });
});
