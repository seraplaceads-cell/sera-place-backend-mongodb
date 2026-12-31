
import mongoose, { Schema, model } from 'mongoose';
import { randomUUID } from 'node:crypto';

export const ORDER_STATUSES = [
  'PENDING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'PARTIAL',
  'BOOKED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface IOrder {
  id: string;
  userId?: string | null;
  total: number;
  status: OrderStatus;

  name: string;
  phone: string;
  district: string;
  thana: string;
  address: string;
  note?: string | null;

  isInsideDhaka: boolean;
  shippingFee: number;

  courierName?: string | null;
  consignmentId?: string | null;
  trackingCode?: string | null;
  courierStatus?: string | null;
  courierBookingState: string;
  courierCreatedAt?: Date | null;

  stockRestoredAt?: Date | null;
  courierLastSyncedAt?: Date | null;

  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
  {
    id: {
      type: String,
      default: () => randomUUID(),
      unique: true,
      index: true,
    },
    userId: {
      type: String,
      default: null,
      index: true,
    },
    total: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'PENDING',
      required: true,
      index: true,
    },

    name: { type: String, required: true },
    phone: { type: String, required: true, index: true },
    district: { type: String, required: true },
    thana: { type: String, required: true },
    address: { type: String, required: true },
    note: { type: String, default: null },

    isInsideDhaka: { type: Boolean, required: true },
    shippingFee: { type: Number, default: 0 },

    courierName: { type: String, default: null },
    consignmentId: {
      type: String,
      default: null,
      unique: true,
      sparse: true,
    },
    trackingCode: {
      type: String,
      default: null,
      unique: true,
      sparse: true,
    },
    courierStatus: { type: String, default: null },
    courierBookingState: {
      type: String,
      default: 'NOT_BOOKED',
    },
    courierCreatedAt: { type: Date, default: null },

    stockRestoredAt: { type: Date, default: null },
    courierLastSyncedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'orders',
  },
);

export const Order =
  mongoose.models.Order || model<IOrder>('Order', orderSchema);

export default Order;
