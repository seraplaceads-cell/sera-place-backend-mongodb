
import { Order } from '../orders/order.model';
import { OrderItem } from '../orders/order-item.model';
import { Product } from '../products/product.model';
import User, { Role } from '../user/user.model';

import {
  DashboardData,
  DashboardRevenueTrend,
} from './dashboard.interface';

const getDashboard = async (): Promise<DashboardData> => {
  try {
    const now = new Date();

    // ==============================
    // DATE RANGES
    // ==============================

    const last30Days = new Date(now);
    last30Days.setDate(last30Days.getDate() - 30);
    last30Days.setHours(0, 0, 0, 0);

    const last7Days = new Date(now);
    last7Days.setDate(last7Days.getDate() - 7);
    last7Days.setHours(0, 0, 0, 0);

    const last14Days = new Date(now);
    last14Days.setDate(last14Days.getDate() - 13);
    last14Days.setHours(0, 0, 0, 0);

    // ==============================
    // PARALLEL DATABASE QUERIES
    // ==============================

    const [
      salesAggregate,
      deliveredOrderCount,
      totalOrders,
      totalProducts,
      totalCustomers,
      last30DaysOrders,
      last7DaysOrders,
      recentOrders,
      statusCounts,
      deliveredOrdersForRevenue,
    ] = await Promise.all([
      // TOTAL SALES - DELIVERED ONLY
      Order.aggregate([
        { $match: { status: 'DELIVERED' } },
        {
          $group: {
            _id: null,
            total: { $sum: '$total' },
          },
        },
      ]),

      // DELIVERED ORDER COUNT
      Order.countDocuments({
        status: 'DELIVERED',
      }),

      // TOTAL ORDERS
      Order.countDocuments(),

      // TOTAL PRODUCTS
      Product.countDocuments(),

      // TOTAL CUSTOMERS
      User.countDocuments({
        role: Role.CUSTOMER,
      }),

      // LAST 30 DAYS ORDERS
      Order.countDocuments({
        createdAt: {
          $gte: last30Days,
          $lte: now,
        },
      }),

      // LAST 7 DAYS ORDERS
      Order.countDocuments({
        createdAt: {
          $gte: last7Days,
          $lte: now,
        },
      }),

      // RECENT ORDERS
      Order.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('id name phone total status createdAt')
        .lean(),

      // ORDERS BY STATUS
      Order.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),

      // LAST 14 DAYS DELIVERED ORDERS
      Order.find({
        status: 'DELIVERED',
        createdAt: {
          $gte: last14Days,
          $lte: now,
        },
      })
        .select('total createdAt')
        .sort({ createdAt: 1 })
        .lean(),
    ]);

    // ==============================
    // RECENT ORDER ITEM COUNTS
    // ==============================

    const recentOrderIds = recentOrders.map(order => order.id);

    const recentOrderItemCounts = await OrderItem.aggregate([
      {
        $match: {
          orderId: { $in: recentOrderIds },
        },
      },
      {
        $group: {
          _id: '$orderId',
          count: { $sum: 1 },
        },
      },
    ]);

    const itemCountMap = new Map<string, number>(
      recentOrderItemCounts.map(item => [
        item._id,
        item.count,
      ]),
    );

    // ==============================
    // SUMMARY
    // ==============================

    const totalSales = salesAggregate[0]?.total ?? 0;

    const averageOrderValue =
      deliveredOrderCount > 0
        ? totalSales / deliveredOrderCount
        : 0;

    // ==============================
    // ORDERS BY STATUS
    // ==============================

    const statusMap: Record<string, number> = {
      PENDING: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
      PARTIAL: 0,
    };

    statusCounts.forEach(item => {
      statusMap[item._id] = item.count;
    });

    const ordersByStatus = [
      { status: 'PENDING', count: statusMap.PENDING },
      { status: 'SHIPPED', count: statusMap.SHIPPED },
      { status: 'DELIVERED', count: statusMap.DELIVERED },
      { status: 'CANCELLED', count: statusMap.CANCELLED },
      { status: 'PARTIAL', count: statusMap.PARTIAL },
    ];

    // ==============================
    // TOP PRODUCTS BY REVENUE
    // ==============================

    const deliveredOrderIds = await Order.find({
      status: 'DELIVERED',
    }).distinct('id');

    const deliveredOrderItems = await OrderItem.find({
      orderId: { $in: deliveredOrderIds },
    })
      .select('productId name price quantity')
      .lean();

    const productMap = new Map<
      string,
      {
        productName: string;
        quantity: number;
        revenue: number;
      }
    >();

    deliveredOrderItems.forEach(item => {
      const existing = productMap.get(item.productId);

      const itemRevenue = item.price * item.quantity;

      if (existing) {
        existing.quantity += item.quantity;
        existing.revenue += itemRevenue;
      } else {
        productMap.set(item.productId, {
          productName: item.name,
          quantity: item.quantity,
          revenue: itemRevenue,
        });
      }
    });

    const topProductEntries = Array.from(productMap.entries())
      .sort((a, b) => b[1].revenue - a[1].revenue)
      .slice(0, 5);

    // GET CURRENT PRODUCT THUMBNAILS
    const productIds = topProductEntries.map(([productId]) => productId);

    const products = await Product.find({
      id: { $in: productIds },
    })
      .select('id thumbnail')
      .lean();

    const thumbnailMap = new Map(
      products.map(product => [product.id, product.thumbnail]),
    );

    const topProducts = topProductEntries.map(
      ([productId, product]) => ({
        productId,
        productName: product.productName,
        thumbnail: thumbnailMap.get(productId) ?? '',
        quantity: product.quantity,
        revenue: product.revenue,
      }),
    );

    // ==============================
    // REVENUE TREND
    // LAST 14 DAYS
    // ==============================

    const revenueMap = new Map<
      string,
      {
        revenue: number;
        orders: number;
      }
    >();

    deliveredOrdersForRevenue.forEach(order => {
      const date = order.createdAt.toISOString().split('T')[0];

      const existing = revenueMap.get(date);

      if (existing) {
        existing.revenue += order.total;
        existing.orders += 1;
      } else {
        revenueMap.set(date, {
          revenue: order.total,
          orders: 1,
        });
      }
    });

    const revenueTrend: DashboardRevenueTrend[] = [];

    for (let i = 0; i < 14; i++) {
      const date = new Date(last14Days);
      date.setDate(last14Days.getDate() + i);

      const dateString = date.toISOString().split('T')[0];

      const data = revenueMap.get(dateString);

      revenueTrend.push({
        date: dateString,
        revenue: data?.revenue ?? 0,
        orders: data?.orders ?? 0,
      });
    }

    // ==============================
    // RECENT ORDERS
    // ==============================

    const formattedRecentOrders = recentOrders.map(order => ({
      id: order.id,
      name: order.name,
      phone: order.phone,
      total: order.total,
      status: order.status,
      createdAt: order.createdAt,
      itemsCount: itemCountMap.get(order.id) ?? 0,
    }));

    // ==============================
    // FINAL RESPONSE
    // ==============================

    return {
      summary: {
        totalSales,
        totalOrders,
        totalProducts,
        totalCustomers,
        averageOrderValue,
        last30DaysOrders,
        last7DaysOrders,
      },

      recentOrders: formattedRecentOrders,
      ordersByStatus,
      topProducts,
      revenueTrend,
    };
  } catch (error) {
    console.error('Dashboard analytics error:', error);

    throw new Error('Failed to fetch dashboard analytics');
  }
};

export const DashboardService = {
  getDashboard,
};
