
import mongoose from 'mongoose';

import {
  Product,
  ProductColorVariant,
  ProductSizeVariant,
} from './product.model';

import Category from '../category/category.model';

import { IProduct, ProductQuery } from './product.interface';

// ==========================================
// HELPERS
// ==========================================

// Fetch product with category, color variants and sizes.

const getProductDetails = async (
  productId: string,
  session?: mongoose.ClientSession,
) => {
  let productQuery = Product.findOne({ id: productId });

  if (session) {
    productQuery = productQuery.session(session);
  }

  const product = await productQuery;

  if (!product) return null;

  let categoryQuery = Category.findOne({
    id: product.categoryId,
  }).lean();

  if (session) {
    categoryQuery = categoryQuery.session(session);
  }

  const category = await categoryQuery;

  let colorQuery = ProductColorVariant.find({
    productId,
  });

  if (session) {
    colorQuery = colorQuery.session(session);
  }

  const colorVariants = await colorQuery;

  const colorIds = colorVariants.map(color => color.id);

  let sizeQuery = ProductSizeVariant.find({
    colorVariantId: { $in: colorIds },
  });

  if (session) {
    sizeQuery = sizeQuery.session(session);
  }

  const sizes = await sizeQuery;

  return {
    ...product.toObject(),
    category,
    colorVariants: colorVariants.map(color => ({
      ...color.toObject(),
      sizes: sizes
        .filter(size => size.colorVariantId === color.id)
        .map(size => size.toObject()),
    })),
  };
};

// Create color and size variants.

const createVariants = async (
  productId: string,
  colorVariants: NonNullable<IProduct['colorVariants']>,
  session?: mongoose.ClientSession,
) => {
  for (const color of colorVariants) {
    const [createdColor] = await ProductColorVariant.create(
      [
        {
          productId,
          color: color.color,
          image: color.image,
        },
      ],
      { session },
    );

    if (color.sizes?.length) {
      await ProductSizeVariant.create(
        color.sizes.map(size => ({
          colorVariantId: createdColor.id,
          size: size.size,
          price: size.price,
          specialPrice: size.specialPrice ?? null,
          stock: size.stock ?? 0,
          sku: size.sku,
        })),
        { session },
      );
    }
  }
};

// ==========================================
// CREATE PRODUCT
// ==========================================

const createProduct = async (payload: IProduct) => {
  const session = await mongoose.startSession();

  try {
    const {
      category,
      colorVariants,
      dimensions,
      ...rest
    } = payload;

    let result: any = null;

    await session.withTransaction(async () => {
      // Validate category

      const categoryExists = await Category.findOne({
        id: category,
        isActive: true,
      }).session(session);

      if (!categoryExists) {
        throw new Error('Category not found or inactive');
      }

      // Create product

      const [product] = await Product.create(
        [
          {
            ...rest,
            categoryId: category,
            dimensions: dimensions ?? null,
          },
        ],
        { session },
      );

      // Create variants

      if (colorVariants?.length) {
        await createVariants(
          product.id,
          colorVariants,
          session,
        );
      }

      result = await getProductDetails(product.id, session);
    });

    return result;
  } catch (error) {
    console.error('CREATE PRODUCT ERROR:', error);
    throw error;
  } finally {
    await session.endSession();
  }
};

// ==========================================
// GET ALL PRODUCTS
// ==========================================

const getAllProducts = async (query: ProductQuery) => {
  try {
    const {
      search,
      categoryId,
      brand,
      minPrice,
      maxPrice,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = '1',
      limit = '12',
      isFeatured,
      isPublished,
    } = query;

    // PAGINATION

    const pageNumber = Math.max(Number(page) || 1, 1);
    const limitNumber = Math.max(Number(limit) || 12, 1);

    const skip = (pageNumber - 1) * limitNumber;

    // FILTERS

    const filters: Record<string, any> = {};

    // SEARCH

    if (search?.trim()) {
      const escapedSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&',
      );

      const searchRegex = new RegExp(escapedSearch, 'i');

      filters.$or = [
        { name: searchRegex },
        { description: searchRegex },
        { brand: searchRegex },
      ];
    }

    // CATEGORY

    if (categoryId) {
      filters.categoryId = categoryId;
    }

    // BRAND

    if (brand) {
      const escapedBrand = brand.replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&',
      );

      filters.brand = {
        $regex: `^${escapedBrand}$`,
        $options: 'i',
      };
    }

    // FEATURED

    if (isFeatured !== undefined) {
      filters.isFeatured = isFeatured === 'true';
    }

    // PUBLISHED

    if (isPublished !== undefined) {
      filters.isPublished = isPublished === 'true';
    }

    // PRICE RANGE

    if (minPrice || maxPrice) {
      filters.price = {};

      if (minPrice) {
        filters.price.$gte = Number(minPrice);
      }

      if (maxPrice) {
        filters.price.$lte = Number(maxPrice);
      }
    }

    // SORT

    const allowedSortFields = [
      'createdAt',
      'updatedAt',
      'name',
      'price',
      'stock',
      'rating',
    ];

    const safeSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : 'createdAt';

    const sort: Record<string, 1 | -1> = {
      [safeSortBy]: sortOrder === 'asc' ? 1 : -1,
    };

    // FETCH PRODUCTS

    const [products, total] = await Promise.all([
      Product.find(filters)
        .sort(sort)
        .skip(skip)
        .limit(limitNumber)
        .lean(),

      Product.countDocuments(filters),
    ]);

    // FETCH CATEGORIES

    const categoryIds = [
      ...new Set(products.map(product => product.categoryId)),
    ];

    const categories = await Category.find({
      id: { $in: categoryIds },
    }).lean();

    // FETCH COLOR VARIANTS

    const productIds = products.map(product => product.id);

    const colorVariants = await ProductColorVariant.find({
      productId: { $in: productIds },
    }).lean();

    // FETCH SIZE VARIANTS

    const colorIds = colorVariants.map(color => color.id);

    const sizes = await ProductSizeVariant.find({
      colorVariantId: { $in: colorIds },
    }).lean();

    // GROUP CATEGORY AND VARIANTS

    const result = products.map(product => {
      const category = categories.find(
        item => item.id === product.categoryId,
      );

      const productColors = colorVariants.filter(
        color => color.productId === product.id,
      );

      return {
        ...product,
        category: category ?? null,
        colorVariants: productColors.map(color => ({
          ...color,
          sizes: sizes.filter(
            size => size.colorVariantId === color.id,
          ),
        })),
      };
    });

    // PAGINATION META

    const totalPages = Math.ceil(total / limitNumber);

    return {
      data: result,

      meta: {
        total,
        page: pageNumber,
        limit: limitNumber,
        totalPages,
        hasNextPage: pageNumber < totalPages,
        hasPreviousPage: pageNumber > 1,
      },
    };
  } catch (error) {
    console.error('GET ALL PRODUCTS ERROR:', error);
    throw new Error('Failed to fetch products');
  }
};

