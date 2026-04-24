import express from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { verifyProjectAccess } from '../middleware/projectMiddleware';
import {
  getProjectVersions,
  createProjectVersion,
  getProjectVersion,
} from '../controllers/projectVersionController';

const router = express.Router({ mergeParams: true });

router.use(authenticateToken);
router.use(verifyProjectAccess);

router.get('/', getProjectVersions);
router.get('/:versionNumber', getProjectVersion);
router.post('/', createProjectVersion);

export default router;

