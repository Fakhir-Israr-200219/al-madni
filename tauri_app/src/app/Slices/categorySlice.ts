import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { invoke } from '@tauri-apps/api/core';

export interface Category {
  id: number;
  name: string;
  description?: string | null;
  is_active: boolean;
}

export interface CategoryState {
  categories: Category[];
  selectedCategory: Category | null;
  loading: boolean;
  error: string | null;
}

const initialState: CategoryState = {
  categories: [],
  selectedCategory: null,
  loading: false,
  error: null,
};

// ==========================================
// FIX HERE: Type generics for createAsyncThunk
// Syntax: createAsyncThunk<ReturnType, ArgumentType>
// ==========================================

// No argument required when dispatching
export const fetchAllCategories = createAsyncThunk<Category[], void | undefined>(
  'category/fetchAll',
  async (filter) => {
    return await invoke<Category[]>('get_all_categories_command', { filter });
  }
);

// Expects id: number
export const fetchCategoryById = createAsyncThunk<Category, number>(
  'category/fetchById',
  async (id) => {
    return await invoke<Category>('get_category_by_id_command', { id });
  }
);

// Expects payload object
export const createCategory = createAsyncThunk<Category, any>(
  'category/create',
  async (payload) => {
    return await invoke<Category>('create_category_command', { payload });
  }
);

// Expects payload object
export const updateCategory = createAsyncThunk<Category, any>(
  'category/update',
  async (payload) => {
    return await invoke<Category>('update_category_command', { payload });
  }
);

// Expects id: number
export const deleteCategory = createAsyncThunk<number, number>(
  'category/delete',
  async (id) => {
    await invoke<void>('delete_category_command', { id });
    return id;
  }
);

const categorySlice = createSlice({
  name: 'category',
  initialState,
  reducers: {
    clearSelectedCategory: (state) => {
      state.selectedCategory = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllCategories.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllCategories.fulfilled, (state, action) => {
        state.loading = false;
        state.categories = action.payload;
      })
      .addCase(fetchAllCategories.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch categories';
      })
      .addCase(fetchCategoryById.fulfilled, (state, action) => {
        state.selectedCategory = action.payload;
      })
      .addCase(createCategory.fulfilled, (state, action) => {
        state.categories.push(action.payload);
      })
      .addCase(updateCategory.fulfilled, (state, action) => {
        const index = state.categories.findIndex((cat) => cat.id === action.payload.id);
        if (index !== -1) state.categories[index] = action.payload;
      })
      .addCase(deleteCategory.fulfilled, (state, action) => {
        state.categories = state.categories.filter((cat) => cat.id !== action.payload);
      });
  },
});

export const { clearSelectedCategory } = categorySlice.actions;
export default categorySlice.reducer;