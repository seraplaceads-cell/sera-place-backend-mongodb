import mongoose, { Schema, model, Types } from 'mongoose';
import { randomUUID } from 'node:crypto';

export interface IShipment {
  id: string;
  date: Date;
  description?: string | null;
  amount: Types.Decimal128;
  status: 'PAID' | 'UNPAID';

  productName: string;
  quantity: number;

  shippingCompany: string;
  weight: Types.Decimal128;
  perKgRate: Types.Decimal128;
  shippingCharge: Types.Decimal128;

  billingStatus: 'PAID' | 'UNPAID';
  shippingStatus: 'PROCESSING' | 'COMPLETED';

  receivingDate?: Date | null;
  investorName?: string | null;

  createdAt: Date;
  updatedAt: Date;
}

const shipmentSchema = new Schema<IShipment>(
  {
    id: {
      type: String,
     default: () => randomUUID(),
      unique: true,
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    description: {
      type: String,
      default: null,
    },
    amount: {
      type: Schema.Types.Decimal128,
      required: true,
    },
    status: {
      type: String,
      enum: ['PAID', 'UNPAID'],
      required: true,
    },
    productName: {
      type: String,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    shippingCompany: {
      type: String,
      required: true,
    },
    weight: {
      type: Schema.Types.Decimal128,
      required: true,
    },
    perKgRate: {
      type: Schema.Types.Decimal128,
      required: true,
    },
    shippingCharge: {
      type: Schema.Types.Decimal128,
      required: true,
    },
    billingStatus: {
      type: String,
      enum: ['PAID', 'UNPAID'],
      required: true,
    },
    shippingStatus: {
      type: String,
      enum: ['PROCESSING', 'COMPLETED'],
      required: true,
    },
    receivingDate: {
      type: Date,
      default: null,
    },
    investorName: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'shipment-records',
  },
);

const Shipment =
  mongoose.models.Shipment ||
  model<IShipment>('Shipment', shipmentSchema);

export default Shipment;