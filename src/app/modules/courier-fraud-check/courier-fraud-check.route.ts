
import { Router } from "express";
import { CourierFraudCheckController } from "./courier-fraud-check.controller";

const router = Router();

router.get(
  "/steadfast/:phone",
  CourierFraudCheckController.checkCustomerFraud
);

export const CourierFraudCheckRoutes = router;
