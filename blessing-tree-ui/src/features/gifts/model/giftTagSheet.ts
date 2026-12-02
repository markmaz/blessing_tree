export const giftTagLabelSheet = {
  name: 'OnlineLabels OL996',
  width: 3,
  height: 2,
  columns: 2,
  rows: 5,
  // https://www.onlinelabels.com/templates/blank/ol996?type=microsoft-word
  left: 1.1875,
  top: 0.25,
  pitchX: 3.125,
  pitchY: 2.125,
} as const;

export const labelSheetSlots = giftTagLabelSheet.columns * giftTagLabelSheet.rows;

export function getLabelSheetPosition(index: number, startLabel: number) {
  if (!Number.isInteger(startLabel) || startLabel < 1 || startLabel > labelSheetSlots) {
    throw new Error('Choose a starting label from 1 to 10.');
  }
  const offset = index + startLabel - 1;
  const slot = offset % labelSheetSlots;
  const { columns, left, top, pitchX, pitchY } = giftTagLabelSheet;
  return {
    page: Math.floor(offset / labelSheetSlots),
    x: left + (slot % columns) * pitchX,
    y: top + Math.floor(slot / columns) * pitchY,
  };
}
