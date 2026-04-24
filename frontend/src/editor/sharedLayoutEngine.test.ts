import { buildBlockLayoutPlan, paginateScreenplayBlocks, shouldBreakBeforeBlock } from './sharedLayoutEngine';
import { getInterPageGapLines, SCREENPLAY_LAYOUT_SPEC } from './layoutSpec';
import { calculateTotalPages } from '../utils/documentStats';
import type { Element } from '../services/elementService';

const toElement = (type: Element['type'], content: string, orderIndex: number): Element => ({
  id: 0,
  scene_id: 1,
  order_index: orderIndex,
  type,
  content,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});

describe('sharedLayoutEngine pagination', () => {
  const assertNoOverflowAtBreaks = (
    blocks: Array<{ type: Element['type']; content: string; extension?: string }>,
    breakBeforeIndices: number[],
    linesPerPage: number
  ) => {
    const breakSet = new Set(breakBeforeIndices);
    let totalLines = 0;

    for (let i = 0; i < blocks.length; i++) {
      const prevType = i > 0 ? blocks[i - 1].type : null;
      const nextType = i + 1 < blocks.length ? blocks[i + 1].type : null;
      const plan = buildBlockLayoutPlan(blocks[i], prevType, nextType, SCREENPLAY_LAYOUT_SPEC);
      const blockLineCost = plan.preBlankLines + plan.wrappedLines.length + plan.postBlankLines;
      const usedInPage = totalLines % linesPerPage;
      if (breakSet.has(i) && usedInPage > 0) {
        totalLines += linesPerPage - usedInPage;
      }
      const usedAfterBreak = totalLines % linesPerPage;
      expect(usedAfterBreak + blockLineCost).toBeLessThanOrEqual(linesPerPage);
      totalLines += blockLineCost;
    }
  };

  it('returns one page for empty content', () => {
    const result = paginateScreenplayBlocks([], SCREENPLAY_LAYOUT_SPEC);
    expect(result.pageCount).toBe(1);
    expect(result.breakBeforeIndices).toEqual([]);
  });

  it('computes deterministic page breaks for long action blocks', () => {
    const blocks = Array.from({ length: 80 }).map((_, i) => ({
      type: 'ACTION' as const,
      content: `Action line ${i} with repeated text to enforce wrapping behavior for deterministic pagination.`,
    }));
    const result = paginateScreenplayBlocks(blocks, SCREENPLAY_LAYOUT_SPEC);
    expect(result.pageCount).toBeGreaterThan(1);
    expect(result.breakBeforeIndices.length).toBe(result.pageCount - 1);
    expect(result.breakBeforeIndices[0]).toBeGreaterThan(0);
  });

  it('preserves a previous break when within hysteresis threshold', () => {
    const base = Array.from({ length: 30 }).map((_, i) => ({
      type: 'DIALOGUE' as const,
      content: `dialogue${i} `.repeat(5),
    }));
    const first = paginateScreenplayBlocks(base, SCREENPLAY_LAYOUT_SPEC);
    const second = paginateScreenplayBlocks(base, SCREENPLAY_LAYOUT_SPEC, first.breakBeforeIndices);
    expect(second.breakBeforeIndices).toEqual(first.breakBeforeIndices);
  });

  it('keeps page breaks stable under tiny boundary edits', () => {
    const nearBoundary = Array.from({ length: 55 }).map((_, i) => ({
      type: 'ACTION' as const,
      content: `Boundary line ${i} with medium text`,
    }));
    const first = paginateScreenplayBlocks(nearBoundary, SCREENPLAY_LAYOUT_SPEC);
    const edited = nearBoundary.map((block, index) =>
      index === nearBoundary.length - 1 ? { ...block, content: `${block.content} x` } : block
    );
    const second = paginateScreenplayBlocks(edited, SCREENPLAY_LAYOUT_SPEC, first.breakBeforeIndices);
    expect(Math.abs(second.pageCount - first.pageCount)).toBeLessThanOrEqual(1);
  });

  it('handles long script stress without invalid break indexes', () => {
    const longScript = Array.from({ length: 450 }).map((_, i) => ({
      type: i % 7 === 0 ? ('DIALOGUE' as const) : ('ACTION' as const),
      content: `Long script block ${i} ${'text '.repeat(18)}`,
    }));
    const result = paginateScreenplayBlocks(longScript, SCREENPLAY_LAYOUT_SPEC);
    const hasInvalid = result.breakBeforeIndices.some((idx) => idx <= 0 || idx >= longScript.length);
    expect(hasInvalid).toBe(false);
    expect(result.pageCount).toBeGreaterThan(1);
  });

  it('adds inter-page gap into visual spacer lines', () => {
    const blocks = Array.from({ length: 80 }).map((_, i) => ({
      type: 'ACTION' as const,
      content: `Gap check line ${i} ${'word '.repeat(10)}`,
    }));
    const result = paginateScreenplayBlocks(blocks, SCREENPLAY_LAYOUT_SPEC);
    expect(result.breakBeforeIndices.length).toBeGreaterThan(0);
    const firstBreak = result.breakBeforeIndices[0];
    const spacerLines = result.breakSpacerLines[firstBreak];
    expect(spacerLines).toBeGreaterThan(getInterPageGapLines(SCREENPLAY_LAYOUT_SPEC));
  });

  it('keeps break indices monotonic across multiple boundaries', () => {
    const blocks = Array.from({ length: 280 }).map((_, i) => ({
      type: i % 9 === 0 ? ('DIALOGUE' as const) : ('ACTION' as const),
      content: `Multi-boundary block ${i} ${'line '.repeat(14)}`,
    }));
    const result = paginateScreenplayBlocks(blocks, SCREENPLAY_LAYOUT_SPEC);
    expect(result.pageCount).toBeGreaterThanOrEqual(4);
    for (let i = 1; i < result.breakBeforeIndices.length; i++) {
      expect(result.breakBeforeIndices[i]).toBeGreaterThan(result.breakBeforeIndices[i - 1]);
    }
    assertNoOverflowAtBreaks(blocks, result.breakBeforeIndices, result.linesPerPage);
  });

  it('stabilizes deeper boundaries under tiny edits', () => {
    const blocks = Array.from({ length: 260 }).map((_, i) => ({
      type: i % 6 === 0 ? ('DIALOGUE' as const) : ('ACTION' as const),
      content: `Deep-boundary block ${i} ${'token '.repeat(12)}`,
    }));
    const first = paginateScreenplayBlocks(blocks, SCREENPLAY_LAYOUT_SPEC);
    const edited = blocks.map((block, index) =>
      index === 170 || index === 210 ? { ...block, content: `${block.content} x` } : block
    );
    const second = paginateScreenplayBlocks(edited, SCREENPLAY_LAYOUT_SPEC, first.breakBeforeIndices);
    expect(second.pageCount).toBeGreaterThanOrEqual(3);
    expect(Math.abs(second.pageCount - first.pageCount)).toBeLessThanOrEqual(1);
    assertNoOverflowAtBreaks(edited, second.breakBeforeIndices, second.linesPerPage);
  });

  it('keeps overflow impossible when previous break map is reused', () => {
    const blocks = Array.from({ length: 340 }).map((_, i) => ({
      type: i % 8 === 0 ? ('DIALOGUE' as const) : ('ACTION' as const),
      content: `Reuse-map block ${i} ${'token '.repeat(15)}`,
    }));
    const first = paginateScreenplayBlocks(blocks, SCREENPLAY_LAYOUT_SPEC);
    const second = paginateScreenplayBlocks(blocks, SCREENPLAY_LAYOUT_SPEC, first.breakBeforeIndices);
    expect(second.breakBeforeIndices.length).toBeGreaterThan(0);
    assertNoOverflowAtBreaks(blocks, second.breakBeforeIndices, second.linesPerPage);
  });

  it('stays stable across adjacency-heavy boundaries through pages 2, 3, and 4', () => {
    // Shorter content to fit within page limits with editor-aligned block widths
    const pattern: Array<{ type: Element['type']; content: string; extension?: string }> = [
      { type: 'SCENE_HEADING', content: 'INT. LAB - NIGHT' },
      { type: 'ACTION', content: 'Machines hum. Rain hits windows. '.repeat(4) },
      { type: 'CHARACTER', content: 'DR. REYES', extension: 'V.O.' },
      { type: 'DIALOGUE', content: 'Run the sequence. '.repeat(4) },
      { type: 'DIALOGUE', content: 'Keep it stable. '.repeat(3) },
      { type: 'CHARACTER', content: 'MIA' },
      { type: 'PARENTHETICAL', content: '(quietly)' },
      { type: 'DIALOGUE', content: 'I am watching. '.repeat(3) },
      { type: 'TRANSITION', content: 'CUT TO:' },
    ];
    const blocks = Array.from({ length: 55 }).flatMap(() => pattern);
    const first = paginateScreenplayBlocks(blocks, SCREENPLAY_LAYOUT_SPEC);
    const edited = blocks.map((block, index) =>
      index % 97 === 0 ? { ...block, content: `${block.content} x` } : block
    );
    const second = paginateScreenplayBlocks(edited, SCREENPLAY_LAYOUT_SPEC, first.breakBeforeIndices);

    expect(first.pageCount).toBeGreaterThanOrEqual(5);
    expect(second.pageCount).toBeGreaterThanOrEqual(5);
    expect(Math.abs(second.pageCount - first.pageCount)).toBeLessThanOrEqual(1);
    assertNoOverflowAtBreaks(edited, second.breakBeforeIndices, second.linesPerPage);
  });

  it('matches documentStats page count (single source parity)', () => {
    const elements = [
      toElement('SCENE_HEADING', 'INT. OFFICE - DAY', 0),
      toElement('ACTION', 'The room is quiet. '.repeat(20), 1),
      toElement('CHARACTER', 'ALEX', 2),
      toElement('DIALOGUE', 'I have a bad feeling about this. '.repeat(15), 3),
      toElement('ACTION', 'Something shifts in the shadows. '.repeat(40), 4),
    ];
    const blocks = elements.map((element) => ({
      type: element.type,
      content: element.content,
      extension: element.extension,
    }));
    const pagination = paginateScreenplayBlocks(blocks, SCREENPLAY_LAYOUT_SPEC);
    expect(calculateTotalPages(elements)).toBe(pagination.pageCount);
  });
});

