export type ElementType = 'SCENE_HEADING' | 'ACTION' | 'CHARACTER' | 'PARENTHETICAL' | 'DIALOGUE' | 'TRANSITION' | 'SHOT' | 'NOTE';
export type TransitionType = 'CUT_TO' | 'FADE_IN' | 'FADE_OUT' | 'FADE_TO' | 'DISSOLVE_TO' | 'BACK_TO' | 'MATCH_CUT_TO' | 'JUMP_CUT_TO' | 'FADE_TO_BLACK';
export type CharacterExtension = 'VO' | 'OS' | 'OC' | 'SUBTITLE';

export interface Element {
  id: number;
  scene_id: number;
  order_index: number;
  type: ElementType;
  content: string;
  character_id?: number;
  parenthetical?: string;
  extension?: CharacterExtension;
  transition?: TransitionType;
  created_at: Date;
  updated_at: Date;
}

export interface CreateElementRequest {
  type: ElementType;
  content: string;
  character_id?: number;
  parenthetical?: string;
  extension?: CharacterExtension;
  transition?: TransitionType;
  order_index?: number;
}

export interface UpdateElementRequest {
  type?: ElementType;
  content?: string;
  character_id?: number;
  parenthetical?: string;
  extension?: CharacterExtension;
  transition?: TransitionType;
  order_index?: number;
}

/** One item in a batch replace; order_index is required. */
export interface ReplaceElementItem {
  type: ElementType;
  content: string;
  character_id?: number;
  parenthetical?: string;
  extension?: CharacterExtension;
  transition?: TransitionType;
  order_index: number;
}

export interface ReplaceSceneElementsRequest {
  elements: ReplaceElementItem[];
}

