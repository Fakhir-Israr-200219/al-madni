import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { invoke } from '@tauri-apps/api/core';

export interface Customer {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  is_active: boolean;
}

export interface CustomerState {
  customers: Customer[];
  selectedCustomer: Customer | null;
  loading: boolean;
  error: string | null;
}

const initialState: CustomerState = {
  customers: [],
  selectedCustomer: null,
  loading: false,
  error: null,
};

// Async Thunks
export const fetchAllCustomers = createAsyncThunk(
  'customer/fetchAll',
  async (filter?: any) => {
    return await invoke<Customer[]>('get_all_customers_command', { filter });
  }
);

export const fetchCustomerById = createAsyncThunk(
  'customer/fetchById',
  async (id: number) => {
    return await invoke<Customer>('get_customer_by_id_command', { id });
  }
);

export const createCustomer = createAsyncThunk(
  'customer/create',
  async (payload: any) => {
    return await invoke<Customer>('create_customer_command', { payload });
  }
);

export const updateCustomer = createAsyncThunk(
  'customer/update',
  async (payload: any) => {
    return await invoke<Customer>('update_customer_command', { payload });
  }
);

export const deleteCustomer = createAsyncThunk(
  'customer/delete',
  async (id: number) => {
    await invoke<void>('delete_customer_command', { id });
    return id;
  }
);

const customerSlice = createSlice({
  name: 'customer',
  initialState,
  reducers: {
    clearSelectedCustomer: (state) => {
      state.selectedCustomer = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllCustomers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllCustomers.fulfilled, (state, action) => {
        state.loading = false;
        state.customers = action.payload;
      })
      .addCase(fetchAllCustomers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch customers';
      })
      .addCase(fetchCustomerById.fulfilled, (state, action) => {
        state.selectedCustomer = action.payload;
      })
      .addCase(createCustomer.fulfilled, (state, action) => {
        state.customers.push(action.payload);
      })
      .addCase(updateCustomer.fulfilled, (state, action) => {
        const index = state.customers.findIndex((c) => c.id === action.payload.id);
        if (index !== -1) state.customers[index] = action.payload;
      })
      .addCase(deleteCustomer.fulfilled, (state, action) => {
        state.customers = state.customers.filter((c) => c.id !== action.payload);
      });
  },
});

export const { clearSelectedCustomer } = customerSlice.actions;
export default customerSlice.reducer;