describe('sharedLayoutEngine break decision helper', () => {
  it('always breaks when projected lines overflow', () => {
    const shouldBreak = shouldBreakBeforeBlock({
      usedInPage: 53,
      blockLineCost: 2,
      linesPerPage: 54,
      hadPreviousBreak: true,
      hysteresisLines: 1,
    });
    expect(shouldBreak).toBe(true);
  });

  it('can preserve a prior near-threshold break without overflow', () => {
    const shouldBreak = shouldBreakBeforeBlock({
      usedInPage: 52,
      blockLineCost: 1,
      linesPerPage: 54,
      hadPreviousBreak: true,
      hysteresisLines: 2,
    });
    expect(shouldBreak).toBe(true);
  });

  it('does not add break if far from threshold and no overflow', () => {
    const shouldBreak = shouldBreakBeforeBlock({
      usedInPage: 40,
      blockLineCost: 2,
      linesPerPage: 54,
      hadPreviousBreak: true,
      hysteresisLines: 1,
    });
    expect(shouldBreak).toBe(false);
  });
});

describe('sharedLayoutEngine block layout rules', () => {
  it('applies screenplay spacing rules for dialogue sequence', () => {
    const characterPlan = buildBlockLayoutPlan(
      { type: 'CHARACTER', content: 'SAM' },
      'ACTION',
      'DIALOGUE',
      SCREENPLAY_LAYOUT_SPEC
    );
    const dialoguePlan = buildBlockLayoutPlan(
      { type: 'DIALOGUE', content: 'Hello there.' },
      'CHARACTER',
      'ACTION',
      SCREENPLAY_LAYOUT_SPEC
    );
    expect(characterPlan.preBlankLines).toBe(0);
    expect(characterPlan.postBlankLines).toBe(0);
    expect(dialoguePlan.preBlankLines).toBe(0);
    expect(dialoguePlan.postBlankLines).toBe(1);
  });

  it('keeps page number zone inside bottom margin safety area', () => {
    expect(SCREENPLAY_LAYOUT_SPEC.pageNumberBottomOffsetPx).toBeLessThan(SCREENPLAY_LAYOUT_SPEC.marginBottomPx);
    expect(SCREENPLAY_LAYOUT_SPEC.pageNumberBottomOffsetPx).toBeGreaterThan(20);
    expect(SCREENPLAY_LAYOUT_SPEC.pageNumberBottomOffsetPt).toBeGreaterThan(20);
  });
});
