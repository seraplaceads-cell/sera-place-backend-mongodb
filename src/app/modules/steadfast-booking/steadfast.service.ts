
import mongoose from 'mongoose';

import { Order } from '../orders/order.model';
import { OrderItem } from '../orders/order-item.model';
import {
  updateProductStock,
  StockOrderItem,
} from '../orders/order-stock.service';

const BASE_URL =
  process.env.STEADFAST_BASE_URL || 'https://portal.packzy.com/api/v1';

const API_KEY = process.env.STEADFAST_API_KEY;
const SECRET_KEY = process.env.STEADFAST_SECRET_KEY;

const getHeaders = () => {
  if (!API_KEY || !SECRET_KEY) {
    throw new Error('Steadfast API credentials are missing');
  }

  return {
    'Api-Key': API_KEY,
    'Secret-Key': SECRET_KEY,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
};

const steadfastRequest = async <T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> => {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...getHeaders(),
      ...options.headers,
    },
    signal: AbortSignal.timeout(30000),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.message || `Steadfast API error: ${response.status}`);
  }

  return data as T;
};

/**
 * CREATE PARCEL
 */
const createSteadfastParcel = async (orderId: string) => {
  const order = await Order.findOne({ id: orderId }).lean();

  if (!order) {
    throw new Error('Order not found');
  }

  if (order.courierBookingState === 'BOOKING') {
    throw new Error('Parcel booking is already processing');
  }

  if (order.stockRestoredAt) {
    throw new Error('Returned order cannot be booked again');
  }

  // Prevent concurrent booking requests.
  const locked = await Order.updateOne(
    {
      id: orderId,
      consignmentId: null,
      courierBookingState: 'NOT_BOOKED',
    },
    {
      $set: {
        courierBookingState: 'BOOKING',
      },
    },
  );

  if (locked.modifiedCount === 0) {
    throw new Error('Order booking is already processing or completed');
  }

  try {
    const items = await OrderItem.find({ orderId }).lean();

    const itemDescription = items
      .map(item => {
        const productName = item.name.split('\n')[0].slice(0, 30);

        const details = [
          item.size ? `Size: ${item.size}` : null,
          item.color ? `Color: ${item.color}` : null,
        ]
          .filter(Boolean)
          .join(', ');

        return `${productName} (${details || 'No variant'}) x ${item.quantity}`;
      })
      .join(' | ');

    const codAmount =
      items.reduce((total, item) => {
        return total + Number(item.price) * item.quantity;
      }, 0) + Number(order.shippingFee || 0);

    const result = await steadfastRequest<any>('/create_order', {
      method: 'POST',
      body: JSON.stringify({
        invoice: order.id,
        recipient_name: order.name,
        recipient_phone: order.phone,
        recipient_address: `${order.address}, ${order.thana}, ${order.district}`,
        cod_amount: codAmount,
        note: order.note || '',
        item_description: itemDescription,
      }),
    });

    const consignment = result.consignment || result.data || result;

    if (!consignment.consignment_id) {
      throw new Error(
        result.message || 'Steadfast did not return a consignment ID',
      );
    }

    await Order.updateOne(
      {
        id: orderId,
        courierBookingState: 'BOOKING',
      },
      {
        $set: {
          status: 'BOOKED',
          courierName: 'STEADFAST',
          consignmentId: String(consignment.consignment_id),
          trackingCode: consignment.tracking_code
            ? String(consignment.tracking_code)
            : null,
          courierStatus: 'pending',
          courierBookingState: 'BOOKED',
          courierCreatedAt: new Date(),
        },
      },
    );

    const updatedOrder = await Order.findOne({ id: orderId }).lean();

    return {
      ...updatedOrder,
      items,
    };
  } catch (error) {
    /*
     * Do not automatically reset BOOKING and retry.
     * A timeout may happen after Steadfast creates the parcel.
     * Retrying blindly could create duplicate parcels.
     */
    throw error;
  }
};

/**
 * GET PARCEL STATUS FROM STEADFAST
 */
const getSteadfastParcelStatus = async (consignmentId: string) => {
  return steadfastRequest<any>(
    `/status_with_return_status_by_cid/${encodeURIComponent(consignmentId)}`,
  );
};

/**
 * RETURN RECEIVED STATUS CHECK
 */
const isReturnReceived = (status: string) => {
  return status.toLowerCase().includes('return_received');
};

/**
 * MAP COURIER STATUS TO WEBSITE STATUS
 */
const mapOrderStatus = (status: string) => {
  const value = status.toLowerCase();

  if (value === 'delivered') return 'DELIVERED';

  if (value === 'partial_delivered') return 'PARTIAL';

  if (value === 'cancelled' || value.includes('cancelled_return')) {
    return 'CANCELLED';
  }

  return null;
};

/**
 * SINGLE STATUS HANDLER
 *
 * Used by both Webhook and Cron.
 */
