
import mongoose from 'mongoose';
import Category from './category.model';

interface ICreateCategory {
  name: string;
  slug: string;
  description?: string;
  image?: string;
}

interface IUpdateCategory {
  name?: string;
  slug?: string;
  description?: string;
  image?: string;
  isActive?: boolean;
}

const createCategory = async (data: ICreateCategory) => {
  const existingCategory = await Category.findOne({
    slug: data.slug.toLowerCase(),
  });

  if (existingCategory) {
    throw new Error('Category with this slug already exists');
  }

  try {
    return await Category.create({
      ...data,
      slug: data.slug.toLowerCase(),
    });
  } catch (error: unknown) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === 11000
    ) {
      throw new Error('Category with this slug already exists');
    }
    throw error;
  }
};

const getAllCategories = async () => {
  return await Category.find().sort({ createdAt: -1 }).lean();
};

const getSingleCategory = async (id: string) => {
  const categories = await Category.aggregate([
    {
      $match: { id },
    },
    {
      $lookup: {
        from: 'products',
        localField: 'id',
        foreignField: 'categoryId',
        as: 'products',
      },
    },
  ]);

  if (!categories.length) {
    throw new Error('Category not found');
  }

  return categories[0];
};

const updateCategory = async (
  id: string,
  data: IUpdateCategory,
) => {
  const existingCategory = await Category.findOne({ id });

  if (!existingCategory) {
    throw new Error('Category not found');
  }

  if (data.slug) {
    const slugExists = await Category.findOne({
      slug: data.slug.toLowerCase(),
      id: { $ne: id },
    });

    if (slugExists) {
      throw new Error('Category with this slug already exists');
    }
  }

  try {
    const category = await Category.findOneAndUpdate(
      { id },
      {
        $set: {
          ...data,
          ...(data.slug
            ? { slug: data.slug.toLowerCase() }
            : {}),
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!category) {
      throw new Error('Category not found');
    }

    return category;
  } catch (error: unknown) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === 11000
    ) {
      throw new Error('Category with this slug already exists');
    }
    throw error;
  }
};

const deleteCategory = async (id: string) => {
  const existingCategory = await Category.findOne({ id });

  if (!existingCategory) {
    throw new Error('Category not found');
  }

  const productsCollection =
    mongoose.connection.collection('products');

  const productCount = await productsCollection.countDocuments({
    categoryId: id,
  });

  if (productCount > 0) {
    throw new Error(
      'Cannot delete category because products are assigned to it',
    );
  }

  const category = await Category.findOneAndDelete({ id });

  if (!category) {
    throw new Error('Category not found');
  }

  return category;
};

export const categoryService = {
  createCategory,
  getAllCategories,
  getSingleCategory,
  updateCategory,
  deleteCategory,
};
