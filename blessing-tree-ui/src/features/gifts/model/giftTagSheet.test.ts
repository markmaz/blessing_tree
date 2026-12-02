import { describe, expect, it } from 'vitest';
import { getLabelSheetPosition } from './giftTagSheet';

describe('OL996 label sheet', () => {
  it('uses the stock margins and pitch, left to right and then down', () => {
    expect(getLabelSheetPosition(0, 1)).toEqual({ page: 0, x: 1.1875, y: 0.25 });
    expect(getLabelSheetPosition(1, 1)).toEqual({ page: 0, x: 4.3125, y: 0.25 });
    expect(getLabelSheetPosition(2, 1)).toEqual({ page: 0, x: 1.1875, y: 2.375 });
    expect(getLabelSheetPosition(9, 1)).toEqual({ page: 0, x: 4.3125, y: 8.75 });
  });

  it('skips used positions on only the first sheet', () => {
    expect(getLabelSheetPosition(0, 5)).toEqual({ page: 0, x: 1.1875, y: 4.5 });
    expect(getLabelSheetPosition(5, 5)).toEqual({ page: 0, x: 4.3125, y: 8.75 });
    expect(getLabelSheetPosition(6, 5)).toEqual({ page: 1, x: 1.1875, y: 0.25 });
    expect(getLabelSheetPosition(16, 5)).toEqual({ page: 2, x: 1.1875, y: 0.25 });
  });

  it.each([0, 11, 1.5, NaN])('rejects invalid starting position %s', (start) => {
    expect(() => getLabelSheetPosition(0, start)).toThrow('Choose a starting label');
  });
});
