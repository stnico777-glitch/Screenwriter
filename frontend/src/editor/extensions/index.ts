import type { AnyExtension } from '@tiptap/core';
import type { Editor } from '@tiptap/core';
import { Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Collaboration } from '@tiptap/extension-collaboration';
import { PaginationPlus } from 'tiptap-pagination-plus';
import type { Doc as YDoc } from 'yjs';
import { ScreenplayBlock } from './ScreenplayBlock';
import { ScreenplayEnterKey } from './ScreenplayEnterKey';
import type { ElementType } from '../../services/elementService';

/** Custom Document that only allows ScreenplayBlock (no Paragraph) */
const ScreenplayDocument = Node.create({
  name: 'doc',
  topNode: true,
  content: 'screenplayBlock+',
});

/** Letter size: 8.5" x 11" = 816 x 1056 px at 96 dpi. Margins: 72pt = 96px top/bottom, 108pt = 144px left, 72pt = 96px right */
const SCREENPLAY_PAGINATION_CONFIG = {
  pageHeight: 1056,
  pageWidth: 816,
  pageGap: 24,
  pageGapBorderSize: 1,
  pageGapBorderColor: '#dadce0',
  pageBreakBackground: '#ececec',
  headerLeft: '',
  headerRight: '',
  footerLeft: '',
  footerRight: '— {page} —',
  marginTop: 96,
  marginBottom: 96,
  marginLeft: 144,
  marginRight: 96,
  contentMarginTop: 0,
  contentMarginBottom: 0,
  customHeader: {},
  customFooter: {},
};

/** Tiptap extensions for screenplay editor. Pass ydoc to enable Yjs collaboration (Google Docs-style sync). */
export function getScreenplayExtensions(
  getNextType: (editor: Editor) => ElementType,
  ydoc?: YDoc | null
) {
  const extensions: unknown[] = [
    ScreenplayDocument,
    ScreenplayBlock,
    ...(ydoc ? [Collaboration.configure({ document: ydoc })] : []),
    ScreenplayEnterKey.configure({ getNextType }),
    PaginationPlus.configure(SCREENPLAY_PAGINATION_CONFIG),
  ];

  return [
    ...extensions,
    StarterKit.configure({
      document: false,
      paragraph: false,
      blockquote: false,
      bulletList: false,
      code: false,
      codeBlock: false,
      heading: false,
      horizontalRule: false,
      listItem: false,
      listKeymap: false,
      orderedList: false,
      trailingNode: false,
      bold: {},
      italic: {},
      strike: {},
      underline: {},
      hardBreak: {},
      dropcursor: {},
      undoRedo: {},
    }),
  ] as AnyExtension[];
}
