import { Router } from "express";
import { donorsRouter } from "../modules/donor/donor.routes.ts";
import { donationsRouter } from "../modules/donation/donation.routes.ts";

const router = Router();

router.use('/donor', donorsRouter);
router.use('/donation', donationsRouter);

export default router;