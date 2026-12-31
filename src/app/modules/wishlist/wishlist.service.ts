
import { Wishlist } from './wishlist.model';
import { Product } from '../products/product.model';

const createWishlist = async (
  userId: string,
  productId: string,
) => {
  const product = await Product.findOne({ id: productId });

  if (!product) {
    throw new Error('Product not found');
  }

  const existing = await Wishlist.findOne({
    userId,
    productId,
  });

  if (existing) {
    throw new Error('Product already in wishlist');
  }

  return await Wishlist.create({
    userId,
    productId,
  });
};

const getWishlistByUser = async (userId: string) => {
  const wishlistItems = await Wishlist.find({ userId })
    .sort({ createdAt: -1 })
    .lean();

  if (!wishlistItems.length) {
    return [];
  }

  const productIds = wishlistItems.map(
    (item) => item.productId,
  );

  const products = await Product.find({
    id: { $in: productIds },
  }).lean();

  return wishlistItems.map((item) => ({
    ...item,
    product:
      products.find((product) => product.id === item.productId) ??
      null,
  }));
};

const deleteWishlistItem = async (
  id: string,
  userId: string,
) => {
  const result = await Wishlist.findOneAndDelete({
    id,
    userId,
  });

  if (!result) {
    throw new Error('Wishlist item not found');
  }

  return result;
};

export const WishlistService = {
  createWishlist,
  getWishlistByUser,
  deleteWishlistItem,
};