const processSteadfastStatus = async (payload: {
  invoice?: string;
  consignment_id?: string | number;
  delivery_status?: string;
  return_status?: string;
}) => {
  const consignmentId = payload.consignment_id
    ? String(payload.consignment_id)
    : undefined;

  const invoice = payload.invoice;

  if (!consignmentId && !invoice) {
    throw new Error('Invoice or consignment ID is required');
  }

  const order = await Order.findOne({
    $or: [
      ...(consignmentId ? [{ consignmentId }] : []),
      ...(invoice ? [{ id: invoice }] : []),
    ],
  }).lean();

  if (!order) {
    throw new Error('Order not found for this courier parcel');
  }

  // Return status has priority over delivery status.
  const courierStatus = payload.return_status || payload.delivery_status;

  if (!courierStatus) {
    return order;
  }

  const normalizedStatus = courierStatus.toLowerCase();
  const websiteStatus = mapOrderStatus(normalizedStatus);
  const returnReceived = isReturnReceived(normalizedStatus);

  const session = await mongoose.startSession();

  let updatedOrder: any;

  try {
    await session.withTransaction(async () => {
      const latestOrder = await Order.findOne({
        id: order.id,
      }).session(session);

      if (!latestOrder) {
        throw new Error('Order not found');
      }

      const items = await OrderItem.find({
        orderId: latestOrder.id,
      }).session(session);

      /*
       * STOCK RESTORE:
       * Only when physical return is confirmed.
       * stockRestoredAt prevents duplicate restoration.
       */
      if (returnReceived && !latestOrder.stockRestoredAt) {
        const stockItems: StockOrderItem[] = items.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
          size: item.size,
          color: item.color,
        }));

        await updateProductStock(session, stockItems, 'INCREASE');

        await Order.updateOne(
          {
            id: latestOrder.id,
            stockRestoredAt: null,
          },
          {
            $set: {
              stockRestoredAt: new Date(),
            },
          },
          { session },
        );
      }

      await Order.updateOne(
        {
          id: latestOrder.id,
        },
        {
          $set: {
            courierStatus: normalizedStatus,
            courierLastSyncedAt: new Date(),
            ...(websiteStatus ? { status: websiteStatus } : {}),
          },
        },
        { session },
      );

      updatedOrder = {
        ...latestOrder.toObject(),
        courierStatus: normalizedStatus,
        courierLastSyncedAt: new Date(),
        ...(websiteStatus ? { status: websiteStatus } : {}),
        ...(returnReceived && !latestOrder.stockRestoredAt
          ? { stockRestoredAt: new Date() }
          : {}),
        items: items.map(item => item.toObject()),
      };
    });

    return updatedOrder;
  } finally {
    await session.endSession();
  }
};

/**
 * WEBHOOK HANDLER
 */
const handleSteadfastWebhook = async (payload: any) => {
  const invoice = payload.invoice || payload.consignment?.invoice;

  const consignmentId =
    payload.consignment_id || payload.consignment?.consignment_id;

  const deliveryStatus = payload.delivery_status || payload.status;

  const returnStatus =
    payload.return_status || payload.consignment?.return_status;

  return processSteadfastStatus({
    invoice,
    consignment_id: consignmentId,
    delivery_status: deliveryStatus,
    return_status: returnStatus,
  });
};

/**
 * BACKUP SYNC
 */
const syncSteadfastOrders = async () => {
  const orders = await Order.find({
    courierName: 'STEADFAST',
    courierBookingState: 'BOOKED',
    consignmentId: { $ne: null },
  })
    .select('id consignmentId')
    .lean();

  for (const order of orders) {
    try {
      if (!order.consignmentId) continue;

      const result = await getSteadfastParcelStatus(order.consignmentId);

      await processSteadfastStatus({
        invoice: order.id,
        consignment_id: order.consignmentId,
        delivery_status: result.delivery_status,
        return_status: result.return_status,
      });
    } catch (error) {
      console.error(`Steadfast sync failed for ${order.id}:`, error);
    }
  }

  return {
    checked: orders.length,
  };
};

/**
 * BALANCE
 */
const getSteadfastBalance = async () => {
  return steadfastRequest<any>('/get_balance');
};

/**
 * RESET STEADFAST BOOKING
 *
 * Only use after confirming the parcel
 * has been deleted/cancelled in Steadfast.
 */
const resetSteadfastBooking = async (orderId: string) => {
  const order = await Order.findOne({ id: orderId });

  if (!order) {
    throw new Error('Order not found');
  }

  if (order.courierBookingState === 'BOOKING') {
    throw new Error('Parcel booking is currently processing');
  }

  if (order.courierName !== 'STEADFAST') {
    throw new Error('This order is not booked with Steadfast');
  }

  await Order.updateOne(
    { id: orderId },
    {
      $set: {
        courierName: null,
        consignmentId: null,
        trackingCode: null,
        courierStatus: null,
        courierBookingState: 'NOT_BOOKED',
        courierCreatedAt: null,
        courierLastSyncedAt: null,
      },
    },
  );

  return Order.findOne({ id: orderId });
};

export const SteadfastService = {
  createSteadfastParcel,
  getSteadfastParcelStatus,
  handleSteadfastWebhook,
  processSteadfastStatus,
  syncSteadfastOrders,
  getSteadfastBalance,
  resetSteadfastBooking,
};
