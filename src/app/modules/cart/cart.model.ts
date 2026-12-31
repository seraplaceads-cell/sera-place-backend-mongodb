
import mongoose, { Schema, model } from 'mongoose';
import { randomUUID } from 'node:crypto';

export interface ICart {
  id: string;
  userId?: string;
  productId: string;
  quantity: number;
  createdAt: Date;
  updatedAt: Date;
}

const cartSchema = new Schema<ICart>(
  {
    id: {
      type: String,
     default: () => String(randomUUID()),
      unique: true,
    },
    userId: {
      type: String,
      required: false,
    },
    productId: {
      type: String,
      required: true,
    },
    quantity: {
      type: Number,
      default: 1,
      min: 1,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// একই User-এর Cart-এ একই Product একবারই থাকবে।
cartSchema.index(
  { userId: 1, productId: 1 },
  { unique: true },
);

export const Cart =
  mongoose.models.Cart || model<ICart>('Cart', cartSchema);
