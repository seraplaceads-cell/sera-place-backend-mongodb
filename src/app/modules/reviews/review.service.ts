
import mongoose from 'mongoose';

import Review from './review.model';
import { Product } from '../products/product.model';

import { IReview, ReviewQuery } from './review.interface';

// Recalculate product rating and review count
const updateProductRating = async (
  productId: string,
  session?: mongoose.ClientSession,
) => {
  const result = await Review.aggregate([
    {
      $match: {
        productId,
        isPublished: true,
      },
    },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 },
      },
    },
  ]).session(session ?? null);

  const rating = result[0]?.averageRating ?? 0;
  const reviewCount = result[0]?.reviewCount ?? 0;

  await Product.findOneAndUpdate(
    { id: productId },
    {
      $set: {
        rating,
        reviewCount,
      },
    },
    { session },
  );
};

// CREATE REVIEW
const createReview = async (payload: IReview) => {
  const session = await mongoose.startSession();

  try {
    let result: any;

    await session.withTransaction(async () => {
      const [review] = await Review.create(
        [
          {
            productId: payload.productId,
            userId: payload.userId,
            userName: payload.userName,
            userAvatar: payload.userAvatar,
            rating: payload.rating,
            comment: payload.comment,
            likeCount: payload.likeCount ?? 0,
            isPublished: payload.isPublished ?? true,
          },
        ],
        { session },
      );

      await updateProductRating(payload.productId, session);

      result = review;
    });

    return result;
  } catch (error) {
    console.error('CREATE REVIEW ERROR:', error);
    throw new Error('Failed to create review');
  } finally {
    await session.endSession();
  }
};

// GET PRODUCT REVIEWS
const getProductReviews = async (
  productId: string,
  query: ReviewQuery,
) => {
  try {
    const {
      page = '1',
      limit = '10',
      rating,
      isPublished,
    } = query;

    const pageNumber = Math.max(Number(page) || 1, 1);
    const limitNumber = Math.max(Number(limit) || 10, 1);

    const filters: Record<string, any> = {
      productId,
    };

    if (rating) {
      filters.rating = Number(rating);
    }

    if (isPublished !== undefined) {
      filters.isPublished = isPublished === 'true';
    }

    const [data, total] = await Promise.all([
      Review.find(filters)
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * limitNumber)
        .limit(limitNumber)
        .lean(),

      Review.countDocuments(filters),
    ]);

    return {
      data,
      meta: {
        total,
        page: pageNumber,
        limit: limitNumber,
        totalPages: Math.ceil(total / limitNumber),
      },
    };
  } catch (error) {
    console.error('GET PRODUCT REVIEWS ERROR:', error);
    throw new Error('Failed to fetch reviews');
  }
};

// GET SINGLE REVIEW
const getSingleReview = async (id: string) => {
  try {
    return await Review.findOne({ id }).lean();
  } catch (error) {
    console.error('GET SINGLE REVIEW ERROR:', error);
    throw new Error('Failed to fetch review');
  }
};

// UPDATE REVIEW
const updateReview = async (
  id: string,
  payload: Partial<IReview>,
) => {
  const session = await mongoose.startSession();

  try {
    let result: any;

    await session.withTransaction(async () => {
      const review = await Review.findOneAndUpdate(
        { id },
        { $set: payload },
        {
          new: true,
          runValidators: true,
          session,
        },
      );

      if (!review) {
        throw new Error('Review not found');
      }

      await updateProductRating(review.productId, session);

      result = review;
    });

    return result;
  } catch (error) {
    console.error('UPDATE REVIEW ERROR:', error);
    throw new Error('Failed to update review');
  } finally {
    await session.endSession();
  }
};

// DELETE REVIEW
const deleteReview = async (id: string) => {
  const session = await mongoose.startSession();

  try {
    let result: any;

    await session.withTransaction(async () => {
      const review = await Review.findOne({ id }).session(session);

      if (!review) {
        throw new Error('Review not found');
      }

      result = await Review.findOneAndDelete(
        { id },
        { session },
      );

      await updateProductRating(review.productId, session);
    });

    return result;
  } catch (error) {
    console.error('DELETE REVIEW ERROR:', error);
    throw new Error('Failed to delete review');
  } finally {
    await session.endSession();
  }
};

export const ReviewService = {
  createReview,
  getProductReviews,
  getSingleReview,
  updateReview,
  deleteReview,
};
