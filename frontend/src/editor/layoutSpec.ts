import type { ElementType } from '../services/elementService';

export interface ScreenplayLayoutSpec {
  pageHeightPx: number;
  pageWidthPx: number;
  pageHeightPt: number;
  pageWidthPt: number;
  marginTopPt: number;
  marginBottomPt: number;
  marginLeftPt: number;
  marginRightPt: number;
  marginTopPx: number;
  marginBottomPx: number;
  marginLeftPx: number;
  marginRightPx: number;
  writableHeightPt: number;
  writableHeightPx: number;
  lineHeightPt: number;
  lineHeightPx: number;
  charWidthPt: number;
  charsPerLineByType: Record<ElementType | 'DEFAULT', number>;
  textBoxByTypePt: Record<ElementType | 'DEFAULT', { x: number; width: number; align: 'left' | 'center' | 'right'; bold?: boolean; italic?: boolean; uppercase?: boolean }>;
  pageNumberBottomOffsetPt: number;
  pageNumberBottomOffsetPx: number;
  pageBreakHysteresisLines: number;
}

// Courier 12pt is effectively monospaced at ~7.2pt character width (10 cpi).
const COURIER_CHAR_WIDTH_PT = 7.2;
const POINT_TO_PX = 96 / 72;

const charsForWidth = (widthPt: number, charWidthPt: number = COURIER_CHAR_WIDTH_PT): number =>
  Math.max(1, Math.floor(widthPt / charWidthPt));

// Block widths derived from screenplay.css to match editor exactly (content area 576px = 432pt).
// CSS margins: SCENE_HEADING/ACTION 0.5in each → 360pt; CHARACTER 2.7in+1.5in → 129.6pt;
// PARENTHETICAL 2.2in+2.5in → 93.6pt; DIALOGUE 1.5in each → 216pt; TRANSITION 4.611in+0.5in → 64pt.
const EDITOR_BLOCK_WIDTHS_PT = {
  SCENE_HEADING: 360,
  ACTION: 360,
  CHARACTER: 129.6,
  PARENTHETICAL: 93.6,
  DIALOGUE: 216,
  TRANSITION: 64,
  SHOT: 360,
  NOTE: 360,
  DEFAULT: 360,
} as const;

// x positions: content starts at 108pt, plus CSS margin-left in pt.
const EDITOR_BLOCK_X_PT = {
  SCENE_HEADING: 108 + 36, // 0.5in = 36pt
  ACTION: 108 + 36,
  CHARACTER: 108 + 194.4, // 2.7in = 194.4pt
  PARENTHETICAL: 108 + 158.4, // 2.2in = 158.4pt
  DIALOGUE: 108 + 108, // 1.5in = 108pt
  TRANSITION: 108 + 331.992, // 4.611in ≈ 331.992pt
  SHOT: 108 + 36,
  NOTE: 108 + 36,
  DEFAULT: 108 + 36,
} as const;

export const SCREENPLAY_LAYOUT_SPEC: ScreenplayLayoutSpec = {
  pageHeightPx: 1056,
  pageWidthPx: 816,
  pageHeightPt: 792,
  pageWidthPt: 612,
  marginTopPt: 72,
  marginBottomPt: 72,
  marginLeftPt: 108,
  marginRightPt: 72,
  marginTopPx: 72 * POINT_TO_PX,
  marginBottomPx: 72 * POINT_TO_PX,
  marginLeftPx: 108 * POINT_TO_PX,
  marginRightPx: 72 * POINT_TO_PX,
  writableHeightPt: 792 - 72 - 72,
  writableHeightPx: (792 - 72 - 72) * POINT_TO_PX,
  lineHeightPt: 12,
  lineHeightPx: 16,
  charWidthPt: COURIER_CHAR_WIDTH_PT,
  pageNumberBottomOffsetPt: 31.5,
  pageNumberBottomOffsetPx: 31.5 * POINT_TO_PX,
  pageBreakHysteresisLines: 1,
  charsPerLineByType: {
    SCENE_HEADING: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.SCENE_HEADING),
    ACTION: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.ACTION),
    CHARACTER: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.CHARACTER),
    PARENTHETICAL: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.PARENTHETICAL),
    DIALOGUE: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.DIALOGUE),
    TRANSITION: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.TRANSITION),
    SHOT: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.SHOT),
    NOTE: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.NOTE),
    DEFAULT: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.DEFAULT),
  },
  textBoxByTypePt: {
    SCENE_HEADING: { x: EDITOR_BLOCK_X_PT.SCENE_HEADING, width: EDITOR_BLOCK_WIDTHS_PT.SCENE_HEADING, align: 'left', bold: true, uppercase: true },
    ACTION: { x: EDITOR_BLOCK_X_PT.ACTION, width: EDITOR_BLOCK_WIDTHS_PT.ACTION, align: 'left' },
    CHARACTER: { x: EDITOR_BLOCK_X_PT.CHARACTER, width: EDITOR_BLOCK_WIDTHS_PT.CHARACTER, align: 'center', bold: true, uppercase: true },
    PARENTHETICAL: { x: EDITOR_BLOCK_X_PT.PARENTHETICAL, width: EDITOR_BLOCK_WIDTHS_PT.PARENTHETICAL, align: 'left', italic: true },
    DIALOGUE: { x: EDITOR_BLOCK_X_PT.DIALOGUE, width: EDITOR_BLOCK_WIDTHS_PT.DIALOGUE, align: 'left' },
    TRANSITION: { x: EDITOR_BLOCK_X_PT.TRANSITION, width: EDITOR_BLOCK_WIDTHS_PT.TRANSITION, align: 'right', bold: true, uppercase: true },
    SHOT: { x: EDITOR_BLOCK_X_PT.SHOT, width: EDITOR_BLOCK_WIDTHS_PT.SHOT, align: 'left' },
    NOTE: { x: EDITOR_BLOCK_X_PT.NOTE, width: EDITOR_BLOCK_WIDTHS_PT.NOTE, align: 'left' },
    DEFAULT: { x: EDITOR_BLOCK_X_PT.DEFAULT, width: EDITOR_BLOCK_WIDTHS_PT.DEFAULT, align: 'left' },
  },
};

export const getLinesPerPage = (spec: ScreenplayLayoutSpec = SCREENPLAY_LAYOUT_SPEC): number => {
  return Math.max(1, Math.floor(spec.writableHeightPt / spec.lineHeightPt));
};

export const getInterPageGapLines = (spec: ScreenplayLayoutSpec = SCREENPLAY_LAYOUT_SPEC): number =>
  Math.max(0, Math.round((spec.marginTopPx + spec.marginBottomPx) / spec.lineHeightPx));

/** Create a layout spec with custom character width (e.g. from pdf-lib measurement) for PDF parity */
export const createLayoutSpecWithCharWidth = (charWidthPt: number): ScreenplayLayoutSpec => ({
  ...SCREENPLAY_LAYOUT_SPEC,
  charWidthPt,
  charsPerLineByType: {
    SCENE_HEADING: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.SCENE_HEADING, charWidthPt),
    ACTION: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.ACTION, charWidthPt),
    CHARACTER: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.CHARACTER, charWidthPt),
    PARENTHETICAL: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.PARENTHETICAL, charWidthPt),
    DIALOGUE: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.DIALOGUE, charWidthPt),
    TRANSITION: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.TRANSITION, charWidthPt),
    SHOT: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.SHOT, charWidthPt),
    NOTE: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.NOTE, charWidthPt),
    DEFAULT: charsForWidth(EDITOR_BLOCK_WIDTHS_PT.DEFAULT, charWidthPt),
  },
});
