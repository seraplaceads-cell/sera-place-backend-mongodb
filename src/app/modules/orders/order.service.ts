
import mongoose, { type ClientSession } from 'mongoose';

import { Order, type OrderStatus } from './order.model';
import { OrderItem } from './order-item.model';
import {
  updateProductStock,
  type StockOrderItem,
} from './order-stock.service';
import type { ICheckoutItem } from './order.interface';

import { Product } from '../products/product.model';
import User from '../user/user.model';

type GetAllOrdersParams = {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
};

const VALID_ORDER_STATUSES: OrderStatus[] = [
  'PENDING',
  'BOOKED',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'PARTIAL',
];

// ==============================
// TRANSACTION HELPER
// ==============================

const withTransaction = async <T>(
  callback: (session: ClientSession) => Promise<T>,
): Promise<T> => {
  const session = await mongoose.startSession();

  try {
    let result!: T;

    await session.withTransaction(async () => {
      result = await callback(session);
    });

    return result;
  } finally {
    await session.endSession();
  }
};

// ==============================
// ORDER RESPONSE HELPER
// ==============================

const attachOrderRelations = async (
  orders: any[],
  includeProducts = false,
) => {
  if (orders.length === 0) {
    return [];
  }

  const orderIds = orders.map(order => order.id);

  const items = await OrderItem.find({
    orderId: { $in: orderIds },
  }).lean();

  const userIds = [
    ...new Set(
      orders
        .map(order => order.userId)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  const users = userIds.length
    ? await User.find({ id: { $in: userIds } })
        .select('id name email phone avatar')
        .lean()
    : [];

  const itemMap = new Map<string, typeof items>();

  for (const item of items) {
    const existing = itemMap.get(item.orderId) || [];
    existing.push(item);
    itemMap.set(item.orderId, existing);
  }

  const userMap = new Map(users.map(user => [user.id, user]));

  if (!includeProducts) {
    return orders.map(order => ({
      ...order,
      items: itemMap.get(order.id) || [],
      user: order.userId ? userMap.get(order.userId) || null : null,
    }));
  }

  const productIds = [
    ...new Set(items.map(item => item.productId)),
  ];

  const products = productIds.length
    ? await Product.find({ id: { $in: productIds } }).lean()
    : [];

  const productMap = new Map(
    products.map(product => [product.id, product]),
  );

  return orders.map(order => ({
    ...order,
    items: (itemMap.get(order.id) || []).map(item => ({
      ...item,
      product: productMap.get(item.productId) || null,
    })),
    user: order.userId ? userMap.get(order.userId) || null : null,
  }));
};

// ==============================
// BUY NOW
// ==============================

const createBuyNowOrder = async (
  userId: string | undefined,
  productId: string,
  quantity: number,
  name: string,
  phone: string,
  district: string,
  thana: string,
  address: string,
  note: string | undefined,
  isInsideDhaka: boolean,
  size?: string | null,
  color?: string | null,
) => {
  try {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error('Invalid product quantity');
    }

    const product = await Product.findOne({ id: productId }).lean();

    if (!product) {
      throw new Error('Product not found');
    }

    const unitPrice = product.specialPrice ?? product.price;
    const subtotal = unitPrice * quantity;
    const shippingFee = isInsideDhaka ? 90 : 130;

    return await withTransaction(async session => {
      await updateProductStock(
        session,
        [
          {
            productId: product.id,
            quantity,
            size,
            color,
          },
        ],
        'DECREASE',
      );

      const [order] = await Order.create(
        [
          {
            ...(userId ? { userId } : {}),
            total: subtotal + shippingFee,
            name,
            phone,
            district,
            thana,
            address,
            note: note || null,
            isInsideDhaka,
            shippingFee,
          },
        ],
        { session },
      );

      const [item] = await OrderItem.create(
        [
          {
            orderId: order.id,
            productId: product.id,
            name: product.name,
            price: unitPrice,
            quantity,
            size: size || null,
            color: color || null,
          },
        ],
        { session },
      );

      return {
        ...order.toObject(),
        items: [item.toObject()],
      };
    });
  } catch (error) {
    console.error('Create buy now order error:', error);
    throw error;
  }
};

// ==============================
// CART CHECKOUT
// ==============================

const checkoutCart = async (
  userId: string,
  name: string,
  phone: string,
  district: string,
  thana: string,
  address: string,
  note: string | undefined,
  isInsideDhaka: boolean,
  items: ICheckoutItem[],
) => {
  try {
    if (!items || items.length === 0) {
      throw new Error('No products selected');
    }

    for (const item of items) {
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        throw new Error(`Invalid quantity for ${item.name}`);
      }
    }

    const shippingFee = isInsideDhaka ? 90 : 130;

    const subtotal = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );

    return await withTransaction(async session => {
      await updateProductStock(
        session,
        items.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
          size: item.size,
          color: item.color,
        })),
        'DECREASE',
      );

      const [order] = await Order.create(
        [
          {
            userId,
            name,
            phone,
            district,
            thana,
            address,
            note: note || null,
            isInsideDhaka,
            shippingFee,
            total: subtotal + shippingFee,
          },
        ],
        { session },
      );

      const orderItems = await OrderItem.insertMany(
        items.map(item => ({
          orderId: order.id,
          productId: item.productId,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          size: item.size || null,
          color: item.color || null,
        })),
        { session },
      );

      return {
        ...order.toObject(),
        items: orderItems.map(item => item.toObject()),
      };
    });
  } catch (error) {
    console.error('Checkout cart error:', error);
    throw error;
  }
};

