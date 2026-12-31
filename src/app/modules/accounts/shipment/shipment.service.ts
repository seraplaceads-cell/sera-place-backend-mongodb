import mongoose from 'mongoose';

import Shipment from './shipment.model';
import { ShipmentPayload, ShipmentQuery } from './shipment.interface';

const toDecimal = (value: number) =>
  mongoose.Types.Decimal128.fromString(String(value));

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createShipment = async (payload: ShipmentPayload) => {
  try {
    const result = await Shipment.create({
      date: new Date(payload.date),
      description: payload.description ?? null,
      amount: toDecimal(payload.amount),
      status: payload.status,
      productName: payload.productName,
      quantity: payload.quantity,
      shippingCompany: payload.shippingCompany,
      weight: toDecimal(payload.weight),
      perKgRate: toDecimal(payload.perKgRate),
      shippingCharge: toDecimal(payload.shippingCharge),
      billingStatus: payload.billingStatus,
      shippingStatus: payload.shippingStatus,
      receivingDate: payload.receivingDate
        ? new Date(payload.receivingDate)
        : null,
      investorName: payload.investorName ?? null,
    });

    return result;
  } catch (error) {
    console.error('CREATE SHIPMENT ERROR:', error);
    throw new Error('Failed to create shipment');
  }
};

const getAllShipments = async (query: ShipmentQuery) => {
  try {
    const {
      search,
      status,
      billingStatus,
      shippingStatus,
      investorName,
      shippingCompany,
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
        { shippingCompany: regex },
        { investorName: regex },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (billingStatus) {
      where.billingStatus = billingStatus;
    }

    if (shippingStatus) {
      where.shippingStatus = shippingStatus;
    }

    if (investorName) {
      where.investorName = {
        $regex: escapeRegex(investorName),
        $options: 'i',
      };
    }

    if (shippingCompany) {
      where.shippingCompany = {
        $regex: escapeRegex(shippingCompany),
        $options: 'i',
      };
    }

    const [
      data,
      total,
      totalShipments,
      paid,
      unpaid,
      processing,
      completed,
      amountSummary,
      shippingChargeSummary,
      quantitySummary,
      weightSummary,
    ] = await Promise.all([
      Shipment.find(where)
        .sort({ date: -1 })
        .skip(skip)
        .limit(currentLimit),

      Shipment.countDocuments(where),

      Shipment.countDocuments(),

      Shipment.countDocuments({ billingStatus: 'PAID' }),

      Shipment.countDocuments({ billingStatus: 'UNPAID' }),

      Shipment.countDocuments({ shippingStatus: 'PROCESSING' }),

      Shipment.countDocuments({ shippingStatus: 'COMPLETED' }),

      Shipment.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: '$amount' },
          },
        },
      ]),

      Shipment.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: '$shippingCharge' },
          },
        },
      ]),

      Shipment.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: '$quantity' },
          },
        },
      ]),

      Shipment.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: '$weight' },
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
        totalShipments,
        paid,
        unpaid,
        processing,
        completed,
        totalAmount: Number(amountSummary[0]?.total?.toString() ?? 0),
        totalShippingCharge: Number(
          shippingChargeSummary[0]?.total?.toString() ?? 0,
        ),
        totalQuantity: quantitySummary[0]?.total ?? 0,
        totalWeight: Number(weightSummary[0]?.total?.toString() ?? 0),
      },
    };
  } catch (error) {
    console.error('GET SHIPMENTS ERROR:', error);
    throw new Error('Failed to fetch shipments');
  }
};

const getSingleShipment = async (id: string) => {
  try {
    return await Shipment.findOne({ id });
  } catch (error) {
    console.error('GET SINGLE SHIPMENT ERROR:', error);
    throw new Error('Failed to fetch shipment');
  }
};

const updateShipment = async (
  id: string,
  payload: Partial<ShipmentPayload>,
) => {
  try {
    const data: Record<string, any> = { ...payload };

    if (payload.date) {
      data.date = new Date(payload.date);
    }

    if (payload.receivingDate) {
      data.receivingDate = new Date(payload.receivingDate);
    }

    if (payload.amount !== undefined) {
      data.amount = toDecimal(payload.amount);
    }

    if (payload.weight !== undefined) {
      data.weight = toDecimal(payload.weight);
    }

    if (payload.perKgRate !== undefined) {
      data.perKgRate = toDecimal(payload.perKgRate);
    }

    if (payload.shippingCharge !== undefined) {
      data.shippingCharge = toDecimal(payload.shippingCharge);
    }

    return await Shipment.findOneAndUpdate(
      { id },
      { $set: data },
      {
        new: true,
        runValidators: true,
      },
    );
  } catch (error) {
    console.error('UPDATE SHIPMENT ERROR:', error);
    throw new Error('Failed to update shipment');
  }
};

const deleteShipment = async (id: string) => {
  try {
    return await Shipment.findOneAndDelete({ id });
  } catch (error) {
    console.error('DELETE SHIPMENT ERROR:', error);
    throw new Error('Failed to delete shipment');
  }
};

export const shipmentService = {
  createShipment,
  getAllShipments,
  getSingleShipment,
  updateShipment,
  deleteShipment,
};