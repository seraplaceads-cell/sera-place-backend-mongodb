
import mongoose, { Schema, model } from 'mongoose';
import { randomUUID } from 'node:crypto';

export interface IWishlist {
  id: string;
  userId: string;
  productId: string;
  createdAt: Date;
}

const wishlistSchema = new Schema<IWishlist>(
  {
    id: {
      type: String,
      default: () => String(randomUUID()),
      unique: true,
    },
    userId: {
      type: String,
      required: true,
    },
    productId: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
    versionKey: false,
  },
);

wishlistSchema.index(
  { userId: 1, productId: 1 },
  { unique: true },
);

export const Wishlist =
  mongoose.models.Wishlist ||
  model<IWishlist>('Wishlist', wishlistSchema);