// ==============================
// GET USER ORDERS
// ==============================

const getUserOrders = async (userId: string) => {
  try {
    const orders = await Order.find({ userId })
      .sort({ createdAt: -1 })
      .lean();

    return attachOrderRelations(orders);
  } catch (error) {
    console.error('Get user orders error:', error);
    throw new Error('Failed to get user orders');
  }
};

// ==============================
// GET ALL ORDERS
// ==============================

const getAllOrders = async ({
  page = 1,
  limit = 10,
  search = '',
  status,
}: GetAllOrdersParams = {}) => {
  try {
    const currentPage = Math.max(Number(page) || 1, 1);
    const perPage = Math.min(Math.max(Number(limit) || 10, 1), 100);
    const skip = (currentPage - 1) * perPage;

    const filter: Record<string, any> = {};

    if (status) {
      if (!VALID_ORDER_STATUSES.includes(status as OrderStatus)) {
        throw new Error('Invalid order status');
      }

      filter.status = status;
    }

    const searchValue = search.trim();

    if (searchValue) {
      const escaped = searchValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');

      const matchingUsers = await User.find({
        $or: [
          { name: regex },
          { email: regex },
          { phone: regex },
        ],
      })
        .select('id')
        .lean();

      const matchingUserIds = matchingUsers.map(user => user.id);

      filter.$or = [
        { name: regex },
        { phone: regex },
        { district: regex },
        { thana: regex },
        { address: regex },
        { userId: { $in: matchingUserIds } },
      ];
    }

    const [
      rawOrders,
      total,
      totalPending,
      totalShipped,
      totalDelivered,
      totalCancelled,
      totalPartial,
    ] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(perPage)
        .lean(),

      Order.countDocuments(filter),
      Order.countDocuments({ status: 'PENDING' }),
      Order.countDocuments({ status: 'SHIPPED' }),
      Order.countDocuments({ status: 'DELIVERED' }),
      Order.countDocuments({ status: 'CANCELLED' }),
      Order.countDocuments({ status: 'PARTIAL' }),
    ]);

    const orders = await attachOrderRelations(rawOrders);

    const totalPages = Math.ceil(total / perPage);

    return {
      orders,

      meta: {
        page: currentPage,
        limit: perPage,
        total,
        totalPages,
        hasNextPage: currentPage < totalPages,
        hasPreviousPage: currentPage > 1,
      },

      summary: {
        totalOrders: total,
        totalPending,
        totalShipped,
        totalDelivered,
        totalCancelled,
        totalPartial,
      },
    };
  } catch (error) {
    console.error('Get all orders error:', error);

    if (error instanceof Error && error.message === 'Invalid order status') {
      throw error;
    }

    throw new Error('Failed to get all orders');
  }
};

