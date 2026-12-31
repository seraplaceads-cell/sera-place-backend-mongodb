
import { Types } from 'mongoose';

import Wholesale, { IWholesale } from './wholesale.model';
import { WholesalePayload, WholesaleQuery } from './wholesale.interface';

const toDecimal = (value: number | string) =>
  Types.Decimal128.fromString(String(value));

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createWholesale = async (payload: WholesalePayload) => {
  try {
    const result = await Wholesale.create({
      date: new Date(payload.date),
      description: payload.description,
      amount: toDecimal(payload.amount),
      status: payload.status ?? 'UNPAID',
      productName: payload.productName,
      quantity: payload.quantity,
      priceRmb: toDecimal(payload.priceRmb),
      priceTaka: toDecimal(payload.priceTaka),
      weight: toDecimal(payload.weight),
      costPerKg: toDecimal(payload.costPerKg),
      shipping: toDecimal(payload.shipping),
      courierChina: payload.courierChina,
      note: payload.note,
      onePairPrice: toDecimal(payload.onePairPrice),
      salePrice: toDecimal(payload.salePrice),
      loss: toDecimal(payload.loss ?? 0),
      profit: toDecimal(payload.profit ?? 0),
    });

    return result;
  } catch (error) {
    console.error('CREATE WHOLESALE ERROR:', error);
    throw new Error('Failed to create wholesale');
  }
};

const getAllWholesales = async (query: WholesaleQuery) => {
  try {
    const {
      search,
      status,
      productName,
      courierChina,
      page = '1',
      limit = '10',
    } = query;

    const currentPage = Math.max(Number(page) || 1, 1);
    const currentLimit = Math.max(Number(limit) || 10, 1);
    const skip = (currentPage - 1) * currentLimit;

   const where: Record<string, any> = {};

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');

      where.$or = [
        { description: regex },
        { productName: regex },
        { courierChina: regex },
        { note: regex },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (productName) {
      where.productName = {
        $regex: escapeRegex(productName),
        $options: 'i',
      };
    }

    if (courierChina) {
      where.courierChina = {
        $regex: escapeRegex(courierChina),
        $options: 'i',
      };
    }

    const [
      data,
      total,
      totalWholesales,
      paid,
      unpaid,
      amountSummary,
      shippingSummary,
      quantitySummary,
      weightSummary,
      profitSummary,
      lossSummary,
    ] = await Promise.all([
      Wholesale.find(where)
        .sort({ date: -1 })
        .skip(skip)
        .limit(currentLimit),

      Wholesale.countDocuments(where),

      Wholesale.countDocuments(),

      Wholesale.countDocuments({ status: 'PAID' }),

      Wholesale.countDocuments({ status: 'UNPAID' }),

      Wholesale.aggregate([
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),

      Wholesale.aggregate([
        { $group: { _id: null, total: { $sum: '$shipping' } } },
      ]),

      Wholesale.aggregate([
        { $group: { _id: null, total: { $sum: '$quantity' } } },
      ]),

      Wholesale.aggregate([
        { $group: { _id: null, total: { $sum: '$weight' } } },
      ]),

      Wholesale.aggregate([
        { $group: { _id: null, total: { $sum: '$profit' } } },
      ]),

      Wholesale.aggregate([
        { $group: { _id: null, total: { $sum: '$loss' } } },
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
        totalWholesales,
        paid,
        unpaid,
        totalAmount: Number(amountSummary[0]?.total?.toString() ?? 0),
        totalShipping: Number(shippingSummary[0]?.total?.toString() ?? 0),
        totalQuantity: quantitySummary[0]?.total ?? 0,
        totalWeight: Number(weightSummary[0]?.total?.toString() ?? 0),
        totalProfit: Number(profitSummary[0]?.total?.toString() ?? 0),
        totalLoss: Number(lossSummary[0]?.total?.toString() ?? 0),
      },
    };
  } catch (error) {
    console.error('GET WHOLESALES ERROR:', error);
    throw new Error('Failed to fetch wholesales');
  }
};

const getSingleWholesale = async (id: string) => {
  try {
    return await Wholesale.findOne({ id });
  } catch (error) {
    console.error('GET SINGLE WHOLESALE ERROR:', error);
    throw new Error('Failed to fetch wholesale');
  }
};

const updateWholesale = async (
  id: string,
  payload: Partial<WholesalePayload>,
) => {
  try {
    const data: Record<string, unknown> = { ...payload };

    if (payload.date) {
      data.date = new Date(payload.date);
    }

    const decimalFields = [
      'amount',
      'priceRmb',
      'priceTaka',
      'weight',
      'costPerKg',
      'shipping',
      'onePairPrice',
      'salePrice',
      'loss',
      'profit',
    ] as const;

    for (const field of decimalFields) {
      const value = payload[field];

      if (value !== undefined) {
        data[field] = toDecimal(value);
      }
    }

    return await Wholesale.findOneAndUpdate(
      { id },
      { $set: data },
      { new: true, runValidators: true },
    );
  } catch (error) {
    console.error('UPDATE WHOLESALE ERROR:', error);
    throw new Error('Failed to update wholesale');
  }
};

const deleteWholesale = async (id: string) => {
  try {
    return await Wholesale.findOneAndDelete({ id });
  } catch (error) {
    console.error('DELETE WHOLESALE ERROR:', error);
    throw new Error('Failed to delete wholesale');
  }
};

export const wholesaleService = {
  createWholesale,
  getAllWholesales,
  getSingleWholesale,
  updateWholesale,
  deleteWholesale,
};
