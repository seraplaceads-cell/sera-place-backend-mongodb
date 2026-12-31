
import { InvestorPayment } from './investor-payment.model';

import type {
  InvestorPaymentPayload,
  InvestorPaymentQuery,
} from './investor-payment.interface';

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createInvestorPayment = async (payload: InvestorPaymentPayload) => {
  try {
    const result = await InvestorPayment.create({
      ...payload,
      date: new Date(payload.date),
      status: payload.status ?? 'PAID',
      investmentStatus: payload.investmentStatus ?? 'RUNNING',
      monthsPaid: payload.monthsPaid ?? 0,
      buyProducts: payload.buyProducts || null,
    });

    return result;
  } catch (error) {
    console.error('CREATE INVESTOR PAYMENT ERROR:', error);
    throw new Error('Failed to create investor payment');
  }
};

const getAllInvestorPayments = async (query: InvestorPaymentQuery) => {
  try {
    const {
      search,
      status,
      investmentStatus,
      investorName,
      platform,
      page = '1',
      limit = '10',
    } = query;

    const currentPage = Math.max(Number(page) || 1, 1);
    const currentLimit = Math.max(Number(limit) || 10, 1);
    const skip = (currentPage - 1) * currentLimit;

    const filter: Record<string, unknown> = {};

    if (search) {
      const searchRegex = new RegExp(escapeRegex(search), 'i');

      filter.$or = [
        { description: searchRegex },
        { investorName: searchRegex },
        { paymentBy: searchRegex },
        { referenceBy: searchRegex },
        { platform: searchRegex },
      ];
    }

    if (status) filter.status = status;

    if (investmentStatus) {
      filter.investmentStatus = investmentStatus;
    }

    if (investorName) {
      filter.investorName = new RegExp(escapeRegex(investorName), 'i');
    }

    if (platform) {
      filter.platform = new RegExp(escapeRegex(platform), 'i');
    }

    const [
      data,
      total,
      totalPayments,
      paid,
      unpaid,
      amountSummary,
    ] = await Promise.all([
      InvestorPayment.find(filter)
        .sort({ date: -1 })
        .skip(skip)
        .limit(currentLimit),

      InvestorPayment.countDocuments(filter),

      InvestorPayment.countDocuments(),

      InvestorPayment.countDocuments({ status: 'PAID' }),

      InvestorPayment.countDocuments({ status: 'UNPAID' }),

      InvestorPayment.aggregate([
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$amount' },
            totalInvestedAmount: { $sum: '$investedAmount' },
            totalReceivedAmount: { $sum: '$receivedAmount' },
            totalMonthsPaid: { $sum: '$monthsPaid' },
          },
        },
      ]),
    ]);

    const summary = amountSummary[0];

    const totalPages = Math.ceil(total / currentLimit);

    return {
      data,

      meta: {
        total,
        page: currentPage,
        limit: currentLimit,
        totalPages,
        hasNextPage: currentPage < totalPages,
        hasPreviousPage: currentPage > 1,
      },

      summary: {
        totalPayments,
        paid,
        unpaid,
        totalAmount: Number(summary?.totalAmount ?? 0),
        totalInvestedAmount: Number(summary?.totalInvestedAmount ?? 0),
        totalReceivedAmount: Number(summary?.totalReceivedAmount ?? 0),
        totalMonthsPaid: Number(summary?.totalMonthsPaid ?? 0),
      },
    };
  } catch (error) {
    console.error('GET INVESTOR PAYMENTS ERROR:', error);
    throw new Error('Failed to fetch investor payments');
  }
};

const getSingleInvestorPayment = async (id: string) => {
  try {
    const result = await InvestorPayment.findOne({ id });

    return result;
  } catch (error) {
    console.error('GET SINGLE INVESTOR PAYMENT ERROR:', error);
    throw new Error('Failed to fetch investor payment');
  }
};

const updateInvestorPayment = async (
  id: string,
  payload: Partial<InvestorPaymentPayload>,
) => {
  try {
    const updateData: Record<string, unknown> = { ...payload };

    if (payload.date) {
      updateData.date = new Date(payload.date);
    }

    const result = await InvestorPayment.findOneAndUpdate(
      { id },
      { $set: updateData },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!result) {
      throw new Error('Investor payment not found');
    }

    return result;
  } catch (error) {
    console.error('UPDATE INVESTOR PAYMENT ERROR:', error);

    if (error instanceof Error && error.message === 'Investor payment not found') {
      throw error;
    }

    throw new Error('Failed to update investor payment');
  }
};

const deleteInvestorPayment = async (id: string) => {
  try {
    const result = await InvestorPayment.findOneAndDelete({ id });

    if (!result) {
      throw new Error('Investor payment not found');
    }

    return result;
  } catch (error) {
    console.error('DELETE INVESTOR PAYMENT ERROR:', error);

    if (error instanceof Error && error.message === 'Investor payment not found') {
      throw error;
    }

    throw new Error('Failed to delete investor payment');
  }
};

export const investorPaymentService = {
  createInvestorPayment,
  getAllInvestorPayments,
  getSingleInvestorPayment,
  updateInvestorPayment,
  deleteInvestorPayment,
};
