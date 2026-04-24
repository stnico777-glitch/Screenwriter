import { ElementRevision, RevisionType, RevisionStatus } from '../types/revision';
import { Element } from '../services/elementService';

export interface RevisionColorInfo {
  backgroundColor?: string;
  borderColor?: string;
  borderStyle?: string;
  borderWidth?: string;
}

/**
 * Get revision color styling for an element based on its revisions
 */
export const getRevisionColor = (
  element: Element,
  revisions: ElementRevision[],
  theme: 'light' | 'dark'
): RevisionColorInfo => {
  // Find the most recent pending revision for this element
  const elementRevisions = revisions.filter(
    r => r.element_id === element.id && r.status === 'PENDING'
  );

  if (elementRevisions.length === 0) {
    return {};
  }

  // Get the most recent revision
  const latestRevision = elementRevisions.sort(
    (a, b) => b.revision_number - a.revision_number
  )[0];

  const isDark = theme === 'dark';

  switch (latestRevision.revision_type) {
    case 'ADDED':
      // Green background for additions
      return {
        backgroundColor: isDark ? 'rgba(40, 167, 69, 0.15)' : 'rgba(40, 167, 69, 0.1)',
        borderColor: '#28a745',
        borderStyle: 'solid',
        borderWidth: '2px'
      };

    case 'MODIFIED':
      // Blue background for modifications
      return {
        backgroundColor: isDark ? 'rgba(0, 123, 255, 0.15)' : 'rgba(0, 123, 255, 0.1)',
        borderColor: '#007bff',
        borderStyle: 'solid',
        borderWidth: '2px'
      };

    case 'DELETED':
      // Red background for deletions (strikethrough style)
      return {
        backgroundColor: isDark ? 'rgba(220, 53, 69, 0.15)' : 'rgba(220, 53, 69, 0.1)',
        borderColor: '#dc3545',
        borderStyle: 'dashed',
        borderWidth: '2px'
      };

    default:
      return {};
  }
};

/**
 * Check if an element has pending revisions
 */
export const hasPendingRevisions = (
  element: Element,
  revisions: ElementRevision[]
): boolean => {
  return revisions.some(
    r => r.element_id === element.id && r.status === 'PENDING'
  );
};

/**
 * Get revision type for an element
 */
export const getElementRevisionType = (
  element: Element,
  revisions: ElementRevision[]
): RevisionType | null => {
  const elementRevisions = revisions.filter(
    r => r.element_id === element.id && r.status === 'PENDING'
  );

  if (elementRevisions.length === 0) {
    return null;
  }

  const latestRevision = elementRevisions.sort(
    (a, b) => b.revision_number - a.revision_number
  )[0];

  return latestRevision.revision_type;
};

