import type { Editor } from '@tiptap/core';
import { Extension } from '@tiptap/core';
import type { ElementType } from '../../services/elementService';

export interface ScreenplayEnterKeyOptions {
  getNextType: (editor: Editor) => ElementType;
}

export const ScreenplayEnterKey = Extension.create<ScreenplayEnterKeyOptions>({
  name: 'screenplayEnterKey',

  addOptions() {
    return {
      getNextType: () => 'ACTION',
    };
  },

  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        const nextType = this.options.getNextType(editor);
        return editor
          .chain()
          .splitBlock()
          .updateAttributes('screenplayBlock', { type: nextType })
          .run();
      },
      Backspace: ({ editor }) => {
        const { empty, $from } = editor.state.selection;
        if (!empty || $from.parentOffset !== 0) return false;
        return editor.commands.joinBackward();
      },
      Delete: ({ editor }) => {
        const { empty, $from } = editor.state.selection;
        if (!empty || $from.parentOffset !== $from.parent.nodeSize - 2) return false;
        return editor.commands.joinForward();
      },
    };
  },
});
