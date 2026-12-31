import mongoose, { Schema, model, Types } from 'mongoose';
import { randomUUID } from 'node:crypto';

export interface ISteadfastWithdrawalDocument {
  id: string;
  date: Date;
  description: string;
  amount: Types.Decimal128;
  status: 'PAID' | 'UNPAID';
  withdrawBy: string;
  paymentMethod: string;
  clearanceStatus: 'COMPLETED' | 'PENDING';
  createdAt: Date;
  updatedAt: Date;
}

const steadfastWithdrawalSchema =
  new Schema<ISteadfastWithdrawalDocument>(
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
        enum: ['PAID', 'UNPAID'],
        default: 'PAID',
        required: true,
      },
      withdrawBy: {
        type: String,
        required: true,
      },
      paymentMethod: {
        type: String,
        required: true,
      },
      clearanceStatus: {
        type: String,
        enum: ['COMPLETED', 'PENDING'],
        default: 'PENDING',
        required: true,
      },
    },
    {
      timestamps: true,
      versionKey: false,
      collection: 'steadfast_withdrawals',
    },
  );

const SteadfastWithdrawal =
  mongoose.models.SteadfastWithdrawal ||
  model<ISteadfastWithdrawalDocument>(
    'SteadfastWithdrawal',
    steadfastWithdrawalSchema,
  );

export default SteadfastWithdrawal;