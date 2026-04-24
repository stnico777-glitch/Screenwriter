import { Node } from '@tiptap/core';
import type { ElementType } from '../../services/elementService';

export interface ScreenplayBlockOptions {
  HTMLAttributes: Record<string, unknown>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    screenplayBlock: {
      setScreenplayBlockType: (type: ElementType) => ReturnType;
      setScreenplayBlock: (attrs: { type: ElementType; extension?: string | null }) => ReturnType;
    };
  }
}

export const ScreenplayBlock = Node.create<ScreenplayBlockOptions>({
  name: 'screenplayBlock',

  group: 'block',

  content: 'text*',

  addAttributes() {
    return {
      type: {
        default: 'ACTION',
        parseHTML: (el) => (el.getAttribute('data-block-type') as ElementType) || 'ACTION',
        renderHTML: (attrs) => ({ 'data-block-type': attrs.type }),
      },
      extension: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-block-extension'),
        renderHTML: (attrs) => (
          attrs.extension ? { 'data-block-extension': attrs.extension } : {}
        ),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-screenplay-block]',
        getAttrs: (el) => ({
          type: (el as HTMLElement).getAttribute('data-block-type') || 'ACTION',
          extension: (el as HTMLElement).getAttribute('data-block-extension'),
        }),
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      {
        ...HTMLAttributes,
        'data-screenplay-block': '',
        'data-block-type': HTMLAttributes['data-block-type'] || 'ACTION',
        ...(HTMLAttributes['data-block-extension']
          ? { 'data-block-extension': HTMLAttributes['data-block-extension'] }
          : {}),
      },
      0,
    ];
  },

  addCommands() {
    return {
      setScreenplayBlockType:
        (type: ElementType) =>
        ({ commands }) =>
          commands.updateAttributes('screenplayBlock', { type }),

      setScreenplayBlock:
        (attrs: { type: ElementType; extension?: string | null }) =>
        ({ commands }) =>
          commands.updateAttributes('screenplayBlock', attrs),
    };
  },
});
