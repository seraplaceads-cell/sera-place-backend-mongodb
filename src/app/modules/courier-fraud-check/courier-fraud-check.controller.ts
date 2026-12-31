
import { Request, Response } from "express";


import { CourierFraudCheckService } from "./courier-fraud-check.service";
import { validatePhoneNumber } from "./courier-fraud-check.validation";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";

const checkCustomerFraud = catchAsync(
  async (req: Request, res: Response) => {
    const { phone } = req.params;

    if (typeof phone !== "string" || !validatePhoneNumber(phone)) {
      return sendResponse(res, {
        httpStatusCode: 400,
        success: false,
        message: "Invalid Bangladeshi mobile number",
        data: null,
      });
    }

    const result =
      await CourierFraudCheckService.checkCustomerFraud(phone);

    return sendResponse(res, {
      httpStatusCode: 200,
      success: true,
      message: "Customer fraud report retrieved successfully",
      data: result,
    });
  }
);

export const CourierFraudCheckController = {
  checkCustomerFraud,
};
