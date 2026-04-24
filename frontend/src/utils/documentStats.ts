import { Element } from '../services/elementService';
import { paginateScreenplayBlocks } from '../editor/sharedLayoutEngine';
import { SCREENPLAY_LAYOUT_SPEC } from '../editor/layoutSpec';

// Calculate word count from text (simple word splitting)
export const calculateWordCount = (text: string): number => {
  if (!text || text.trim().length === 0) return 0;
  return text.trim().split(/\s+/).filter(word => word.length > 0).length;
};

// Calculate word count for a single element
export const getElementWordCount = (element: Element): number => {
  return calculateWordCount(element.content);
};

// Calculate word count for all elements in a scene
export const getSceneWordCount = (elements: Element[]): number => {
  return elements.reduce((total, element) => total + getElementWordCount(element), 0);
};

// Calculate total page count (single source of truth; includes forced breaks when provided)
export const calculateTotalPages = (
  elements: Element[],
  forcedBreakAfterIndices?: Set<number>
): number => {
  if (elements.length === 0) return 1;
  const blocks = elements.map((element) => ({
    type: element.type,
    content: element.content || '',
    extension: element.extension,
  }));
  const pagination = paginateScreenplayBlocks(blocks, SCREENPLAY_LAYOUT_SPEC);
  if (forcedBreakAfterIndices == null || forcedBreakAfterIndices.size === 0) {
    return pagination.pageCount;
  }
  const mergedBreaks = new Set<number>(pagination.breakBeforeIndices);
  forcedBreakAfterIndices.forEach((index) => {
    if (index >= 0 && index < elements.length) {
      mergedBreaks.add(index + 1);
    }
  });
  return Math.max(1, mergedBreaks.size + 1);
};

// Calculate page number for a specific scene (accumulated from previous scenes)
export const getSceneStartPage = (
  sceneIndex: number,
  allScenesElements: Element[][]
): number => {
  if (sceneIndex === 0) return 1;
  
  let totalPages = 1;
  for (let i = 0; i < sceneIndex; i++) {
    const sceneElements = allScenesElements[i] || [];
    if (sceneElements.length > 0) {
      const scenePages = calculateTotalPages(sceneElements);
      totalPages += scenePages;
    }
  }
  
  return totalPages;
};

// Calculate page range for a scene
export const getScenePageRange = (
  sceneElements: Element[],
  sceneStartPage: number
): { start: number; end: number } => {
  const scenePages = sceneElements.length > 0 ? calculateTotalPages(sceneElements) : 1;
  return {
    start: sceneStartPage,
    end: sceneStartPage + scenePages - 1
  };
};

// Calculate character count for all elements in a scene
export const getSceneCharacterCount = (elements: Element[]): number => {
  return elements.reduce((total, element) => total + (element.content?.length || 0), 0);
};