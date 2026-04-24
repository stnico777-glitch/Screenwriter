import type { ElementType } from '../services/elementService';
import { SCREENPLAY_LAYOUT_SPEC, getInterPageGapLines, getLinesPerPage, type ScreenplayLayoutSpec } from './layoutSpec';

export interface LayoutBlock {
  type: ElementType;
  content: string;
  extension?: string;
}

export interface BlockLayoutPlan {
  preBlankLines: number;
  postBlankLines: number;
  wrappedLines: string[];
  align: 'left' | 'center' | 'right';
  xPt: number;
  widthPt: number;
  bold: boolean;
  italic: boolean;
}

export interface PaginationResult {
  pageCount: number;
  linesPerPage: number;
  breakBeforeIndices: number[];
  breakSpacerLines: Record<number, number>;
  pageByBlockIndex: Record<number, number>;
}

export interface BreakDecisionInput {
  usedInPage: number;
  blockLineCost: number;
  linesPerPage: number;
  hadPreviousBreak: boolean;
  hysteresisLines: number;
}

const WRAP_CACHE_LIMIT = 5000;
const wrapCache = new Map<string, string[]>();
const paginationCache = new Map<string, PaginationResult>();
const PAGINATION_CACHE_LIMIT = 200;

const cacheSet = <T>(cache: Map<string, T>, key: string, value: T, limit: number) => {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, value);
  if (cache.size > limit) {
    const firstKey = cache.keys().next().value as string | undefined;
    if (firstKey) cache.delete(firstKey);
  }
};

/**
 * Industry screenplay rules: return false if we must NOT break before this block.
 * Used when pushing breaks earlier to satisfy "never break after Character", "never start with Transition", etc.
 */
export const canBreakBeforeBlock = (
  blockIndex: number,
  blocks: LayoutBlock[],
  blockType: ElementType,
  prevType: ElementType | null,
  prevPrevType: ElementType | null
): boolean => {
  if (blockIndex <= 0) return true;
  if (blockType === 'TRANSITION') return false; // Never start a page with Transition
  if (prevType === 'CHARACTER') return false; // Never break after Character Name
  if (prevType === 'PARENTHETICAL' && prevPrevType === 'CHARACTER') return false; // Never break after Parenthetical under Character
  if (prevType === 'SCENE_HEADING' && blockType !== 'SCENE_HEADING') return false; // Never end page with Scene Heading alone
  if (prevType === 'SHOT' && blockType !== 'SHOT') return false; // Never end page with Shot alone
  return true;
};

export const shouldBreakBeforeBlock = ({
  usedInPage,
  blockLineCost,
  linesPerPage,
  hadPreviousBreak,
  hysteresisLines,
}: BreakDecisionInput): boolean => {
  if (usedInPage <= 0) return false;

  const projected = usedInPage + blockLineCost;
  const overflowsPage = projected > linesPerPage;
  if (overflowsPage) {
    // Never allow overflow; this prevents cumulative boundary drift.
    return true;
  }

  // Hysteresis only preserves an existing break when we're very close
  // to the limit, but still within capacity.
  const threshold = Math.max(0, linesPerPage - Math.max(0, hysteresisLines));
  return hadPreviousBreak && projected >= threshold;
};

export const wrapMonospace = (text: string, charsPerLine: number): string[] => {
  const cacheKey = `${charsPerLine}::${text || ''}`;
  const cached = wrapCache.get(cacheKey);
  if (cached) return cached;
  const normalized = (text || '').trim();
  if (!normalized) {
    const emptyResult = [''];
    cacheSet(wrapCache, cacheKey, emptyResult, WRAP_CACHE_LIMIT);
    return emptyResult;
  }
  const words = normalized.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= charsPerLine) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);

    if (word.length <= charsPerLine) {
      current = word;
      continue;
    }
    let start = 0;
    while (start < word.length) {
      const chunk = word.slice(start, start + charsPerLine);
      if (chunk.length === charsPerLine) {
        lines.push(chunk);
      } else {
        current = chunk;
      }
      start += charsPerLine;
    }
    if (start >= word.length && word.length % charsPerLine === 0) {
      current = '';
    }
  }
  if (current) lines.push(current);
  const result = lines.length > 0 ? lines : [''];
  cacheSet(wrapCache, cacheKey, result, WRAP_CACHE_LIMIT);
  return result;
};

const getBlankRules = (
  type: ElementType,
  prevType: ElementType | null,
  nextType: ElementType | null
): { pre: number; post: number } => {
  switch (type) {
    case 'SCENE_HEADING':
      return { pre: prevType && prevType !== 'TRANSITION' ? 2 : 0, post: 1 };
    case 'ACTION':
      return { pre: prevType && prevType !== 'SCENE_HEADING' ? 1 : 0, post: nextType !== 'CHARACTER' ? 1 : 0 };
    case 'CHARACTER':
      return { pre: prevType && prevType !== 'ACTION' && prevType !== 'DIALOGUE' ? 1 : 0, post: 0 };
    case 'PARENTHETICAL':
      return { pre: 0, post: 0 };
    case 'DIALOGUE':
      return {
        pre: 0,
        post: nextType !== 'CHARACTER' && nextType !== 'PARENTHETICAL' && nextType !== 'DIALOGUE' ? 1 : 0,
      };
    case 'TRANSITION':
      return { pre: prevType ? 1 : 0, post: 2 };
    default:
      return { pre: prevType ? 1 : 0, post: 1 };
  }
};

