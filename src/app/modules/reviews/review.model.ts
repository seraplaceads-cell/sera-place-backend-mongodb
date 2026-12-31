import { randomUUID } from 'node:crypto';
import mongoose, { Schema, model } from 'mongoose';

export interface IReviewDocument {
  id: string;
  productId: string;
  userId: string | null;
  userName: string | null;
  userAvatar: string | null;
  rating: number;
  comment: string | null;
  likeCount: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReviewDocument>(
  {
    id: {
      type: String,
      default: () => randomUUID(),
      unique: true,
      index: true,
    },
    productId: {
      type: String,
      required: true,
      index: true,
    },
    userId: {
      type: String,
      default: null,
    },
    userName: {
      type: String,
      default: null,
    },
    userAvatar: {
      type: String,
      default: null,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      default: null,
    },
    likeCount: {
      type: Number,
      default: 0,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'reviews',
  },
);

const Review =
  mongoose.models.Review || model<IReviewDocument>('Review', reviewSchema);

export default Review;