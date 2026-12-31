
import mongoose, { Schema, model, Types } from 'mongoose';
import { randomUUID } from 'node:crypto';

export const MONTHLY_COST_STATUSES = ['PAID', 'UNPAID'] as const;

export interface IMonthlyCost {
  id: string;
  date: Date;
  description: string;
  amount: Types.Decimal128;
  status: (typeof MONTHLY_COST_STATUSES)[number];
  createdAt: Date;
  updatedAt: Date;
}

const monthlyCostSchema = new Schema<IMonthlyCost>(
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
      enum: MONTHLY_COST_STATUSES,
      default: 'UNPAID',
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'fixed_monthly_costs',
  },
);

export const MonthlyCost =
  mongoose.models.MonthlyCost ||
  model<IMonthlyCost>('MonthlyCost', monthlyCostSchema);

export default MonthlyCost;
