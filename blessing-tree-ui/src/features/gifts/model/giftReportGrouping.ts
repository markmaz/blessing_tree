import type { GiftWorkflowReportRecipient } from './giftReportTypes';

type Group = GiftWorkflowReportRecipient['group'];

export function giftReportGroupLabel(group: Group): string {
  return group ? [group.programAbbreviation, group.programGroupId, group.name].filter(Boolean).join(' · ') : 'No group';
}

export function groupGiftReportRecipients<T extends { group: Group }>(recipients: readonly T[]) {
  const groups = new Map<string, { id: string; group: Group; recipients: T[] }>();
  for (const recipient of recipients) {
    const id = recipient.group?.id ?? 'ungrouped';
    const existing = groups.get(id);
    if (existing) {
      existing.recipients.push(recipient);
    } else {
      groups.set(id, { id, group: recipient.group, recipients: [recipient] });
    }
  }
  const order = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  return Array.from(groups.values()).sort(({ group: left }, { group: right }) =>
    order.compare(left?.programAbbreviation ?? '', right?.programAbbreviation ?? '')
    || order.compare(left?.programGroupId ?? '', right?.programGroupId ?? '')
    || order.compare(left?.name ?? '', right?.name ?? '')
  );
}
