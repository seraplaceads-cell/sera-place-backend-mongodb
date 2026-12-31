
import { AnalyticsQuery } from './analytics.interface';

import { Order, ORDER_STATUSES } from '../orders/order.model';
import { OrderItem } from '../orders/order-item.model';
import { Product } from '../products/product.model';

const createDateRange = (year: number, month?: number) => {
  if (month) {
    return {
      $gte: new Date(year, month - 1, 1),
      $lt: new Date(year, month, 1),
    };
  }

  return {
    $gte: new Date(year, 0, 1),
    $lt: new Date(year + 1, 0, 1),
  };
};

const getAllAnalytics = async (query: AnalyticsQuery) => {
  try {
    const currentDate = new Date();

    const year =
      query.year && Number(query.year)
        ? Number(query.year)
        : currentDate.getFullYear();

    const parsedMonth =
      query.month && Number(query.month) ? Number(query.month) : undefined;

    const month =
      parsedMonth && parsedMonth >= 1 && parsedMonth <= 12
        ? parsedMonth
        : undefined;

    const dateRange = createDateRange(year, month);

    // GET ORDERS

    const orders = await Order.find({
      createdAt: dateRange,
    })
      .sort({ createdAt: 1 })
      .lean();

    // GET DELIVERED ORDER ITEMS

    const deliveredOrders = orders.filter(
      order => order.status === 'DELIVERED',
    );

    const deliveredOrderIds = deliveredOrders.map(order => order.id);

    const deliveredItems = deliveredOrderIds.length
      ? await OrderItem.find({
          orderId: { $in: deliveredOrderIds },
        }).lean()
      : [];

    // GET PRODUCT THUMBNAILS

    const productIds = [
      ...new Set(deliveredItems.map(item => item.productId)),
    ];

    const products = productIds.length
      ? await Product.find({
          id: { $in: productIds },
        })
          .select('id thumbnail')
          .lean()
      : [];

    const productThumbnailMap = new Map(
      products.map(product => [product.id, product.thumbnail ?? null]),
    );

    // ORDER STATUS GROUPING

    const pendingOrders = orders.filter(
      order => order.status === 'PENDING',
    );

    const shippedOrders = orders.filter(
      order => order.status === 'SHIPPED',
    );

    const cancelledOrders = orders.filter(
      order => order.status === 'CANCELLED',
    );

    const partialOrders = orders.filter(
      order => order.status === 'PARTIAL',
    );

    // SUMMARY

    const totalOrders = orders.length;
    const deliveredOrderCount = deliveredOrders.length;

    const totalSales = deliveredOrders.reduce(
      (sum, order) => sum + Number(order.total),
      0,
    );

    const averageOrderValue =
      deliveredOrderCount > 0 ? totalSales / deliveredOrderCount : 0;

    const totalShippingRevenue = deliveredOrders.reduce(
      (sum, order) => sum + Number(order.shippingFee),
      0,
    );

    // REVENUE TREND

    const revenueMap = new Map<
      string,
      {
        revenue: number;
        orders: number;
      }
    >();

    deliveredOrders.forEach(order => {
      const dateKey = new Date(order.createdAt).toISOString().split('T')[0];

      const existing = revenueMap.get(dateKey);

      if (existing) {
        existing.revenue += Number(order.total);
        existing.orders += 1;
      } else {
        revenueMap.set(dateKey, {
          revenue: Number(order.total),
          orders: 1,
        });
      }
    });

    const revenueTrend = Array.from(revenueMap.entries())
      .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
      .map(([date, data]) => ({
        date,
        revenue: Number(data.revenue.toFixed(2)),
        orders: data.orders,
      }));

    // ORDERS BY STATUS

    const statusMap = new Map<string, number>();

    orders.forEach(order => {
      const status = String(order.status);

      statusMap.set(status, (statusMap.get(status) || 0) + 1);
    });

    const ordersByStatus = ORDER_STATUSES.map(status => ({
      status,
      count: statusMap.get(status) || 0,
    }));

    // BEST SELLING PRODUCTS

    const productMap = new Map<
      string,
      {
        productId: string;
        productName: string;
        thumbnail: string | null;
        quantity: number;
        revenue: number;
      }
    >();

    deliveredItems.forEach(item => {
      const itemRevenue = Number(item.price) * Number(item.quantity);
      const existing = productMap.get(item.productId);

      if (existing) {
        existing.quantity += Number(item.quantity);
        existing.revenue += itemRevenue;
      } else {
        productMap.set(item.productId, {
          productId: item.productId,
          productName: item.name,
          thumbnail: productThumbnailMap.get(item.productId) ?? null,
          quantity: Number(item.quantity),
          revenue: itemRevenue,
        });
      }
    });

    const bestSellingProducts = Array.from(productMap.values())
      .sort((a, b) => {
        if (b.quantity !== a.quantity) {
          return b.quantity - a.quantity;
        }

        return b.revenue - a.revenue;
      })
      .slice(0, 10)
      .map(item => ({
        ...item,
        revenue: Number(item.revenue.toFixed(2)),
      }));

    // TOP DISTRICTS

    const districtMap = new Map<
      string,
      {
        district: string;
        orders: number;
        revenue: number;
      }
    >();

    deliveredOrders.forEach(order => {
      const district = order.district?.trim() || 'Unknown';
      const existing = districtMap.get(district);

      if (existing) {
        existing.orders += 1;
        existing.revenue += Number(order.total);
      } else {
        districtMap.set(district, {
          district,
          orders: 1,
          revenue: Number(order.total),
        });
      }
    });

    const topDistricts = Array.from(districtMap.values())
      .sort((a, b) => {
        if (b.revenue !== a.revenue) {
          return b.revenue - a.revenue;
        }

        return b.orders - a.orders;
      })
      .slice(0, 10)
      .map(item => ({
        ...item,
        revenue: Number(item.revenue.toFixed(2)),
      }));

    // DHAKA VS OUTSIDE DHAKA

    const insideDhakaOrders = deliveredOrders.filter(
      order => order.isInsideDhaka,
    );

    const outsideDhakaOrders = deliveredOrders.filter(
      order => !order.isInsideDhaka,
    );

    const insideDhakaRevenue = insideDhakaOrders.reduce(
      (sum, order) => sum + Number(order.total),
      0,
    );

    const outsideDhakaRevenue = outsideDhakaOrders.reduce(
      (sum, order) => sum + Number(order.total),
      0,
    );

    // PRODUCTS SOLD

    const totalProductsSold = deliveredItems.reduce(
      (sum, item) => sum + Number(item.quantity),
      0,
    );

    // TOP CUSTOMERS

    const customerMap = new Map<
      string,
      {
        userId: string;
        name: string;
        phone: string | null;
        orders: number;
        revenue: number;
      }
    >();

    deliveredOrders.forEach(order => {
      const customerKey =
        order.userId || `guest:${order.phone || order.name}`;

      const existing = customerMap.get(customerKey);

      if (existing) {
        existing.orders += 1;
        existing.revenue += Number(order.total);
      } else {
        customerMap.set(customerKey, {
          userId: order.userId || customerKey,
          name: order.name,
          phone: order.phone ?? null,
          orders: 1,
          revenue: Number(order.total),
        });
      }
    });

    const topCustomers = Array.from(customerMap.values())
      .sort((a, b) => {
        if (b.revenue !== a.revenue) {
          return b.revenue - a.revenue;
        }

        return b.orders - a.orders;
      })
      .slice(0, 10)
      .map(item => ({
        ...item,
        revenue: Number(item.revenue.toFixed(2)),
      }));

    // RETURN RESPONSE

    return {
      filter: {
        year,
        month: month ?? null,
      },

      summary: {
        totalOrders,
        deliveredOrders: deliveredOrderCount,
        pendingOrders: pendingOrders.length,
        shippedOrders: shippedOrders.length,
        cancelledOrders: cancelledOrders.length,
        partialOrders: partialOrders.length,
        totalSales: Number(totalSales.toFixed(2)),
        totalShippingRevenue: Number(totalShippingRevenue.toFixed(2)),
        averageOrderValue: Number(averageOrderValue.toFixed(2)),
        totalProductsSold,
        insideDhakaOrders: insideDhakaOrders.length,
        outsideDhakaOrders: outsideDhakaOrders.length,
        insideDhakaRevenue: Number(insideDhakaRevenue.toFixed(2)),
        outsideDhakaRevenue: Number(outsideDhakaRevenue.toFixed(2)),
      },

      revenueTrend,
      ordersByStatus,
      bestSellingProducts,
      topDistricts,
      topCustomers,
    };
  } catch (error) {
    console.error('GET ANALYTICS ERROR:', error);

    throw new Error('Failed to fetch analytics');
  }
};

export const analyticsService = {
  getAllAnalytics,
};
