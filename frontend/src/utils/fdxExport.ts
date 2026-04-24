// FDX (Final Draft XML) Export utility
import { Element } from '../services/elementService';
import { Scene } from '../services/sceneService';

export interface FDXExportOptions {
  title?: string;
  author?: string;
}

const escapeXML = (str: string): string => {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
};

const getFDXElementType = (type: string): string => {
  const typeMap: { [key: string]: string } = {
    'SCENE_HEADING': 'Scene Heading',
    'ACTION': 'Action',
    'CHARACTER': 'Character',
    'PARENTHETICAL': 'Parenthetical',
    'DIALOGUE': 'Dialogue',
    'TRANSITION': 'Transition',
    'SHOT': 'Shot',
    'NOTE': 'Note',
  };
  return typeMap[type] || 'Action';
};

export const exportToFDX = (
  elements: Element[],
  scenes: Scene[],
  projectTitle: string,
  options: FDXExportOptions = {}
): string => {
  const title = escapeXML(projectTitle || options.title || 'Untitled Screenplay');
  const author = options.author ? escapeXML(options.author) : '';
  
  let xml = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<FinalDraft DocumentType="Script" Template="No" Version="1">
    <Content>
`;

  elements.forEach((element) => {
    const elementType = getFDXElementType(element.type);
    const content = escapeXML(element.content);
    
    xml += `        <Paragraph Type="${elementType}">\n`;
    xml += `            <Text>${content}</Text>\n`;
    
    if (element.type === 'CHARACTER' && element.extension) {
      xml += `            <CharacterExtension>${escapeXML(element.extension)}</CharacterExtension>\n`;
    }
    
    if (element.type === 'DIALOGUE' && element.parenthetical) {
      xml += `            <Parenthetical>${escapeXML(element.parenthetical)}</Parenthetical>\n`;
    }
    
    xml += `        </Paragraph>\n`;
  });

  xml += `    </Content>
    <ScriptSettings>
        <Title>${title}</Title>
        ${author ? `<Author>${author}</Author>` : ''}
    </ScriptSettings>
</FinalDraft>`;

  return xml;
};

export const downloadFDX = (
  elements: Element[],
  scenes: Scene[],
  projectTitle: string,
  filename: string = 'screenplay.fdx',
  options: FDXExportOptions = {}
) => {
  const fdxContent = exportToFDX(elements, scenes, projectTitle, options);
  const blob = new Blob([fdxContent], { type: 'application/xml' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

