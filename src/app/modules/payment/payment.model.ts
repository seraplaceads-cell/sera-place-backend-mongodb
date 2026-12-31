import mongoose, { Schema, Types, model } from 'mongoose';

export interface IPayment {
  userId: string;
  courseId: string;
  amount: Types.Decimal128;
  currency: string;
  status: string;
  stripeSessionId: string;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    userId: {
      type: String,
      required: true,
    },
    courseId: {
      type: String,
      required: true,
    },
    amount: {
      type: Schema.Types.Decimal128,
      required: true,
    },
    currency: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      required: true,
    },
    stripeSessionId: {
      type: String,
      required: true,
      unique: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'payments',
  },
);

const Payment =
  mongoose.models.Payment ||
  model<IPayment>('Payment', paymentSchema);

export default Payment;