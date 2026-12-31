import { Router } from 'express';

import { DashboardController } from './dashboard.controller';
// import { Role } from '../user/user.model';
// import { auth } from '../../middleware/auth';

const router = Router();
// const accessRole = auth(Role.ADMIN, Role.SUPER_ADMIN);

router.get('/', DashboardController.getDashboard);

export const DashboardRoutes = router;
