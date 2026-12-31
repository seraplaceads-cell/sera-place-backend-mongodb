
import { Cart } from './cart.model';
import { Product } from '../products/product.model';
import Category from '../category/category.model';

const addToCart = async (
  userId: string,
  productId: string,
  quantity: number,
) => {
  const product = await Product.findOne({ id: productId });

  if (!product) {
    throw new Error('Product not found');
  }

  if (quantity <= 0) {
    throw new Error('Quantity must be greater than 0');
  }

  const existingCart = await Cart.findOne({
    userId,
    productId,
  });

  if (existingCart) {
    existingCart.quantity += quantity;
    await existingCart.save();

    return existingCart;
  }

  return await Cart.create({
    userId,
    productId,
    quantity,
  });
};

const getMyCart = async (userId: string) => {
  const cartItems = await Cart.find({ userId }).lean();

  if (!cartItems.length) {
    return [];
  }

  const productIds = cartItems.map((item) => item.productId);

  const products = await Product.find({
    id: { $in: productIds },
  }).lean();

 const categoryIds = [
  ...new Set(products.map((product) => product.categoryId)),
];
  const categories = await Category.find({
    id: { $in: categoryIds },
  }).lean();

  return cartItems.map((cart) => {
    const product = products.find(
      (item) => item.id === cart.productId,
    );

    const category = product
      ? categories.find(
          (item) => item.id === product.categoryId,
        )
      : null;

    return {
      ...cart,
      product: product
        ? {
            ...product,
            category: category ?? null,
          }
        : null,
    };
  });
};

const updateCartItem = async (
  cartId: string,
  quantity: number,
  userId: string,
) => {
  if (quantity <= 0) {
    throw new Error('Quantity must be greater than 0');
  }

  const result = await Cart.findOneAndUpdate(
    { id: cartId, userId },
    { quantity },
    { new: true, runValidators: true },
  );

  if (!result) {
    throw new Error('Cart item not found');
  }

  return result;
};

const deleteCartItem = async (
  cartId: string,
  userId: string,
) => {
  const result = await Cart.findOneAndDelete({
    id: cartId,
    userId,
  });

  if (!result) {
    throw new Error('Cart item not found');
  }

  return result;
};

const clearCart = async (userId: string) => {
  return await Cart.deleteMany({ userId });
};

export const CartService = {
  addToCart,
  getMyCart,
  updateCartItem,
  deleteCartItem,
  clearCart,
};
