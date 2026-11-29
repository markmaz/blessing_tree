import { afterEach, expect, it, vi } from 'vitest';
import { getCampaignSponsorWorkspace } from './campaignSponsorWorkspaceApi';

afterEach(() => vi.unstubAllGlobals());
it('maps staff recipient demographics into sponsor gift rows', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
    campaign_id: 'c', counts: {}, filters: {}, sponsors: [{ id: 's', participation: {}, recent_interactions: [], dropoff_tokens: [], sponsored_items: [
      { id: 'i', recipient: { id: 'r', display_label: 'Child', program_recipient_id: 'BT-01', age: 8, age_unit: 'YEARS', gender: 'F' }, gift: null },
      { id: 'missing', recipient: { id: 'r2', display_label: 'Other', program_recipient_id: null }, gift: null },
    ] }],
  }), { status: 200 })));
  const data = await getCampaignSponsorWorkspace('c');
  expect(data.sponsors[0].sponsoredItems[0].recipient).toMatchObject({ age: 8, ageUnit: 'YEARS', gender: 'F' });
  expect(data.sponsors[0].sponsoredItems[1].recipient).toMatchObject({ age: null, ageUnit: null, gender: null });
});
