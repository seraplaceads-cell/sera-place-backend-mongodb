

import { normalizePhoneNumber } from "./courier-fraud-check.validation";

const checkSteadfastFraud = async (phone: string) => {
  const apiKey = process.env.STEADFAST_API_KEY;
  const secretKey = process.env.STEADFAST_SECRET_KEY;
  const baseUrl = process.env.STEADFAST_BASE_URL;

  if (!apiKey || !secretKey || !baseUrl) {
    throw new Error("Steadfast API credentials are not configured");
  }

  const normalizedPhone = normalizePhoneNumber(phone);

  const response = await fetch(
    `${baseUrl}/fraud_check/score/${normalizedPhone}`,
    {
      method: "GET",
      headers: {
        "Api-Key": apiKey,
        "Secret-Key": secretKey,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(15000),
    }
  );

  const responseData = await response.json();

  if (!response.ok) {
    throw new Error(
      responseData?.message || "Steadfast Fraud Check failed"
    );
  }

  return {
    courier: "STEADFAST",
    phone: normalizedPhone,
    report: responseData,
  };
};

const checkCustomerFraud = async (phone: string) => {
  return await checkSteadfastFraud(phone);
};

export const CourierFraudCheckService = {
  checkCustomerFraud,
  checkSteadfastFraud,
};
