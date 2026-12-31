
import mongoose, { Schema, model, Types } from 'mongoose';
import { randomUUID } from 'node:crypto';

export const INVESTOR_PAYMENT_STATUSES = ['PAID', 'UNPAID'] as const;
export const INVESTMENT_STATUSES = ['RUNNING', 'COMPLETED'] as const;

export interface IInvestorPayment {
  id: string;
  date: Date;
  description: string;
  amount: Types.Decimal128;
  status: (typeof INVESTOR_PAYMENT_STATUSES)[number];
  investorName: string;
  investedAmount: Types.Decimal128;
  receivedAmount: Types.Decimal128;
  paymentBy: string;
  referenceBy: string;
  platform: string;
  investmentStatus: (typeof INVESTMENT_STATUSES)[number];
  monthsPaid: number;
  buyProducts?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const investorPaymentSchema = new Schema<IInvestorPayment>(
  {
    id: {
      type: String,
        default: () => randomUUID(),
      unique: true,
      required: true,
    },
    date: { type: Date, required: true },
    description: { type: String, required: true },
    amount: { type: Schema.Types.Decimal128, required: true },
    status: {
      type: String,
      enum: INVESTOR_PAYMENT_STATUSES,
      default: 'PAID',
    },
    investorName: { type: String, required: true },
    investedAmount: { type: Schema.Types.Decimal128, required: true },
    receivedAmount: { type: Schema.Types.Decimal128, required: true },
    paymentBy: { type: String, required: true },
    referenceBy: { type: String, required: true },
    platform: { type: String, required: true },
    investmentStatus: {
      type: String,
      enum: INVESTMENT_STATUSES,
      default: 'RUNNING',
    },
    monthsPaid: { type: Number, default: 0 },
    buyProducts: { type: String, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'investor_payments',
  },
);

export const InvestorPayment =
  mongoose.models.InvestorPayment ||
  model<IInvestorPayment>('InvestorPayment', investorPaymentSchema);

export default InvestorPayment;
