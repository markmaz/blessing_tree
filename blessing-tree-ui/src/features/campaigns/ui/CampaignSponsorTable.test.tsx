import { fireEvent, render, screen, within, cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CampaignSponsorTable } from './CampaignSponsorTable';
import type { CampaignSponsor, CampaignSponsoredGift } from '../model/campaignSponsorWorkspaceTypes';
import { formatSponsorRecipientDetails } from '../model/campaignSponsorWorkspacePresentation';

afterEach(cleanup);
const recipient = { id: 'r', displayLabel: 'Child', programRecipientId: 'BT-01', age: 8, ageUnit: 'YEARS' as const, gender: 'F' };
it.each([
  [recipient, '8, Female'],
  [{ ...recipient, age: 18, ageUnit: 'MONTHS' as const }, '18 months, Female'],
  [{ ...recipient, age: 0, gender: null }, '0'],
  [{ ...recipient, age: null }, 'Female'],
  [null, 'No extra details'],
])('formats recipient demographics', (value, expected) => {
  expect(formatSponsorRecipientDetails(value)).toBe(expected);
});
it('places Details immediately after Recipient in the expanded gift table', () => {
  const item: CampaignSponsoredGift = { id: 'item', sponsorshipId: 'p', wishlistItemId: 'gift', qtyCommitted: 1, committedAt: null, notes: null, recipient, gift: { description: 'Coat', category: null, itemType: null, size: null, qtyRequested: 1, status: 'COMMITTED' } };
  const sponsor: CampaignSponsor = {
    id: 's', campaignId: 'c', sponsorshipId: 'p', displayName: 'Test Sponsor',
    firstName: null, lastName: null, organizationName: null, email: null, phone: null,
    addressLine1: null, addressLine2: null, city: null, state: null, postalCode: null,
    preferredContact: 'NONE', source: 'STAFF_ENTRY', sourceDetail: null, notes: null,
    isActive: true, selfRegisteredAt: null, lastContactedAt: null, doNotContact: false,
    participation: { sponsorCode: 'S1', status: 'ACTIVE', interestStatus: 'COMMITTED', dropOffStatus: 'NOT_STARTED', dropOffDueAt: null, dropOffCompletedAt: null, selfRegistered: false, notes: null, createdAt: null, updatedAt: null },
    recentInteractions: [], sponsoredItems: [item], sponsoredItemCount: 1,
    interactionCount: 0, openFollowUpCount: 0, dropoffTokens: [], createdAt: null, updatedAt: null,
  };
  const select = vi.fn();
  render(<CampaignSponsorTable sponsors={[sponsor]} canEdit={false} onSelectSponsor={select} onRequestDeleteSponsor={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Expand Test Sponsor' }));
  const table = screen.getByRole('columnheader', { name: 'Details' }).closest('table')!;
  expect(within(table).getAllByRole('columnheader').map(el => el.textContent)).toEqual(['Recipient', 'Details', 'Gift', 'Size', 'Qty', 'Gift Status', 'Committed']);
  expect(within(table).getByRole('cell', { name: '8, Female' })).toBeTruthy();
  expect(select).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Collapse Test Sponsor' }));
  expect(screen.queryByRole('columnheader', { name: 'Details' })).toBeNull();
});
