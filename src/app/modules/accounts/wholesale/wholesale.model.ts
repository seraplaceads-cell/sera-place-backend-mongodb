
import mongoose, { Schema, model, Types } from 'mongoose';
import { randomUUID } from 'node:crypto';

export interface IWholesale {
  id: string;
  date: Date;
  description?: string | null;
  amount: Types.Decimal128;
  status: 'PAID' | 'UNPAID';
  productName: string;
  quantity: number;
  priceRmb: Types.Decimal128;
  priceTaka: Types.Decimal128;
  weight: Types.Decimal128;
  costPerKg: Types.Decimal128;
  shipping: Types.Decimal128;
  courierChina?: string | null;
  note?: string | null;
  onePairPrice: Types.Decimal128;
  salePrice: Types.Decimal128;
  loss: Types.Decimal128;
  profit: Types.Decimal128;
  createdAt: Date;
  updatedAt: Date;
}

const wholesaleSchema = new Schema<IWholesale>(
  {
    id: {
      type: String,
      default: () => randomUUID(),
      unique: true,
      required: true,
    },
    date: { type: Date, required: true },
    description: { type: String, default: null },
    amount: { type: Schema.Types.Decimal128, required: true },
    status: {
      type: String,
      enum: ['PAID', 'UNPAID'],
      default: 'UNPAID',
    },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true },
    priceRmb: { type: Schema.Types.Decimal128, required: true },
    priceTaka: { type: Schema.Types.Decimal128, required: true },
    weight: { type: Schema.Types.Decimal128, required: true },
    costPerKg: { type: Schema.Types.Decimal128, required: true },
    shipping: { type: Schema.Types.Decimal128, required: true },
    courierChina: { type: String, default: null },
    note: { type: String, default: null },
    onePairPrice: { type: Schema.Types.Decimal128, required: true },
    salePrice: { type: Schema.Types.Decimal128, required: true },
    loss: {
      type: Schema.Types.Decimal128,
      default: () => Types.Decimal128.fromString('0'),
    },
    profit: {
      type: Schema.Types.Decimal128,
      default: () => Types.Decimal128.fromString('0'),
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'wholesale-records',
  },
);

const Wholesale =
  mongoose.models.Wholesale ||
  model<IWholesale>('Wholesale', wholesaleSchema);

export default Wholesale;
