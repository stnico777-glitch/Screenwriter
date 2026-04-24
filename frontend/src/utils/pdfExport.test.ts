import { PDFDocument } from 'pdf-lib';
import { exportToPDF } from './pdfExport';
import { calculateTotalPages } from './documentStats';
import type { Element } from '../services/elementService';

const el = (idx: number, content: string): Element => ({
  id: 0,
  scene_id: 1,
  order_index: idx,
  type: 'ACTION',
  content,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});

describe('pdfExport parity', () => {
  it('matches page count with shared pagination engine', async () => {
    const elements: Element[] = Array.from({ length: 95 }).map((_, i) =>
      el(i, `Action ${i} ${'repeat '.repeat(14)}`)
    );
    const expectedPages = calculateTotalPages(elements);
    const bytes = await exportToPDF(elements, [], 'Project');
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(expectedPages);
  });

  it('adds optional title page only when enabled', async () => {
    const elements: Element[] = [el(0, 'Short content')];
    const withoutTitle = await exportToPDF(elements, [], 'Project');
    const withTitle = await exportToPDF(elements, [], 'Project', { includeTitlePage: true });
    const pdfWithout = await PDFDocument.load(withoutTitle);
    const pdfWith = await PDFDocument.load(withTitle);
    expect(pdfWith.getPageCount()).toBe(pdfWithout.getPageCount() + 1);
  });

  it('keeps page count parity for mixed screenplay blocks with character extension', async () => {
    const now = new Date().toISOString();
    const elements: Element[] = Array.from({ length: 120 }).flatMap((_, i) => ([
      {
        id: 0,
        scene_id: 1,
        order_index: i * 4,
        type: 'ACTION',
        content: `Action ${i} ${'detail '.repeat(8)}`,
        created_at: now,
        updated_at: now,
      },
      {
        id: 0,
        scene_id: 1,
        order_index: i * 4 + 1,
        type: 'CHARACTER',
        content: 'ALEXANDER',
        extension: i % 2 === 0 ? 'VO' : 'OS',
        created_at: now,
        updated_at: now,
      },
      {
        id: 0,
        scene_id: 1,
        order_index: i * 4 + 2,
        type: 'PARENTHETICAL',
        content: '(measured)',
        created_at: now,
        updated_at: now,
      },
      {
        id: 0,
        scene_id: 1,
        order_index: i * 4 + 3,
        type: 'DIALOGUE',
        content: `Dialogue ${i} ${'word '.repeat(9)}`,
        created_at: now,
        updated_at: now,
      },
    ]));

    const expectedPages = calculateTotalPages(elements);
    const bytes = await exportToPDF(elements, [], 'Project');
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(expectedPages);
  });
});
