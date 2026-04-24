import express from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import {
  getRevisionSettings,
  updateRevisionSettings,
  getRevisions,
  getElementRevisionsEndpoint,
  getSceneRevisionsEndpoint,
  updateRevisionStatus,
  getRevisionComparison
} from '../controllers/revisionController';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Revision settings
router.get('/projects/:projectId/revision-settings', getRevisionSettings);
router.put('/projects/:projectId/revision-settings', updateRevisionSettings);

// Get revisions
router.get('/projects/:projectId/revisions', getRevisions);
router.get('/projects/:projectId/elements/:elementId/revisions', getElementRevisionsEndpoint);
router.get('/projects/:projectId/scenes/:sceneId/revisions', getSceneRevisionsEndpoint);

// Revision management
router.put('/projects/:projectId/revisions/:revisionId/status', updateRevisionStatus);

// Revision comparison
router.get('/projects/:projectId/revisions/compare', getRevisionComparison);

export default router;

