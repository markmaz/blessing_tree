import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { getGiftTagTemplate } from '@/features/gifts/api/giftTagTemplateApi';
import type { GiftLabelPrintJob } from '@/features/gifts/model/giftSearchTypes';
import { exportGiftTagPrintJobPdf } from './giftTagPdf';
import { GiftTagPrintQueue } from './GiftTagPrintQueue';

vi.mock('@/features/gifts/api/giftTagTemplateApi');
vi.mock('./giftTagPdf', async (importOriginal) => ({
  ...await importOriginal<typeof import('./giftTagPdf')>(),
  exportGiftTagPrintJobPdf: vi.fn(),
}));
vi.mock('@/features/gifts/ui/GiftTagPreview', () => ({ GiftTagPreview: () => null }));

const job: GiftLabelPrintJob = {
  id: 'job', campaignId: 'campaign', printedByUserId: null, printedAt: null,
  format: 'TAG', printerName: null, notes: null,
  items: [{ id: 'tag', labelPrintJobId: 'job', wishlistItemId: null, manualLabelId: 'manual', copies: 1, label: {} as GiftLabelPrintJob['items'][number]['label'], gift: null }],
};
const template = {
  id: 'tag', campaignId: 'campaign', templateKey: 'default', name: 'Default', tagWidthIn: 3, tagHeightIn: 2,
  orientation: 'LANDSCAPE' as const, layoutJson: {}, giftTagMessage: null, includeCutLinesDefault: true,
  isActive: true, createdByUserId: null, createdAt: null, updatedAt: null,
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getGiftTagTemplate).mockResolvedValue(template);
});

it('defaults to plain paper and sends the selected first-sheet position to export', async () => {
  render(<GiftTagPrintQueue campaignId="campaign" job={job} onClose={() => {}} />);
  const paper = screen.getByRole('combobox', { name: 'Paper type' });
  await waitFor(() => expect(paper).toBeEnabled());
  expect(paper).toHaveValue('plain');
  expect(screen.queryByRole('group', { name: 'Start on label' })).not.toBeInTheDocument();
  fireEvent.change(paper, { target: { value: 'ol996' } });
  expect(screen.getByRole('radio', { name: '1' })).toBeChecked();
  fireEvent.click(screen.getByRole('radio', { name: '5' }));
  fireEvent.click(screen.getByRole('button', { name: 'Export PDF' }));
  await waitFor(() => expect(exportGiftTagPrintJobPdf).toHaveBeenCalledWith(job, template, { stock: 'ol996', startLabel: 5 }));
});

it('keeps plain paper available for incompatible tag designs', async () => {
  vi.mocked(getGiftTagTemplate).mockResolvedValue({ ...template, layoutJson: { design: { width: 2, height: 2 } } });
  render(<GiftTagPrintQueue campaignId="campaign" job={job} onClose={() => {}} />);
  await screen.findByText('OL996 sheets require a 3 x 2 inch tag design.');
  expect(screen.getByRole('option', { name: /OL996/ })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Export PDF' }));
  await waitFor(() => expect(exportGiftTagPrintJobPdf).toHaveBeenCalledWith(job, expect.anything(), { stock: 'plain' }));
});

it('does not export an old design with no QR code', async () => {
  const pdf = await vi.importActual<typeof import('./giftTagPdf')>('./giftTagPdf');
  await expect(pdf.exportGiftTagPrintJobPdf(job, template, { stock: 'ol996', startLabel: 1 }))
    .rejects.toThrow('The gift tag design has no QR code');
});
