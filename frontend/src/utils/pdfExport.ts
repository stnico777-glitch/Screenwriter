// PDF Export utility for screenplay formatting
// Uses SCREENPLAY_LAYOUT_SPEC (same as editor) for pagination parity
import { PDFDocument, StandardFonts, PDFPage } from 'pdf-lib';
import { Element } from '../services/elementService';
import { SCREENPLAY_LAYOUT_SPEC } from '../editor/layoutSpec';
import { buildBlockLayoutPlan, paginateScreenplayBlocks, type LayoutBlock } from '../editor/sharedLayoutEngine';

export interface ExportOptions {
  title?: string;
  author?: string;
  includePageNumbers?: boolean;
  includeTitlePage?: boolean;
}

const FONT_SIZE = 12;

interface PageState {
  page: PDFPage;
  y: number;
  pageNum: number;
}

export const exportToPDF = async (
  elements: Element[],
  scenes: any[],
  projectTitle: string,
  options: ExportOptions = {}
): Promise<Uint8Array> => {
  const pdfDoc = await PDFDocument.create();
  const courierFont = await pdfDoc.embedFont(StandardFonts.Courier);
  const courierBoldFont = await pdfDoc.embedFont(StandardFonts.CourierBold);
  const courierObliqueFont = await pdfDoc.embedFont(StandardFonts.CourierOblique);

  const layoutSpec = SCREENPLAY_LAYOUT_SPEC;
  const PAGE_WIDTH = layoutSpec.pageWidthPt;
  const PAGE_HEIGHT = layoutSpec.pageHeightPt;
  const MARGIN_TOP = layoutSpec.marginTopPt;
  const MARGIN_BOTTOM = layoutSpec.marginBottomPt;
  const LINE_HEIGHT = layoutSpec.lineHeightPt;

  // Optional title page. Disabled by default to preserve editor/PDF pagination parity.
  if (options.includeTitlePage && (projectTitle || options.title)) {
    const titlePage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    const titleText = projectTitle || options.title || 'Untitled Screenplay';
    const titleFontSize = 24;
    const titleWidth = courierBoldFont.widthOfTextAtSize(titleText, titleFontSize);
    
    titlePage.drawText(titleText, {
      x: (PAGE_WIDTH - titleWidth) / 2,
      y: PAGE_HEIGHT / 2,
      size: titleFontSize,
      font: courierBoldFont,
    });

    // Add author if provided
    if (options.author) {
      const authorFontSize = 14;
      const authorWidth = courierFont.widthOfTextAtSize(options.author, authorFontSize);
      titlePage.drawText(options.author, {
        x: (PAGE_WIDTH - authorWidth) / 2,
        y: PAGE_HEIGHT / 2 - 40,
        size: authorFontSize,
        font: courierFont,
      });
    }
  }

  // Initialize first content page
  let pageState: PageState = {
    page: pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]),
    y: PAGE_HEIGHT - MARGIN_TOP,
    pageNum: 1,
  };

  // Helper: Check if we need a new page
  const needsNewPage = (linesNeeded: number = 1): boolean => {
    return pageState.y - (linesNeeded * LINE_HEIGHT) < MARGIN_BOTTOM;
  };

  // Helper: Add a new page
  const addNewPage = () => {
    if (options.includePageNumbers !== false) {
      addPageNumber(pageState.page, pageState.pageNum);
    }
    pageState.page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    pageState.y = PAGE_HEIGHT - MARGIN_TOP;
    pageState.pageNum++;
  };

  // Helper: Add page number
  const addPageNumber = (page: PDFPage, pageNum: number) => {
    const pageNumText = `— ${pageNum} —`;
    const pageNumWidth = courierFont.widthOfTextAtSize(pageNumText, 10);
    page.drawText(pageNumText, {
      x: PAGE_WIDTH / 2 - pageNumWidth / 2,
      y: layoutSpec.pageNumberBottomOffsetPt,
      size: 10,
      font: courierFont,
    });
  };

  const addBlankLines = (count: number = 1) => {
    for (let i = 0; i < count; i++) {
      if (needsNewPage()) {
        addNewPage();
      }
      pageState.y -= LINE_HEIGHT;
    }
  };
  const blocks: LayoutBlock[] = elements.map((element) => ({
    type: element.type,
    content: element.content || '',
    extension: element.extension,
  }));
  const pagination = paginateScreenplayBlocks(blocks, layoutSpec);
  const breakSet = new Set(pagination.breakBeforeIndices);

  const drawWrappedLines = (
    lines: string[],
    x: number,
    width: number,
    align: 'left' | 'center' | 'right',
    bold: boolean,
    italic: boolean
  ) => {
    const font = italic ? courierObliqueFont : (bold ? courierBoldFont : courierFont);
    if (needsNewPage(lines.length)) addNewPage();
    lines.forEach((line, lineIndex) => {
      const lineWidth = font.widthOfTextAtSize(line, FONT_SIZE);
      let xPos = x;
      if (align === 'center') {
        xPos = x + (width - lineWidth) / 2;
      } else if (align === 'right') {
        xPos = x + width - lineWidth;
      }
      pageState.page.drawText(line, {
        x: xPos,
        y: pageState.y - (lineIndex * LINE_HEIGHT),
        size: FONT_SIZE,
        font,
      });
    });
    pageState.y -= lines.length * LINE_HEIGHT;
  };

  for (let i = 0; i < blocks.length; i++) {
    if (breakSet.has(i)) {
      addNewPage();
    }
    const prevType = i > 0 ? blocks[i - 1].type : null;
    const nextType = i + 1 < blocks.length ? blocks[i + 1].type : null;
    const plan = buildBlockLayoutPlan(blocks[i], prevType, nextType, layoutSpec);
    addBlankLines(plan.preBlankLines);
    drawWrappedLines(plan.wrappedLines, plan.xPt, plan.widthPt, plan.align, plan.bold, plan.italic);
    addBlankLines(plan.postBlankLines);
  }

  // Add page number to last page
  if (options.includePageNumbers !== false) {
    addPageNumber(pageState.page, pageState.pageNum);
  }

  return await pdfDoc.save();
};

export const downloadPDF = async (
  elements: Element[],
  scenes: any[],
  projectTitle: string,
  filename: string = 'screenplay.pdf',
  options: ExportOptions = {}
): Promise<void> => {
  const pdfBytes = await exportToPDF(elements, scenes, projectTitle, options);
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

