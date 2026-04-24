// Fix for React 19 compatibility with react-icons
// This file fixes TypeScript errors where react-icons components return ReactNode
// but React 19's JSX types expect Element | null

import { FC, SVGProps } from 'react';

// Type that ensures icons return JSX.Element (compatible with React 19)
// Using FC ensures the component returns a valid JSX element
type React19Icon = FC<SVGProps<SVGSVGElement>>;

declare module 'react-icons/fa' {
  export const FaPlus: React19Icon;
  export const FaCheckSquare: React19Icon;
  export const FaSquare: React19Icon;
  export const FaEdit: React19Icon;
  export const FaStickyNote: React19Icon;
  export const FaProjectDiagram: React19Icon;
  export const FaFileAlt: React19Icon;
  export const FaChartBar: React19Icon;
  export const FaTags: React19Icon;
  export const FaClipboardList: React19Icon;
  export const FaImages: React19Icon;
  export const FaDownload: React19Icon;
  export const FaMoon: React19Icon;
  export const FaSun: React19Icon;
  export const FaHome: React19Icon;
  export const FaExpand: React19Icon;
  export const FaCompress: React19Icon;
}

// Also fix the IconType from react-icons to be compatible
declare module 'react-icons' {
  import { FC, SVGProps } from 'react';
  export type IconType = FC<SVGProps<SVGSVGElement>>;
}