// ==============================
// GET SINGLE ORDER
// ==============================

const getSingleOrder = async (orderId: string) => {
  try {
    if (!orderId) {
      throw new Error('Order ID is required');
    }

    const order = await Order.findOne({ id: orderId }).lean();

    if (!order) {
      throw new Error('Order not found');
    }

    const [result] = await attachOrderRelations([order], true);

    return result;
  } catch (error) {
    console.error('Get single order error:', error);

    if (
      error instanceof Error &&
      ['Order ID is required', 'Order not found'].includes(error.message)
    ) {
      throw error;
    }

    throw new Error('Failed to get single order');
  }
};

// ==============================
// UPDATE ORDER STATUS
// ==============================

export const updateOrderStatus = async (
  orderId: string,
  status: OrderStatus,
) => {
  try {
    if (!orderId) {
      throw new Error('Order ID is required');
    }

    if (!VALID_ORDER_STATUSES.includes(status)) {
      throw new Error('Invalid order status');
    }

    return await withTransaction(async session => {
      const existingOrder = await Order.findOne({ id: orderId })
        .session(session)
        .lean();

      if (!existingOrder) {
        throw new Error('Order not found');
      }

      if (existingOrder.status === status) {
        const [result] = await attachOrderRelations([existingOrder]);
        return result;
      }

      const items = await OrderItem.find({
        orderId,
      })
        .session(session)
        .lean();

      const stockItems: StockOrderItem[] = items.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
      }));

      if (status === 'CANCELLED') {
        await updateProductStock(session, stockItems, 'INCREASE');
      }

      if (
        existingOrder.status === 'CANCELLED' &&
        status !== 'CANCELLED'
      ) {
        await updateProductStock(session, stockItems, 'DECREASE');
      }

      const updatedOrder = await Order.findOneAndUpdate(
        { id: orderId },
        { $set: { status } },
        { new: true, session },
      ).lean();

      if (!updatedOrder) {
        throw new Error('Order not found');
      }

      const [result] = await attachOrderRelations([updatedOrder]);

      return result;
    });
  } catch (error) {
    console.error('Update order status error:', error);

    if (
      error instanceof Error &&
      [
        'Order ID is required',
        'Invalid order status',
        'Order not found',
      ].includes(error.message)
    ) {
      throw error;
    }

    throw new Error(
      error instanceof Error ? error.message : 'Failed to update order status',
    );
  }
};

// ==============================
// UPDATE ORDER
// ==============================

const updateOrder = async (
  orderId: string,
  payload: Partial<{
    name: string;
    phone: string;
    district: string;
    thana: string;
    address: string;
    note: string | null;
    status: OrderStatus;
    isInsideDhaka: boolean;
  }>,
) => {
  try {
    if (!orderId) {
      throw new Error('Order ID is required');
    }

    if (
      payload.status !== undefined &&
      !VALID_ORDER_STATUSES.includes(payload.status)
    ) {
      throw new Error('Invalid order status');
    }

    return await withTransaction(async session => {
      const existingOrder = await Order.findOne({ id: orderId })
        .session(session)
        .lean();

      if (!existingOrder) {
        throw new Error('Order not found');
      }

      const newStatus = payload.status ?? existingOrder.status;

      if (newStatus !== existingOrder.status) {
        const items = await OrderItem.find({ orderId })
          .session(session)
          .lean();

        const stockItems: StockOrderItem[] = items.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
          size: item.size,
          color: item.color,
        }));

        if (newStatus === 'CANCELLED') {
          await updateProductStock(session, stockItems, 'INCREASE');
        }

        if (
          existingOrder.status === 'CANCELLED' &&
          newStatus !== 'CANCELLED'
        ) {
          await updateProductStock(session, stockItems, 'DECREASE');
        }
      }

      const isLocationChanged =
        payload.isInsideDhaka !== undefined &&
        payload.isInsideDhaka !== existingOrder.isInsideDhaka;

      const shippingFee = isLocationChanged
        ? payload.isInsideDhaka
          ? 90
          : 130
        : existingOrder.shippingFee;

      const subtotal = existingOrder.total - existingOrder.shippingFee;

      const total = isLocationChanged
        ? subtotal + shippingFee
        : existingOrder.total;

      const updateData: Record<string, unknown> = {
        ...(payload.name !== undefined && { name: payload.name }),
        ...(payload.phone !== undefined && { phone: payload.phone }),
        ...(payload.district !== undefined && { district: payload.district }),
        ...(payload.thana !== undefined && { thana: payload.thana }),
        ...(payload.address !== undefined && { address: payload.address }),
        ...(payload.note !== undefined && { note: payload.note }),
        ...(payload.status !== undefined && { status: payload.status }),

        ...(isLocationChanged && {
          isInsideDhaka: payload.isInsideDhaka,
          shippingFee,
          total,
        }),
      };

      const updatedOrder = await Order.findOneAndUpdate(
        { id: orderId },
        { $set: updateData },
        { new: true, session },
      ).lean();

      if (!updatedOrder) {
        throw new Error('Order not found');
      }

      const [result] = await attachOrderRelations([updatedOrder]);

      return result;
    });
  } catch (error) {
    console.error('Update order error:', error);

    if (
      error instanceof Error &&
      [
        'Order ID is required',
        'Order not found',
        'Invalid order status',
      ].includes(error.message)
    ) {
      throw error;
    }

    throw new Error(
      error instanceof Error ? error.message : 'Failed to update order',
    );
  }
};

