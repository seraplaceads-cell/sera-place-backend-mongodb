
import { Request, Response } from 'express';



import { ProductService } from './product.service';
import { catchAsync } from '../../shared/catchAsync';
import { sendResponse } from '../../shared/sendResponse';

// ==============================
// CREATE PRODUCT
// ==============================

const createProduct = catchAsync(async (req: Request, res: Response) => {
  const result = await ProductService.createProduct(req.body);

  sendResponse(res, {
    httpStatusCode: 201,
    success: true,
    message: 'Product created successfully',
    data: result,
  });
});

// ==============================
// GET ALL PRODUCTS
// ==============================

const getAllProducts = catchAsync(async (req: Request, res: Response) => {
  const result = await ProductService.getAllProducts(req.query);

  sendResponse(res, {
    httpStatusCode: 200,
    success: true,
    message: 'Products fetched successfully',
    data: result,
  });
});

// ==============================
// GET SINGLE PRODUCT
// ==============================

const getSingleProduct = catchAsync(async (req: Request, res: Response) => {
  const { slug } = req.params;

  const result = await ProductService.getSingleProduct(slug as string);

  sendResponse(res, {
    httpStatusCode: 200,
    success: true,
    message: 'Product fetched successfully',
    data: result,
  });
});

// ==============================
// UPDATE PRODUCT
// ==============================

const updateProduct = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;

  const result = await ProductService.updateProduct(id as string, req.body);

  sendResponse(res, {
    httpStatusCode: 200,
    success: true,
    message: 'Product updated successfully',
    data: result,
  });
});

// ==============================
// DELETE PRODUCT
// ==============================

const deleteProduct = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;

  const result = await ProductService.deleteProduct(id as string);

  sendResponse(res, {
    httpStatusCode: 200,
    success: true,
    message: 'Product deleted successfully',
    data: result,
  });
});

// ==============================
// EXPORT
// ==============================

export const ProductController = {
  createProduct,
  getAllProducts,
  getSingleProduct,
  updateProduct,
  deleteProduct,
};