// ==========================================
// GET SINGLE PRODUCT
// ==========================================

const getSingleProduct = async (slug: string) => {
  try {
    const product = await Product.findOneAndUpdate(
      { slug },
      { $inc: { viewCount: 1 } },
      { new: true },
    );

    if (!product) {
      return null;
    }

    return await getProductDetails(product.id);
  } catch (error) {
    console.error('GET SINGLE PRODUCT ERROR:', error);
    throw new Error('Failed to fetch product');
  }
};

// ==========================================
// UPDATE PRODUCT
// ==========================================

const updateProduct = async (
  id: string,
  payload: Partial<IProduct>,
) => {
  const session = await mongoose.startSession();

  try {
    if (!id) {
      throw new Error('Product ID is required');
    }

    const {
      category,
      colorVariants,
      dimensions,
      ...rest
    } = payload;

    let result: any = null;

    await session.withTransaction(async () => {
      // UPDATE BASIC PRODUCT DATA

      const updateData: Record<string, any> = {
        ...rest,
      };

      if (dimensions !== undefined) {
        updateData.dimensions = dimensions ?? null;
      }

      if (category !== undefined) {
        const categoryExists = await Category.findOne({
          id: category,
          isActive: true,
        }).session(session);

        if (!categoryExists) {
          throw new Error('Category not found or inactive');
        }

        updateData.categoryId = category;
      }

      const updatedProduct = await Product.findOneAndUpdate(
        { id },
        { $set: updateData },
        {
          new: true,
          runValidators: true,
          session,
        },
      );

      if (!updatedProduct) {
        throw new Error('Product not found');
      }

      // UPDATE COLOR AND SIZE VARIANTS

      if (colorVariants !== undefined) {
        const existingColors = await ProductColorVariant.find({
          productId: id,
        }).session(session);

        const existingColorIds = existingColors.map(
          color => color.id,
        );

        // DELETE OLD SIZES

        if (existingColorIds.length) {
          await ProductSizeVariant.deleteMany(
            {
              colorVariantId: { $in: existingColorIds },
            },
            { session },
          );
        }

        // DELETE OLD COLORS

        await ProductColorVariant.deleteMany(
          { productId: id },
          { session },
        );

        // CREATE NEW VARIANTS

   if (Array.isArray(colorVariants) && colorVariants.length > 0) {
          await createVariants(
            id,
            colorVariants,
            session,
          );
        }
      }

      // RETURN UPDATED PRODUCT

      result = await getProductDetails(id, session);
    });

    return result;
  } catch (error) {
    console.error('UPDATE PRODUCT ERROR:', error);
    throw new Error('Failed to update product');
  } finally {
    await session.endSession();
  }
};

// ==========================================
// DELETE PRODUCT
// ==========================================

const deleteProduct = async (id: string) => {
  const session = await mongoose.startSession();

  try {
    let result: any = null;

    await session.withTransaction(async () => {
      const product = await Product.findOne({ id }).session(session);

      if (!product) {
        throw new Error('Product not found');
      }

      const colors = await ProductColorVariant.find({
        productId: id,
      }).session(session);

      const colorIds = colors.map(color => color.id);

      // DELETE SIZES

      if (colorIds.length) {
        await ProductSizeVariant.deleteMany(
          {
            colorVariantId: { $in: colorIds },
          },
          { session },
        );
      }

      // DELETE COLORS

      await ProductColorVariant.deleteMany(
        { productId: id },
        { session },
      );

      // DELETE PRODUCT

      result = await Product.findOneAndDelete(
        { id },
        { session },
      );
    });

    return result;
  } catch (error) {
    console.error('DELETE PRODUCT ERROR:', error);
    throw new Error('Failed to delete product');
  } finally {
    await session.endSession();
  }
};

// ==========================================
// EXPORT
// ==========================================

export const ProductService = {
  createProduct,
  getAllProducts,
  getSingleProduct,
  updateProduct,
  deleteProduct,
};
