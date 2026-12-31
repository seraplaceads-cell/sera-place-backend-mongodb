import mongoose from 'mongoose';

import SteadfastWithdrawal from './steadfast-withdrawal.model';

import {
  ISteadfastWithdrawal,
  SteadfastWithdrawalQuery,
} from './steadfast-withdrawal.interface';

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createWithdrawal = async (payload: ISteadfastWithdrawal) => {
  try {
    const result = await SteadfastWithdrawal.create({
      date: new Date(payload.date),
      description: payload.description,
      amount: mongoose.Types.Decimal128.fromString(
        String(payload.amount),
      ),
      status: payload.status,
      withdrawBy: payload.withdrawBy,
      paymentMethod: payload.paymentMethod,
      clearanceStatus: payload.clearanceStatus ?? 'PENDING',
    });

    return result;
  } catch (error) {
    console.error('CREATE STEADFAST WITHDRAWAL ERROR:', error);
    throw new Error('Failed to create Steadfast withdrawal');
  }
};

const getAllWithdrawals = async (query: SteadfastWithdrawalQuery) => {
  try {
    const {
      search,
      status,
      clearanceStatus,
      withdrawBy,
      page = 1,
      limit = 10,
    } = query;

    const currentPage = Math.max(Number(page) || 1, 1);
    const currentLimit = Math.max(Number(limit) || 10, 1);
    const skip = (currentPage - 1) * currentLimit;

    const where: Record<string, any> = {};

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');

      where.$or = [
        { description: regex },
        { paymentMethod: regex },
        { withdrawBy: regex },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (clearanceStatus) {
      where.clearanceStatus = clearanceStatus;
    }

    if (withdrawBy) {
      where.withdrawBy = {
        $regex: escapeRegex(withdrawBy),
        $options: 'i',
      };
    }

    const [data, total, paid, unpaid, totalAmount] = await Promise.all([
      SteadfastWithdrawal.find(where)
        .sort({ date: -1 })
        .skip(skip)
        .limit(currentLimit),

      SteadfastWithdrawal.countDocuments(where),

      SteadfastWithdrawal.countDocuments({
        ...where,
        status: 'PAID',
      }),

      SteadfastWithdrawal.countDocuments({
        ...where,
        status: 'UNPAID',
      }),

      SteadfastWithdrawal.aggregate([
        { $match: where },
        {
          $group: {
            _id: null,
            total: { $sum: '$amount' },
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
        totalWithdrawals: total,
        paid,
        unpaid,
        totalAmount: Number(totalAmount[0]?.total?.toString() ?? 0),
      },
    };
  } catch (error) {
    console.error('GET STEADFAST WITHDRAWALS ERROR:', error);
    throw new Error('Failed to fetch Steadfast withdrawals');
  }
};

const getSingleWithdrawal = async (id: string) => {
  try {
    const result = await SteadfastWithdrawal.findOne({ id });

    if (!result) {
      throw new Error('Steadfast withdrawal not found');
    }

    return result;
  } catch (error) {
    console.error('GET SINGLE STEADFAST WITHDRAWAL ERROR:', error);
    throw new Error('Failed to fetch Steadfast withdrawal');
  }
};

const updateWithdrawal = async (
  id: string,
  payload: Partial<ISteadfastWithdrawal>,
) => {
  try {
    const data: Record<string, any> = { ...payload };

    if (payload.date) {
      data.date = new Date(payload.date);
    }

    if (payload.amount !== undefined) {
      data.amount = mongoose.Types.Decimal128.fromString(
        String(payload.amount),
      );
    }

    return await SteadfastWithdrawal.findOneAndUpdate(
      { id },
      { $set: data },
      {
        new: true,
        runValidators: true,
      },
    );
  } catch (error) {
    console.error('UPDATE STEADFAST WITHDRAWAL ERROR:', error);
    throw new Error('Failed to update Steadfast withdrawal');
  }
};

const deleteWithdrawal = async (id: string) => {
  try {
    return await SteadfastWithdrawal.findOneAndDelete({ id });
  } catch (error) {
    console.error('DELETE STEADFAST WITHDRAWAL ERROR:', error);
    throw new Error('Failed to delete Steadfast withdrawal');
  }
};

export const SteadfastWithdrawalService = {
  createWithdrawal,
  getAllWithdrawals,
  getSingleWithdrawal,
  updateWithdrawal,
  deleteWithdrawal,
};