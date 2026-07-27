import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { invoke } from '@tauri-apps/api/core';

// --- Types Fully Aligned with Rust DTOs ---

/** Matches Rust `ProductResponseDto` */
export interface ProductResponseDto {
  id: number;
  name: string;
  sku: string | null;
  barcode: string | null;
  description: string | null;
  cost_price: number;
  selling_price: number;
  quantity: number;
  min_stock_alert: number | null;
  unit: string | null;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;

  // Entity Foreign Keys
  brand_id: number | null;
  company_id: number | null;
  category_id: number | null;

  // Joined Entity Names (Populated by SQL Join)
  brand_name: string | null;
  company_name: string | null;
  category_name: string | null;
}

/** Matches Rust `CreateProductDto` */
export interface CreateProductDto {
  name: string;
  sku?: string | null;
  barcode?: string | null;
  description?: string | null;
  cost_price: number;
  selling_price: number;
  quantity: number;
  min_stock_alert?: number | null;
  unit?: string | null;
  image_url?: string | null;
  is_active?: boolean | null;
  brand_id?: number | null;
  company_id?: number | null;
  category_id?: number | null;
}

/** Matches Rust `UpdateProductDto` */
export interface UpdateProductDto {
  id: number;
  name: string;
  sku?: string | null;
  barcode?: string | null;
  description?: string | null;
  cost_price: number;
  selling_price: number;
  quantity: number;
  min_stock_alert?: number | null;
  unit?: string | null;
  image_url?: string | null;
  is_active?: boolean | null;
  brand_id?: number | null;
  company_id?: number | null;
  category_id?: number | null;
}

/** Matches Rust `ProductFilterDto` */
export interface ProductFilterDto {
  name?: string | null;
  sku?: string | null;
  is_active?: boolean | null;
  company_id?: number | null;
  brand_id?: number | null;
  category_id?: number | null;
  company_ids?: number[] | null;
  brand_ids?: number[] | null;
  category_ids?: number[] | null;
}

/** Raw Product Model returned by Create/Update commands */
export interface ProductModel {
  id: number;
  name: string;
  sku: string | null;
  barcode: string | null;
  description: string | null;
  cost_price: number;
  selling_price: number;
  quantity: number;
  min_stock_alert: number | null;
  unit: string | null;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
  brand_id: number | null;
  company_id: number | null;
  category_id: number | null;
}

export interface ProductState {
  products: ProductResponseDto[];
  selectedProduct: ProductResponseDto | null;
  loading: boolean;
  error: string | null;
  statusMsg: string | null;
}

const initialState: ProductState = {
  products: [],
  selectedProduct: null,
  loading: false,
  error: null,
  statusMsg: null,
};

// --- Async Thunks ---

// 1. Fetch All Products with optional filter
export const fetchAllProducts = createAsyncThunk<
  ProductResponseDto[],
  ProductFilterDto | undefined,
  { rejectValue: string }
>(
  'product/fetchAll',
  async (filter, { rejectWithValue }) => {
    try {
      return await invoke<ProductResponseDto[]>('get_all_products_command', { filter });
    } catch (error: any) {
      return rejectWithValue(typeof error === 'string' ? error : error.message || 'Failed to fetch products');
    }
  }
);

// 2. Fetch Single Product By ID
export const fetchProductById = createAsyncThunk<
  ProductResponseDto,
  number,
  { rejectValue: string }
>(
  'product/fetchById',
  async (id, { rejectWithValue }) => {
    try {
      return await invoke<ProductResponseDto>('get_product_by_id_command', { id });
    } catch (error: any) {
      return rejectWithValue(typeof error === 'string' ? error : error.message || 'Product not found');
    }
  }
);

// 3. Create Product (Refetches list so JOINed names are properly loaded)
export const createProduct = createAsyncThunk<
  ProductModel,
  CreateProductDto,
  { rejectValue: string }
>(
  'product/create',
  async (payload, { dispatch, rejectWithValue }) => {
    try {
      const response = await invoke<ProductModel>('create_product_command', { payload });
      // Re-fetch product list to get joined category, brand & company names
      await dispatch(fetchAllProducts(undefined));
      return response;
    } catch (error: any) {
      return rejectWithValue(typeof error === 'string' ? error : error.message || 'Failed to create product');
    }
  }
);

// 4. Update Product (Refetches list afterwards)
export const updateProduct = createAsyncThunk<
  ProductModel,
  UpdateProductDto,
  { rejectValue: string }
>(
  'product/update',
  async (payload, { dispatch, rejectWithValue }) => {
    try {
      const response = await invoke<ProductModel>('update_product_command', { payload });
      // Re-fetch product list to refresh table state with JOINed fields
      await dispatch(fetchAllProducts(undefined));
      return response;
    } catch (error: any) {
      return rejectWithValue(typeof error === 'string' ? error : error.message || 'Failed to update product');
    }
  }
);

// 5. Delete Product
export const deleteProduct = createAsyncThunk<
  number,
  number,
  { rejectValue: string }
>(
  'product/delete',
  async (id, { dispatch, rejectWithValue }) => {
    try {
      await invoke<void>('delete_product_command', { id });
      await dispatch(fetchAllProducts(undefined));
      return id;
    } catch (error: any) {
      return rejectWithValue(typeof error === 'string' ? error : error.message || 'Failed to delete product');
    }
  }
);

// --- Slice ---

const productSlice = createSlice({
  name: 'product',
  initialState,
  reducers: {
    clearSelectedProduct: (state) => {
      state.selectedProduct = null;
    },
    clearProductStatus: (state) => {
      state.statusMsg = null;
      state.error = null;
    },
    setSelectedProduct: (state, action: PayloadAction<ProductResponseDto | null>) => {
      state.selectedProduct = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch All
      .addCase(fetchAllProducts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.products = action.payload;
      })
      .addCase(fetchAllProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Failed to fetch products';
      })

      // Fetch By ID
      .addCase(fetchProductById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProductById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedProduct = action.payload;
      })
      .addCase(fetchProductById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Product not found';
      })

      // Create
      .addCase(createProduct.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.statusMsg = 'Creating product...';
      })
      .addCase(createProduct.fulfilled, (state) => {
        state.loading = false;
        state.statusMsg = 'Product created successfully!';
      })
      .addCase(createProduct.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Failed to create product';
        state.statusMsg = null;
      })

      // Update
      .addCase(updateProduct.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.statusMsg = 'Updating product...';
      })
      .addCase(updateProduct.fulfilled, (state) => {
        state.loading = false;
        state.statusMsg = 'Product updated successfully!';
      })
      .addCase(updateProduct.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Failed to update product';
        state.statusMsg = null;
      })

      // Delete
      .addCase(deleteProduct.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.statusMsg = 'Deleting product...';
      })
      .addCase(deleteProduct.fulfilled, (state) => {
        state.loading = false;
        state.statusMsg = 'Product deleted successfully!';
      })
      .addCase(deleteProduct.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Failed to delete product';
        state.statusMsg = null;
      });
  },
});

export const { clearSelectedProduct, clearProductStatus, setSelectedProduct } = productSlice.actions;
export default productSlice.reducer;