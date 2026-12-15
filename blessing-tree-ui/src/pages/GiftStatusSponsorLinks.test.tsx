import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { GiftWorkflowReportPage } from './GiftWorkflowReportPage';
import { SponsorsDirectoryPage } from './SponsorsDirectoryPage';
import { getGiftWorkflowReport } from '@/features/gifts/api/giftReportApi';
import { useSponsorWorkspaceContext, type SponsorWorkspaceOutletContext } from '@/features/campaigns/model/sponsorWorkspaceContext';
import type { CampaignSponsor } from '@/features/campaigns/model/campaignSponsorWorkspaceTypes';
import type { GiftWorkflowReport } from '@/features/gifts/model/giftReportTypes';
const permissions = vi.hoisted(() => ({ capabilities: ['campaign.sponsors.view'] }));
vi.mock('@/features/campaigns/model/campaignContext', () => ({
  useCampaigns: () => ({ campaigns: [{ id: 'c', name: 'Campaign', userAccess: { capabilities: permissions.capabilities } }], selectedCampaignId: 'c', selectCampaign: vi.fn() }),
}));
vi.mock('@/features/gifts/api/giftReportApi', () => ({ getGiftWorkflowReport: vi.fn() }));
vi.mock('@/features/campaigns/model/sponsorWorkspaceContext', () => ({ useSponsorWorkspaceContext: vi.fn() }));
vi.mock('@/features/reports/ui/ReportExportActions', () => ({ ReportExportActions: () => null }));
vi.mock('@/features/campaigns/ui/CampaignSponsorDrawer', () => ({
  CampaignSponsorDrawer: ({ isOpen, sponsor, onClose }: { isOpen: boolean; sponsor: CampaignSponsor | null; onClose: () => void }) =>
    isOpen && sponsor ? <div role="dialog" aria-label={sponsor.displayName}><span>{sponsor.email}</span><button onClick={onClose}>Close sponsor</button></div> : null,
}));
const sponsor: CampaignSponsor = {
  id: 's', campaignId: 'c', sponsorshipId: 'p', displayName: 'Pat Sponsor',
  firstName: 'Pat', lastName: 'Sponsor', organizationName: null, email: 'pat@example.test', phone: null,
  addressLine1: null, addressLine2: null, city: null, state: null, postalCode: null,
  preferredContact: 'EMAIL', source: 'STAFF_ENTRY', sourceDetail: null, notes: null,
  isActive: true, selfRegisteredAt: null, lastContactedAt: null, doNotContact: false,
  participation: { sponsorCode: 'S1', status: 'ACTIVE', interestStatus: 'COMMITTED', dropOffStatus: 'NOT_STARTED', dropOffDueAt: null, dropOffCompletedAt: null, selfRegistered: false, notes: null, createdAt: null, updatedAt: null },
  recentInteractions: [], sponsoredItems: [], sponsoredItemCount: 0,
  interactionCount: 0, openFollowUpCount: 0, dropoffTokens: [], createdAt: null, updatedAt: null,
};
const report: GiftWorkflowReport = {
  campaign: { id: 'c', name: 'Campaign', year: 2026 },
  giftPolicy: { recipientCoverageRule: 'ALL_GIFTS_SPONSORED', recipientCoverageRequiredCount: 1 },
  statuses: ['OPEN', 'COMMITTED'], programAbbreviations: [], counts: {},
  recipients: [{ id: 'r', displayLabel: 'Child', programRecipientId: 'BT-1', recipientKind: 'CHILD', programType: 'CHILD_FAMILY', age: 8, ageUnit: 'YEARS', gender: 'F', group: null, wishlist: { id: 'w', status: 'READY' }, counts: {},
    coverage: { rule: 'ALL_GIFTS_SPONSORED', requiredCount: 1, sponsoredCount: 1, remainingCount: 0, isCovered: true },
    gifts: [{ id: 'g', description: 'Coat', category: null, itemType: 'GIFT', size: null, priority: 'MEDIUM', status: 'COMMITTED', quantityRequested: 1, quantityFulfilled: 0, labelCode: 'gift-1', receivedAt: null, wrappedAt: null, pickedUpAt: null, sponsor: { id: 's', displayName: 'Pat Sponsor', email: 'pat@example.test' } }],
  }],
};
function context(): SponsorWorkspaceOutletContext {
  return {
    campaignId: 'c', campaignName: 'Campaign', access: { campaignId: 'c', globalAppRole: 'VOLUNTEER', roleKeys: [], capabilities: ['campaign.sponsors.view'] },
    workspace: { campaignId: 'c', counts: { sponsorCount: 1, activeSponsorshipCount: 1, sponsoredItemCount: 0, openSponsorNeedCount: 0, contactableSponsorCount: 1, pendingRegistrationCount: 0, selfRegisteredCount: 0 }, sponsors: [sponsor], filters: { statuses: [], interestStatuses: [], dropOffStatuses: [], preferredContacts: [] } },
    pendingRegistrations: [], pendingRegistrationError: null, communicationTemplates: [], communicationTemplateError: null,
    isLoading: false, isSaving: false, error: null, saveMessage: null, interactionsBySponsor: {},
    onLoadSponsorInteractions: vi.fn(), onPreviewCommunication: vi.fn(), onSendCommunication: vi.fn(),
    onRevokeDropoffToken: vi.fn(), onRegenerateDropoffToken: vi.fn(), onCommitGift: vi.fn(),
    onSaveSponsor: vi.fn(), onDeleteSponsor: vi.fn(), onSaveInteraction: vi.fn(), onDeleteInteraction: vi.fn(),
    onResendPendingRegistration: vi.fn(), onCancelPendingRegistration: vi.fn(), onVerifyPendingRegistration: vi.fn(), onClearSaveMessage: vi.fn(), onClearError: vi.fn(),
  };
}
function Location() { const location = useLocation(); return <output aria-label="Current path">{location.pathname}{location.search}</output>; }
function Harness({ path = '/campaigns/c/gifts/reports' }: { path?: string }) {
  return <MemoryRouter initialEntries={[path]}><Location /><Routes>
    <Route path="/campaigns/:campaignId/gifts/reports" element={<GiftWorkflowReportPage />} />
    <Route path="/campaigns/:campaignId/sponsors/directory" element={<SponsorsDirectoryPage />} />
  </Routes></MemoryRouter>;
}
beforeEach(() => {
  permissions.capabilities = ['campaign.sponsors.view'];
  vi.mocked(getGiftWorkflowReport).mockResolvedValue(report);
  vi.mocked(useSponsorWorkspaceContext).mockReturnValue(context());
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it('opens the sponsor record in the same campaign and clears the link when closed', async () => {
  const user = userEvent.setup(); render(<Harness />);
  const link = await screen.findByRole('link', { name: 'Open sponsor Pat Sponsor in directory' });
  expect(link).toHaveAttribute('href', '/campaigns/c/sponsors/directory?sponsor=s');
  expect(link.closest('button')).toBeNull();
  await user.click(link);
  expect(await screen.findByRole('dialog', { name: 'Pat Sponsor' })).toHaveTextContent('pat@example.test');
  await user.click(screen.getByRole('button', { name: 'Close sponsor' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByLabelText('Current path')).not.toHaveTextContent('sponsor=');
});
it('keeps gift controls available without linking sponsors when directory access is missing', async () => {
  permissions.capabilities = [];
  const user = userEvent.setup(); render(<Harness />);
  await screen.findByRole('button', { name: 'Coat' });
  expect(screen.queryByRole('link', { name: /Open sponsor/ })).toBeNull();
  expect(screen.getByText(/Sponsor: Pat Sponsor/)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Coat' }));
  expect(await screen.findByRole('dialog')).toHaveTextContent('Coat');
});
it('supports keyboard navigation to the sponsor', async () => {
  const user = userEvent.setup(); render(<Harness />);
  const link = await screen.findByRole('link', { name: /Open sponsor Pat/ });
  link.focus(); await user.keyboard('{Enter}');
  expect(await screen.findByRole('dialog', { name: 'Pat Sponsor' })).toBeInTheDocument();
});
it('opens a direct link after directory data finishes loading', async () => {
  const data = context();
  vi.mocked(useSponsorWorkspaceContext).mockReturnValue({ ...data, isLoading: true, workspace: null });
  const view = render(<Harness path="/campaigns/c/sponsors/directory?sponsor=s" />);
  expect(screen.queryByRole('dialog')).toBeNull();
  vi.mocked(useSponsorWorkspaceContext).mockReturnValue(data);
  view.rerender(<Harness path="/campaigns/c/sponsors/directory?sponsor=s" />);
  expect(await screen.findByRole('dialog', { name: 'Pat Sponsor' })).toBeInTheDocument();
});
it('handles a sponsor ID from another campaign without opening the wrong sponsor', () => {
  render(<Harness path="/campaigns/c/sponsors/directory?sponsor=other-campaign-id" />);
  expect(screen.getByRole('alert')).toHaveTextContent('not found in this campaign');
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('keeps unsponsored gifts readable without a directory link', async () => {
  vi.mocked(getGiftWorkflowReport).mockResolvedValue({ ...report, recipients: [{ ...report.recipients[0], gifts: [{ ...report.recipients[0].gifts[0], sponsor: null }] }] });
  render(<Harness />);
  expect(await screen.findByText(/No sponsor/)).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Open sponsor/ })).toBeNull();
});
