
import { MonthlyCost } from './monthly-cost.model';

import type {
  MonthlyCostPayload,
  MonthlyCostQuery,
} from './monthly-cost.interface';

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createMonthlyCost = async (payload: MonthlyCostPayload) => {
  try {
    const result = await MonthlyCost.create({
      ...payload,
      date: new Date(payload.date),
      status: payload.status ?? 'UNPAID',
    });

    return result;
  } catch (error) {
    console.error('CREATE FIXED MONTHLY COST ERROR:', error);
    throw new Error('Failed to create fixed monthly cost');
  }
};

const getAllMonthlyCosts = async (query: MonthlyCostQuery) => {
  try {
    const { search, status, page = '1', limit = '10' } = query;

    const currentPage = Math.max(Number(page) || 1, 1);
    const currentLimit = Math.max(Number(limit) || 10, 1);
    const skip = (currentPage - 1) * currentLimit;

    const filter: Record<string, unknown> = {};

    if (search) {
      filter.description = new RegExp(escapeRegex(search), 'i');
    }

    if (status) {
      filter.status = status;
    }

    const [
      data,
      total,
      totalCosts,
      paid,
      unpaid,
      amountSummary,
    ] = await Promise.all([
      MonthlyCost.find(filter)
        .sort({ date: -1 })
        .skip(skip)
        .limit(currentLimit),

      MonthlyCost.countDocuments(filter),

      MonthlyCost.countDocuments(),

      MonthlyCost.countDocuments({ status: 'PAID' }),

      MonthlyCost.countDocuments({ status: 'UNPAID' }),

      MonthlyCost.aggregate([
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$amount' },
          },
        },
      ]),
    ]);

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
        totalCosts,
        paid,
        unpaid,
        totalAmount: Number(amountSummary[0]?.totalAmount ?? 0),
      },
    };
  } catch (error) {
    console.error('GET FIXED MONTHLY COSTS ERROR:', error);
    throw new Error('Failed to fetch fixed monthly costs');
  }
};

const getSingleMonthlyCost = async (id: string) => {
  try {
    const result = await MonthlyCost.findOne({ id });
    return result;
  } catch (error) {
    console.error('GET SINGLE FIXED MONTHLY COST ERROR:', error);
    throw new Error('Failed to fetch fixed monthly cost');
  }
};

const updateMonthlyCost = async (
  id: string,
  payload: Partial<MonthlyCostPayload>,
) => {
  try {
    const updateData: Record<string, unknown> = { ...payload };

    if (payload.date) {
      updateData.date = new Date(payload.date);
    }

    const result = await MonthlyCost.findOneAndUpdate(
      { id },
      { $set: updateData },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!result) {
      throw new Error('Monthly cost not found');
    }

    return result;
  } catch (error) {
    console.error('UPDATE FIXED MONTHLY COST ERROR:', error);

    if (error instanceof Error && error.message === 'Monthly cost not found') {
      throw error;
    }

    throw new Error('Failed to update fixed monthly cost');
  }
};

const deleteMonthlyCost = async (id: string) => {
  try {
    const result = await MonthlyCost.findOneAndDelete({ id });

    if (!result) {
      throw new Error('Monthly cost not found');
    }

    return result;
  } catch (error) {
    console.error('DELETE FIXED MONTHLY COST ERROR:', error);

    if (error instanceof Error && error.message === 'Monthly cost not found') {
      throw error;
    }

    throw new Error('Failed to delete fixed monthly cost');
  }
};

export const monthlyCostService = {
  createMonthlyCost,
  getAllMonthlyCosts,
  getSingleMonthlyCost,
  updateMonthlyCost,
  deleteMonthlyCost,
};