export const getWrappedLineCount = (
  block: LayoutBlock,
  spec: ScreenplayLayoutSpec = SCREENPLAY_LAYOUT_SPEC
): number => {
  const charsPerLine = spec.charsPerLineByType[block.type] ?? spec.charsPerLineByType.DEFAULT;
  const content = block.type === 'CHARACTER' && block.extension
    ? `${block.content || ''} (${block.extension})`
    : block.content || '';
  return wrapMonospace(content, charsPerLine).length;
};

export const buildBlockLayoutPlan = (
  block: LayoutBlock,
  prevType: ElementType | null,
  nextType: ElementType | null,
  spec: ScreenplayLayoutSpec = SCREENPLAY_LAYOUT_SPEC
): BlockLayoutPlan => {
  const rule = getBlankRules(block.type, prevType, nextType);
  const box = spec.textBoxByTypePt[block.type] ?? spec.textBoxByTypePt.DEFAULT;
  const charsPerLine = spec.charsPerLineByType[block.type] ?? spec.charsPerLineByType.DEFAULT;
  const baseText = block.type === 'CHARACTER' && block.extension
    ? `${block.content || ''} (${block.extension})`
    : block.content || '';
  const text = box.uppercase ? baseText.toUpperCase() : baseText;
  const wrappedLines = wrapMonospace(text, charsPerLine);
  return {
    preBlankLines: rule.pre,
    postBlankLines: rule.post,
    wrappedLines,
    align: box.align,
    xPt: box.x,
    widthPt: box.width,
    bold: Boolean(box.bold),
    italic: Boolean(box.italic),
  };
};

export const paginateScreenplayBlocks = (
  blocks: LayoutBlock[],
  spec: ScreenplayLayoutSpec = SCREENPLAY_LAYOUT_SPEC,
  previousBreakBeforeIndices: number[] = []
): PaginationResult => {
  const signature = blocks
    .map((block) => `${block.type}:${block.extension || ''}:${block.content}`)
    .join('\n');
  const cacheKey = `${spec.pageHeightPt}|${spec.marginTopPt}|${spec.marginBottomPt}|${spec.lineHeightPt}|${previousBreakBeforeIndices.join(',')}|${signature}`;
  const cached = paginationCache.get(cacheKey);
  if (cached) return cached;

  if (blocks.length === 0) {
    const emptyResult = {
      pageCount: 1,
      linesPerPage: getLinesPerPage(spec),
      breakBeforeIndices: [],
      breakSpacerLines: {},
      pageByBlockIndex: {},
    };
    cacheSet(paginationCache, cacheKey, emptyResult, PAGINATION_CACHE_LIMIT);
    return emptyResult;
  }

  const linesPerPage = getLinesPerPage(spec);
  const interPageGapLines = getInterPageGapLines(spec);
  const previousBreaks = new Set(previousBreakBeforeIndices);
  const breaks: number[] = [];
  const breakSpacerLines: Record<number, number> = {};
  const pageByBlockIndex: Record<number, number> = {};

  let totalLines = 0;

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const prevType = i > 0 ? blocks[i - 1].type : null;
    const nextType = i + 1 < blocks.length ? blocks[i + 1].type : null;
    const plan = buildBlockLayoutPlan(block, prevType, nextType, spec);
    const blockLineCost = plan.preBlankLines + plan.wrappedLines.length + plan.postBlankLines;
    const usedInPage = totalLines % linesPerPage;

    const shouldBreak = shouldBreakBeforeBlock({
      usedInPage,
      blockLineCost,
      linesPerPage,
      hadPreviousBreak: previousBreaks.has(i),
      hysteresisLines: spec.pageBreakHysteresisLines,
    });

    if (shouldBreak) {
      let breakIndex = i;
      if (block.type === 'TRANSITION' && i > 0) {
        breakIndex = i - 1;
      }
      if (!breaks.includes(breakIndex)) {
        let usedAtBreak = usedInPage;
        if (breakIndex !== i) {
          let sumBefore = 0;
          for (let k = 0; k < breakIndex; k++) {
            const kPrev = k > 0 ? blocks[k - 1].type : null;
            const kNext = k + 1 < blocks.length ? blocks[k + 1].type : null;
            const kPlan = buildBlockLayoutPlan(blocks[k], kPrev, kNext, spec);
            sumBefore += kPlan.preBlankLines + kPlan.wrappedLines.length + kPlan.postBlankLines;
          }
          usedAtBreak = sumBefore % linesPerPage;
        }
        const spacerLines = Math.max(0, linesPerPage - usedAtBreak);
        breaks.push(breakIndex);
        breakSpacerLines[breakIndex] = spacerLines + interPageGapLines;
        totalLines += spacerLines;
      }
    }

    pageByBlockIndex[i] = Math.floor(totalLines / linesPerPage) + 1;
    totalLines += blockLineCost;
  }

  const finalPageCount = Math.max(1, Math.ceil(Math.max(1, totalLines) / linesPerPage));
  const result = {
    pageCount: finalPageCount,
    linesPerPage,
    breakBeforeIndices: breaks,
    breakSpacerLines,
    pageByBlockIndex,
  };
  cacheSet(paginationCache, cacheKey, result, PAGINATION_CACHE_LIMIT);
  return result;
};
