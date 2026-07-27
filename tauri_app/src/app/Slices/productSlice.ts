import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { invoke } from '@tauri-apps/api/core';

export interface Product {
  id: number;
  name: string;
  sku?: string;
  selling_price: number;
  is_active: boolean;
}

export interface ProductState {
  products: Product[];
  selectedProduct: Product | null;
  loading: boolean;
  error: string | null;
}

const initialState: ProductState = {
  products: [],
  selectedProduct: null,
  loading: false,
  error: null,
};

// Async Thunks
export const fetchAllProducts = createAsyncThunk(
  'product/fetchAll',
  async (filter?: any) => {
    return await invoke<Product[]>('get_all_products_command', { filter });
  }
);

export const fetchProductById = createAsyncThunk(
  'product/fetchById',
  async (id: number) => {
    return await invoke<Product>('get_product_by_id_command', { id });
  }
);

export const createProduct = createAsyncThunk(
  'product/create',
  async (payload: any) => {
    return await invoke<Product>('create_product_command', { payload });
  }
);

export const updateProduct = createAsyncThunk(
  'product/update',
  async (payload: any) => {
    return await invoke<Product>('update_product_command', { payload });
  }
);

export const deleteProduct = createAsyncThunk(
  'product/delete',
  async (id: number) => {
    await invoke<void>('delete_product_command', { id });
    return id;
  }
);

const productSlice = createSlice({
  name: 'product',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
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
        state.error = action.error.message || 'Failed to fetch products';
      })
      .addCase(fetchProductById.fulfilled, (state, action) => {
        state.selectedProduct = action.payload;
      })
      .addCase(createProduct.fulfilled, (state, action) => {
        state.products.push(action.payload);
      })
      .addCase(updateProduct.fulfilled, (state, action) => {
        const index = state.products.findIndex((p) => p.id === action.payload.id);
        if (index !== -1) state.products[index] = action.payload;
      })
      .addCase(deleteProduct.fulfilled, (state, action) => {
        state.products = state.products.filter((p) => p.id !== action.payload);
      });
  },
});

export default productSlice.reducer;