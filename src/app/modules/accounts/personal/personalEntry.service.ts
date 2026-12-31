import mongoose from 'mongoose';

import PersonalEntry from './personalEntry.model';
import { CreatePersonalEntryPayload } from './personalEntry.types';

const createPersonalEntry = async (payload: CreatePersonalEntryPayload) => {
  const {
    date,
    description,
    amount,
    status,
    type,
    quantity,
    priceRmb,
    shippingCharge,
    paidReceivedBy,
    platform,
    clearanceStatus,
  } = payload;

  const result = await PersonalEntry.create({
    date: new Date(date),
    description,
    amount: mongoose.Types.Decimal128.fromString(String(amount)),
    status,
    type,
    quantity: quantity ?? null,
    priceRmb:
      priceRmb != null
        ? mongoose.Types.Decimal128.fromString(String(priceRmb))
        : null,
    shippingCharge:
      shippingCharge != null
        ? mongoose.Types.Decimal128.fromString(String(shippingCharge))
        : null,
    paidReceivedBy: paidReceivedBy ?? null,
    platform: platform ?? null,
    clearanceStatus: clearanceStatus ?? 'PENDING',
    accountType: 'PERSONAL',
  });

  return result;
};

interface GetAllPersonalEntriesParams {
  page?: number;
  limit?: number;
}

const getAllPersonalEntries = async (
  params: GetAllPersonalEntriesParams = {},
) => {
  const page = Math.max(Number(params.page) || 1, 1);
  const limit = Math.max(Number(params.limit) || 10, 1);

  const skip = (page - 1) * limit;

  const [entries, total, statusSummary] = await Promise.all([
    PersonalEntry.find()
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit),

    PersonalEntry.countDocuments(),

    PersonalEntry.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const summary = {
    totalEntries: total,
    paid: 0,
    unpaid: 0,
    received: 0,
  };

  statusSummary.forEach(item => {
    switch (item._id) {
      case 'PAID':
        summary.paid = item.count;
        break;

      case 'UNPAID':
        summary.unpaid = item.count;
        break;

      case 'RECEIVED':
        summary.received = item.count;
        break;
    }
  });

  const totalPages = Math.ceil(total / limit);

  const meta = {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };

  return {
    data: entries,
    meta,
    summary,
  };
};

const getSinglePersonalEntry = async (id: string) => {
  return PersonalEntry.findOne({ id });
};

const updatePersonalEntry = async (
  id: string,
  payload: Partial<CreatePersonalEntryPayload>,
) => {
  const data: Record<string, unknown> = {
    ...payload,
  };

  if (payload.date) {
    data.date = new Date(payload.date);
  }

  if (payload.amount !== undefined) {
    data.amount = mongoose.Types.Decimal128.fromString(
      String(payload.amount),
    );
  }

  if (payload.priceRmb !== undefined) {
    data.priceRmb =
      payload.priceRmb != null
        ? mongoose.Types.Decimal128.fromString(String(payload.priceRmb))
        : null;
  }

  if (payload.shippingCharge !== undefined) {
    data.shippingCharge =
      payload.shippingCharge != null
        ? mongoose.Types.Decimal128.fromString(
            String(payload.shippingCharge),
          )
        : null;
  }

  return PersonalEntry.findOneAndUpdate({ id }, { $set: data }, {
    new: true,
    runValidators: true,
  });
};

const deletePersonalEntry = async (id: string) => {
  return PersonalEntry.findOneAndDelete({ id });
};

export const PersonalEntryService = {
  createPersonalEntry,
  getAllPersonalEntries,
  getSinglePersonalEntry,
  updatePersonalEntry,
  deletePersonalEntry,
};

export default {
  getAllPersonalEntries,
};