import { describe, expect, it } from 'vitest';
import { giftReportGroupLabel, groupGiftReportRecipients } from './giftReportGrouping';

const first = { id: 'one', name: 'Same Name', type: 'HOUSEHOLD', programGroupId: 'BT-2', programAbbreviation: 'BT' };
const second = { ...first, id: 'two', programGroupId: 'BT-10' };
const foster = { ...first, id: 'three', programGroupId: null, programAbbreviation: 'FC' };

describe('Gift Status directory groups', () => {
  it('sorts by program and natural group ID and groups members by their actual group', () => {
    const members = [
      { id: 'd', group: foster }, { id: 'c', group: second },
      { id: 'a', group: first }, { id: 'b', group: first },
    ];
    expect(groupGiftReportRecipients(members).map(({ id, recipients }) =>
      [id, recipients.map((recipient) => recipient.id)]
    )).toEqual([['one', ['a', 'b']], ['two', ['c']], ['three', ['d']]]);
  });

  it('keeps older groups readable when IDs or programs are missing', () => {
    expect(giftReportGroupLabel(first)).toBe('BT · BT-2 · Same Name');
    expect(giftReportGroupLabel(foster)).toBe('FC · Same Name');
    expect(giftReportGroupLabel(null)).toBe('No group');
  });
});
