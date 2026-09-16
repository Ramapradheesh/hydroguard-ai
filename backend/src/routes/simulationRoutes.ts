import { Router } from 'express';
import { handleCloudburstSimulation, handleResetSimulation } from '../controllers/simulationController.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import { cloudburstSimSchema } from '../schemas/simulationSchema.js';

const router = Router();

router.post('/cloudburst', validateBody(cloudburstSimSchema), handleCloudburstSimulation);
router.post('/reset', handleResetSimulation);

export default router;
