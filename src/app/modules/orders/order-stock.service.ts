
import mongoose, { ClientSession } from 'mongoose';

import {
  Product,
  ProductColorVariant,
  ProductSizeVariant,
} from '../products/product.model';

export interface StockOrderItem {
  productId: string;
  quantity: number;
  size?: string | null;
  color?: string | null;
}

export const updateProductStock = async (
  session: ClientSession,
  items: StockOrderItem[],
  action: 'DECREASE' | 'INCREASE',
) => {
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error('Invalid product quantity');
    }

    const product = await Product.findOne({
      id: item.productId,
    }).session(session);

    if (!product) {
      throw new Error(`Product not found: ${item.productId}`);
    }

    const colorVariants = await ProductColorVariant.find({
      productId: product.id,
    }).session(session);

    // Product has color and size variants
    if (colorVariants.length > 0) {
      if (!item.color || !item.size) {
        throw new Error(`Color and size are required for ${product.name}`);
      }

      const colorVariant = colorVariants.find(
        variant =>
          variant.color.toLowerCase() === item.color!.toLowerCase(),
      );

      if (!colorVariant) {
        throw new Error(`Color not found: ${item.color}`);
      }

      const sizeVariant = await ProductSizeVariant.findOne({
        colorVariantId: colorVariant.id,
        size: item.size,
      }).session(session);

      if (!sizeVariant) {
        throw new Error(`Size not found: ${item.size}`);
      }

      const stockFilter: Record<string, unknown> = {
        id: sizeVariant.id,
      };

      if (action === 'DECREASE') {
        stockFilter.stock = { $gte: item.quantity };
      }

      const stockUpdate =
        action === 'DECREASE'
          ? { $inc: { stock: -item.quantity } }
          : { $inc: { stock: item.quantity } };

      const result = await ProductSizeVariant.updateOne(
        stockFilter,
        stockUpdate,
        { session },
      );

      if (result.modifiedCount === 0) {
        if (action === 'DECREASE') {
          throw new Error(`Insufficient stock for ${product.name}`);
        }

        throw new Error(`Failed to update stock for ${product.name}`);
      }
    } else {
      // Product without variants
      const stockFilter: Record<string, unknown> = {
        id: product.id,
      };

      if (action === 'DECREASE') {
        stockFilter.stock = { $gte: item.quantity };
      }

      const stockUpdate =
        action === 'DECREASE'
          ? { $inc: { stock: -item.quantity } }
          : { $inc: { stock: item.quantity } };

      const result = await Product.updateOne(
        stockFilter,
        stockUpdate,
        { session },
      );

      if (result.modifiedCount === 0) {
        if (action === 'DECREASE') {
          throw new Error(`Insufficient stock for ${product.name}`);
        }

        throw new Error(`Failed to update stock for ${product.name}`);
      }
    }
  }
};
