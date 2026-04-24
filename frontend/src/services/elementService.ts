import { getSupabaseClient } from '../lib/supabase';
import { mockElements as mockElementsApi } from './mockApi';
import { isGuest } from './authService';
import { shouldUseMockService, shouldUseSupabaseService } from './dataMode';

// Guest users always use mock API (local storage only)
const shouldUseMock = () => shouldUseMockService('elements', isGuest());
const shouldUseSupabase = () => shouldUseSupabaseService('elements');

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
  created_at: string;
  updated_at: string;
}

export interface CreateElementData {
  type: ElementType;
  content: string;
  character_id?: number;
  parenthetical?: string;
  extension?: CharacterExtension;
  transition?: TransitionType;
  order_index?: number;
}

const SCENE_CHECKSUM_HEADER = 'x-scene-elements-checksum';

const normalizeContent = (value: string | null | undefined): string => (value ?? '').trim();

export const computeElementsChecksum = (
  elements: Array<Pick<Element, 'order_index' | 'type' | 'content'>>
): string => {
  const normalized = [...elements]
    .sort((a, b) => a.order_index - b.order_index)
    .map((el) => [el.order_index, el.type, normalizeContent(el.content)]);
  const bytes = new TextEncoder().encode(JSON.stringify(normalized));
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
};

// Helper: Check if revision mode is enabled
const isRevisionModeEnabled = async (projectId: number): Promise<boolean> => {
  const supabase = getSupabaseClient();
  const { data: revisionSettings } = await supabase
    .from('project_revision_settings')
    .select('revision_mode_enabled')
    .eq('project_id', projectId)
    .single();

  const settings = revisionSettings as { revision_mode_enabled?: boolean } | null;
  return settings?.revision_mode_enabled || false;
};

// Helper: Track revision
const trackRevision = async (
  projectId: number,
  sceneId: number,
  revisionType: 'ADDED' | 'MODIFIED' | 'DELETED',
  element: Element,
  oldElement?: Element
) => {
  const supabase = getSupabaseClient();
  const enabled = await isRevisionModeEnabled(projectId);
  if (!enabled) return;

  const { data: user } = await supabase.auth.getUser();
  const { data: revisionNum } = await (supabase as any).rpc('get_next_revision_number', {
    p_project_id: projectId
  });

  const revisionData: any = {
    project_id: projectId,
    element_id: element.id,
    scene_id: sceneId,
    revision_type: revisionType,
    revision_number: revisionNum,
    created_by: user.user?.id,
    status: 'PENDING'
  };

  if (revisionType === 'ADDED' || revisionType === 'MODIFIED') {
    revisionData.new_content = element;
  }
  if (revisionType === 'MODIFIED' || revisionType === 'DELETED') {
    revisionData.old_content = oldElement || element;
  }

  await supabase.from('element_revisions').insert(revisionData);
};

export const getElements = async (projectId: number, sceneId: number): Promise<Element[]> => {
  if (shouldUseMock()) {
    return mockElementsApi.getAll(projectId, sceneId);
  }
  if (!shouldUseSupabase()) {
    throw new Error('API mode for elements is not implemented yet.');
  }
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from('elements')
    .select('*')
    .eq('scene_id', sceneId)
    .order('order_index', { ascending: true });

  if (error) throw error;
  return data || [];
};

export const getElement = async (projectId: number, sceneId: number, elementId: number): Promise<Element> => {
  if (shouldUseMock()) {
    return mockElementsApi.get(projectId, sceneId, elementId);
  }
  if (!shouldUseSupabase()) {
    throw new Error('API mode for elements is not implemented yet.');
  }
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from('elements')
    .select('*')
    .eq('id', elementId)
    .eq('scene_id', sceneId)
    .single();

  if (error) throw error;
  if (!data) throw new Error('Element not found');
  return data;
};

export const createElement = async (projectId: number, sceneId: number, data: CreateElementData): Promise<Element> => {
  if (shouldUseMock()) {
    return mockElementsApi.create(projectId, sceneId, data);
  }
  if (!shouldUseSupabase()) {
    throw new Error('API mode for elements is not implemented yet.');
  }
  const supabase = getSupabaseClient();

  // Get max order_index if not provided
  let orderIndex = data.order_index;
  if (orderIndex === undefined) {
    const { data: maxOrder } = await supabase
      .from('elements')
      .select('order_index')
      .eq('scene_id', sceneId)
      .order('order_index', { ascending: false })
      .limit(1)
      .single();

    orderIndex = maxOrder ? maxOrder.order_index + 1 : 0;
  }

  // Create element
  const { data: newElement, error } = await supabase
    .from('elements')
    .insert({
      ...data,
      scene_id: sceneId,
      order_index: orderIndex
    })
    .select()
    .single();

  if (error) throw error;

  // Track revision if enabled
  if (shouldUseSupabase()) {
    await trackRevision(projectId, sceneId, 'ADDED', newElement);
  }

  return newElement;
};

