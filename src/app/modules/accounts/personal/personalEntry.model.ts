import mongoose, { Schema, model, Types } from 'mongoose';
import { randomUUID } from 'node:crypto';

export interface IPersonalEntry {
  id: string;
  date: Date;
  description: string;
  amount: Types.Decimal128;

  status: 'PAID' | 'UNPAID' | 'RECEIVED';
  type: 'COST' | 'RECEIVED';

  quantity?: number | null;
  priceRmb?: Types.Decimal128 | null;
  shippingCharge?: Types.Decimal128 | null;

  paidReceivedBy?: string | null;
  platform?: string | null;

  clearanceStatus: 'COMPLETED' | 'PENDING';
  accountType: 'PERSONAL' | 'CENTRAL';

  createdAt: Date;
  updatedAt: Date;
}

const personalEntrySchema = new Schema<IPersonalEntry>(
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
      required: true,
    },
    amount: {
      type: Schema.Types.Decimal128,
      required: true,
    },
    status: {
      type: String,
      enum: ['PAID', 'UNPAID', 'RECEIVED'],
      required: true,
    },
    type: {
      type: String,
      enum: ['COST', 'RECEIVED'],
      required: true,
    },
    quantity: {
      type: Number,
      default: null,
    },
    priceRmb: {
      type: Schema.Types.Decimal128,
      default: null,
    },
    shippingCharge: {
      type: Schema.Types.Decimal128,
      default: null,
    },
    paidReceivedBy: {
      type: String,
      default: null,
    },
    platform: {
      type: String,
      default: null,
    },
    clearanceStatus: {
      type: String,
      enum: ['COMPLETED', 'PENDING'],
      default: 'PENDING',
    },
    accountType: {
      type: String,
      enum: ['PERSONAL', 'CENTRAL'],
      default: 'PERSONAL',
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'personal_entries',
  },
);

const PersonalEntry =
  mongoose.models.PersonalEntry ||
  model<IPersonalEntry>('PersonalEntry', personalEntrySchema);

export default PersonalEntry;