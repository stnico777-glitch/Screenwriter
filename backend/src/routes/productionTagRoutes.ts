import express from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { verifyProjectAccess } from '../middleware/projectMiddleware';
import {
  getProductionTags,
  getProductionTagsByType,
  createProductionTag,
  updateProductionTag,
  deleteProductionTag,
} from '../controllers/productionTagController';

const router = express.Router({ mergeParams: true });

router.use(authenticateToken);
router.use(verifyProjectAccess);

router.get('/', getProductionTags);
router.get('/type/:tagType', getProductionTagsByType);
router.post('/', createProductionTag);
router.put('/:id', updateProductionTag);
router.delete('/:id', deleteProductionTag);

export default router;