export const updateElement = async (projectId: number, sceneId: number, elementId: number, data: Partial<CreateElementData>): Promise<Element> => {
  if (shouldUseMock()) {
    return mockElementsApi.update(projectId, sceneId, elementId, data);
  }
  if (!shouldUseSupabase()) {
    throw new Error('API mode for elements is not implemented yet.');
  }
  const supabase = getSupabaseClient();

  // Get old element for revision tracking
  const { data: oldElement } = await supabase
    .from('elements')
    .select('*')
    .eq('id', elementId)
    .single();

  // Update element
  const { data: updatedElement, error } = await supabase
    .from('elements')
    .update({
      ...data,
      updated_at: new Date().toISOString()
    })
    .eq('id', elementId)
    .select()
    .single();

  if (error) throw error;

  // Track revision if enabled
  if (shouldUseSupabase() && oldElement) {
    await trackRevision(projectId, sceneId, 'MODIFIED', updatedElement, oldElement);
  }

  return updatedElement;
};

export const deleteElement = async (projectId: number, sceneId: number, elementId: number): Promise<void> => {
  if (shouldUseMock()) {
    return mockElementsApi.delete(projectId, sceneId, elementId);
  }
  if (!shouldUseSupabase()) {
    throw new Error('API mode for elements is not implemented yet.');
  }
  const supabase = getSupabaseClient();

  // Get element before deletion for revision tracking
  const { data: element } = await supabase
    .from('elements')
    .select('*')
    .eq('id', elementId)
    .single();

  // Track revision BEFORE deletion
  if (shouldUseSupabase() && element) {
    await trackRevision(projectId, sceneId, 'DELETED', element);
  }

  // Delete element
  const { error } = await supabase
    .from('elements')
    .delete()
    .eq('id', elementId);

  if (error) throw error;
};

/** Batch replace all elements for a scene (used by Yjs dual-write to keep elements table in sync). Calls Express API. */
export interface ReplaceSceneElementsOptions {
  baseChecksum?: string;
}

export interface ReplaceSceneElementsResult {
  elements: Element[];
  checksum: string | null;
}

export const replaceSceneElementsBatch = async (
  projectId: number,
  sceneId: number,
  elements: Element[],
  options?: ReplaceSceneElementsOptions
): Promise<ReplaceSceneElementsResult> => {
  const normalized = elements.map((el, index) => ({
    type: el.type,
    content: normalizeContent(el.content),
    order_index: Number.isFinite(el.order_index) ? el.order_index : index,
    character_id: el.character_id,
    parenthetical: el.parenthetical,
    extension: el.extension,
    transition: el.transition,
  }));

  if (shouldUseMock()) {
    const existing = await mockElementsApi.getAll(projectId, sceneId);
    for (const el of existing) {
      await mockElementsApi.delete(projectId, sceneId, el.id);
    }
    for (let i = 0; i < normalized.length; i++) {
      const item = normalized[i];
      await mockElementsApi.create(projectId, sceneId, {
        ...item,
        order_index: i,
      });
    }
    const refreshed = await mockElementsApi.getAll(projectId, sceneId);
    return {
      elements: refreshed as Element[],
      checksum: computeElementsChecksum(refreshed as Element[]),
    };
  }

  if (shouldUseSupabase()) {
    const supabase = getSupabaseClient();
    if (options?.baseChecksum) {
      const { data: currentRows, error: currentError } = await supabase
        .from('elements')
        .select('order_index,type,content,character_id,parenthetical,extension,transition,scene_id,id,created_at,updated_at')
        .eq('scene_id', sceneId)
        .order('order_index', { ascending: true });
      if (currentError) throw currentError;
      const currentChecksum = computeElementsChecksum((currentRows || []) as Element[]);
      if (currentChecksum !== options.baseChecksum) {
        const conflictError = new Error('Scene elements changed on server. Refresh required before retry.');
        (conflictError as Error & { response?: { status: number } }).response = { status: 409 };
        throw conflictError;
      }
    }

    const { error: deleteError } = await supabase.from('elements').delete().eq('scene_id', sceneId);
    if (deleteError) throw deleteError;

    if (normalized.length > 0) {
      const payload = normalized.map((item, index) => ({
        scene_id: sceneId,
        order_index: index,
        type: item.type,
        content: item.content,
        character_id: item.character_id ?? null,
        parenthetical: item.parenthetical ?? null,
        extension: item.extension ?? null,
        transition: item.transition ?? null,
      }));
      const { error: insertError } = await supabase.from('elements').insert(payload);
      if (insertError) throw insertError;
    }

    const { data: refreshedRows, error: refreshedError } = await supabase
      .from('elements')
      .select('*')
      .eq('scene_id', sceneId)
      .order('order_index', { ascending: true });
    if (refreshedError) throw refreshedError;
    const refreshed = (refreshedRows || []) as Element[];
    return {
      elements: refreshed,
      checksum: computeElementsChecksum(refreshed),
    };
  }

  const { default: api } = await import('./api');
  const body = { elements: normalized };
  const headers: Record<string, string> = {};
  if (options?.baseChecksum) {
    headers['If-Match'] = options.baseChecksum;
    headers['x-scene-elements-if-match'] = options.baseChecksum;
  }
  const response = await api.put<Element[]>(
    `/projects/${projectId}/scenes/${sceneId}/elements`,
    body,
    { headers }
  );
  const headerChecksum = response.headers?.[SCENE_CHECKSUM_HEADER] as string | undefined;
  return {
    elements: response.data,
    checksum: headerChecksum ?? null,
  };
};

