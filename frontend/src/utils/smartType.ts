// Smart Type logic inspired by Final Draft
// Automatically switches element types based on context

import { ElementType } from '../services/elementService';

/** Capitalize character names (e.g. "j" -> "J", "security guard" -> "Security Guard") */
export const capitalizeCharacterName = (text: string): string => {
  if (!text || text.trim().length === 0) return text;
  return text.trim().replace(/\b\w/g, c => c.toUpperCase());
};

export const getNextElementType = (currentType: ElementType, lastElementType?: ElementType): ElementType => {
  // After CHARACTER, always go to DIALOGUE
  if (currentType === 'CHARACTER') {
    return 'DIALOGUE';
  }

  // After DIALOGUE, default to ACTION (but could be PARENTHETICAL or another CHARACTER)
  if (currentType === 'DIALOGUE') {
    return 'ACTION';
  }

  // After SCENE_HEADING, go to ACTION
  if (currentType === 'SCENE_HEADING') {
    return 'ACTION';
  }

  // After PARENTHETICAL, go back to DIALOGUE
  if (currentType === 'PARENTHETICAL') {
    return 'DIALOGUE';
  }

  // After TRANSITION, go to SCENE_HEADING
  if (currentType === 'TRANSITION') {
    return 'SCENE_HEADING';
  }

  // Default: stay on ACTION
  return 'ACTION';
};

export const detectElementType = (content: string, previousType?: ElementType): ElementType | null => {
  const upper = content.trim().toUpperCase();

  // Detect scene heading
  if (/^(INT\.|EXT\.|INT\.\/EXT\.|I\/E\.)/i.test(upper)) {
    return 'SCENE_HEADING';
  }

  // Detect transition (if all caps and common transition words)
  const transitions = ['FADE IN', 'FADE OUT', 'CUT TO', 'DISSOLVE TO', 'SMASH CUT', 'MATCH CUT'];
  if (transitions.some(t => upper.startsWith(t)) && upper.length < 30) {
    return 'TRANSITION';
  }

  // If previous was CHARACTER, this is likely DIALOGUE
  if (previousType === 'CHARACTER') {
    return 'DIALOGUE';
  }

  // If content is short, all caps, and no punctuation, might be CHARACTER
  if (upper.length < 30 && upper === content.trim() && !/[.!?]/.test(upper) && upper.split(' ').length <= 3) {
    return 'CHARACTER';
  }

  return null; // Let user decide
};

export const shouldAutoAdvance = (type: ElementType): boolean => {
  // Auto-advance after these types
  return ['CHARACTER', 'SCENE_HEADING', 'TRANSITION'].includes(type);
};

