import type { CharacterExtension, Element } from '../../services/elementService';

const normalizeCharacterExtension = (value: string | null | undefined): CharacterExtension | undefined => {
  const normalized = (value || '').trim().toUpperCase();
  switch (normalized) {
    case 'V.O.':
    case 'VO':
      return 'VO';
    case 'O.S.':
    case 'OS':
      return 'OS';
    case 'O.C.':
    case 'OC':
      return 'OC';
    case 'SUBTITLE':
      return 'SUBTITLE';
    default:
      return undefined;
  }
};

export type TiptapScreenplayBlock = {
  type: 'screenplayBlock';
  attrs: { type: string; extension?: string | null };
  content?: Array<{ type: 'text'; text?: string }>;
};

export type TiptapDoc = {
  type: 'doc';
  content: TiptapScreenplayBlock[];
};

/** Convert Element[] to Tiptap JSON document */
export function elementsToTiptapJSON(elements: Element[]): TiptapDoc {
  if (elements.length === 0) {
    return {
      type: 'doc',
      content: [
        {
          type: 'screenplayBlock',
          attrs: { type: 'ACTION' },
          content: [],
        },
      ],
    };
  }

  const content: TiptapScreenplayBlock[] = elements.map((el) => ({
    type: 'screenplayBlock',
    attrs: { type: el.type, extension: el.extension || null },
    content: el.content ? [{ type: 'text' as const, text: el.content }] : [],
  }));

  return { type: 'doc', content };
}

/** Convert Tiptap JSON document to Element[] */
export function tiptapJSONToElements(
  doc: TiptapDoc,
  sceneId: number,
  existingElements: Element[]
): Element[] {
  if (!doc.content || !Array.isArray(doc.content)) {
    return existingElements.length > 0 ? existingElements : [
      {
        id: 0,
        scene_id: sceneId,
        order_index: 0,
        type: 'ACTION',
        content: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];
  }

  return doc.content
    .filter((node): node is TiptapScreenplayBlock => node.type === 'screenplayBlock')
    .map((node, index) => {
      const text = node.content
        ?.map((c) => ('text' in c ? c.text : ''))
        .join('') ?? '';
      const existing = existingElements[index];
      return {
        id: existing?.id ?? 0,
        scene_id: sceneId,
        order_index: index,
        type: (node.attrs?.type || 'ACTION') as Element['type'],
        content: text,
        extension: normalizeCharacterExtension(node.attrs?.extension),
        created_at: existing?.created_at ?? new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    });
}