// ==============================
// CUSTOMER ORDER HISTORY
// ==============================

const getCustomerOrderHistoryByPhone = async (phone: string) => {
  try {
    if (!phone) {
      throw new Error('Phone number is required');
    }

    const rawOrders = await Order.find({ phone })
      .sort({ createdAt: -1 })
      .lean();

    if (rawOrders.length === 0) {
      throw new Error('No orders found for this phone number');
    }

    const orders = await attachOrderRelations(rawOrders);

    const totalOrders = orders.length;

    const totalDelivered = orders.filter(
      order => order.status === 'DELIVERED',
    ).length;

    const totalCancelled = orders.filter(
      order => order.status === 'CANCELLED',
    ).length;

    const totalPending = orders.filter(
      order => order.status === 'PENDING',
    ).length;

    const totalShipped = orders.filter(
      order => order.status === 'SHIPPED',
    ).length;

    const totalPartial = orders.filter(
      order => order.status === 'PARTIAL',
    ).length;

    return {
      customer: {
        name: orders[0].name,
        phone: orders[0].phone,
        district: orders[0].district,
        thana: orders[0].thana,
        address: orders[0].address,
      },

      summary: {
        totalOrders,
        totalDelivered,
        totalCancelled,
        totalPending,
        totalShipped,
        totalPartial,
      },

      orders,
    };
  } catch (error) {
    console.error('Get customer order history error:', error);

    if (
      error instanceof Error &&
      [
        'Phone number is required',
        'No orders found for this phone number',
      ].includes(error.message)
    ) {
      throw error;
    }

    throw new Error('Failed to get customer order history');
  }
};

// ==============================
// DELETE ORDER
// ==============================

export const deleteOrder = async (orderId: string) => {
  try {
    if (!orderId) {
      throw new Error('Order ID is required');
    }

    return await withTransaction(async session => {
      const existingOrder = await Order.findOne({ id: orderId })
        .session(session)
        .lean();

      if (!existingOrder) {
        throw new Error('Order not found');
      }

      await OrderItem.deleteMany(
        { orderId },
        { session },
      );

      await Order.deleteOne(
        { id: orderId },
        { session },
      );

      return {
        id: orderId,
      };
    });
  } catch (error) {
    console.error('Delete order error:', error);

    if (
      error instanceof Error &&
      ['Order ID is required', 'Order not found'].includes(error.message)
    ) {
      throw error;
    }

    throw new Error('Failed to delete order');
  }
};

// ==============================
// EXPORT
// ==============================

export const OrderService = {
  createBuyNowOrder,
  checkoutCart,
  getUserOrders,
  getAllOrders,
  updateOrder,
  getSingleOrder,
  getCustomerOrderHistoryByPhone,
};
