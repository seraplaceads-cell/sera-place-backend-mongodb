
import mongoose, { Schema, model } from 'mongoose';
import { randomUUID } from 'crypto';

// ==============================
// PRODUCT
// ==============================

const productSchema = new Schema(
  {
    id: {
      type: String,
      default: () => randomUUID(),
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: null,
    },
    brand: {
      type: String,
      default: null,
    },
    categoryId: {
      type: String,
     
      required: true,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    thumbnail: {
      type: String,
      required: true,
    },
    images: {
      type: [String],
      default: [],
    },
    videoUrl: {
      type: String,
      default: null,
    },
    model: {
      type: String,
      default: null,
    },
    material: {
      type: String,
      default: null,
    },
    price: {
      type: Number,
      required: true,
    },
    specialPrice: {
      type: Number,
      default: null,
    },
    discount: {
      type: Number,
      default: null,
    },
    stock: {
      type: Number,
      default: 0,
    },
    weight: {
      type: Number,
      default: null,
    },
    dimensions: {
      type: Schema.Types.Mixed,
      default: null,
    },
    dangerousGoods: {
      type: Boolean,
      default: false,
    },
    warrantyType: {
      type: String,
      default: null,
    },
    warrantyPeriod: {
      type: String,
      default: null,
    },
    highlights: {
      type: [String],
      default: [],
    },
    rating: {
      type: Number,
      default: 0,
    },
    reviewCount: {
      type: Number,
      default: 0,
    },
    viewCount: {
      type: Number,
      default: 0,
    },
    likeCount: {
      type: Number,
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'products',
  },
);

// ==============================
// PRODUCT COLOR VARIANT
// ==============================

const productColorVariantSchema = new Schema(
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
    color: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'productcolorvariants',
  },
);

// ==============================
// PRODUCT SIZE VARIANT
// ==============================

const productSizeVariantSchema = new Schema(
  {
    id: {
      type: String,
      default: () => randomUUID(),
      unique: true,
      index: true,
    },
    colorVariantId: {
      type: String,
     
      required: true,
      index: true,
    },
    size: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
    },
    specialPrice: {
      type: Number,
      default: null,
    },
    stock: {
      type: Number,
      default: 0,
    },
    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'productsizevariants',
  },
);

// One size cannot be duplicated under the same color.
productSizeVariantSchema.index(
  { colorVariantId: 1, size: 1 },
  { unique: true },
);

// ==============================
// MODELS
// ==============================

export const Product =
  mongoose.models.Product ||
  model('Product', productSchema);

export const ProductColorVariant =
  mongoose.models.ProductColorVariant ||
  model('ProductColorVariant', productColorVariantSchema);

export const ProductSizeVariant =
  mongoose.models.ProductSizeVariant ||
  model('ProductSizeVariant', productSizeVariantSchema);
