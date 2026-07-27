import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { invoke } from '@tauri-apps/api/core';

// --- Types Aligned with Rust DTOs ---

export interface CustomerResponseDto {
  id: number;
  name: string;
  phone: string | null;
  whatsapp_number: string | null;
  email: string | null;
  address: string | null;
  area: string | null;
  city: string | null;
  postal_code: string | null;
  employee_id: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
  employee_name: string | null;
}

export interface CreateCustomerDto {
  name: string;
  phone?: string | null;
  whatsapp_number?: string | null;
  email?: string | null;
  address?: string | null;
  area?: string | null;
  city?: string | null;
  postal_code?: string | null;
  employee_id?: number | null;
  is_active?: boolean | null;
}

export interface UpdateCustomerDto {
  id: number;
  name: string;
  phone?: string | null;
  whatsapp_number?: string | null;
  email?: string | null;
  address?: string | null;
  area?: string | null;
  city?: string | null;
  postal_code?: string | null;
  employee_id?: number | null;
  is_active?: boolean | null;
}

export interface CustomerFilterDto {
  search?: string | null;
  name?: string | null;
  phone?: string | null;
  whatsapp_number?: string | null;
  email?: string | null;
  address?: string | null;
  area?: string | null;
  city?: string | null;
  postal_code?: string | null;
  employee_id?: number | null;
  employee_ids?: number[] | null;
  is_active?: boolean | null;
}

export interface CustomerState {
  customers: CustomerResponseDto[];
  selectedCustomer: CustomerResponseDto | null;
  loading: boolean;
  error: string | null;
  statusMsg: string;
}

const initialState: CustomerState = {
  customers: [],
  selectedCustomer: null,
  loading: false,
  error: null,
  statusMsg: '',
};

// --- Async Thunks ---

// 1. Fetch All Customers
export const fetchAllCustomers = createAsyncThunk(
  'customer/fetchAll',
  async (filter: CustomerFilterDto | undefined, { rejectWithValue }) => {
    try {
      return await invoke<CustomerResponseDto[]>('get_all_customers_command', { filter });
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch customers');
    }
  }
);

// 2. Fetch Customer By ID
export const fetchCustomerById = createAsyncThunk(
  'customer/fetchById',
  async (id: number, { rejectWithValue }) => {
    try {
      return await invoke<CustomerResponseDto>('get_customer_by_id_command', { id });
    } catch (error: any) {
      return rejectWithValue(error.message || 'Customer not found');
    }
  }
);

// 3. Create Customer (Re-fetches fresh joined list afterwards)
export const createCustomer = createAsyncThunk(
  'customer/create',
  async (payload: CreateCustomerDto, { dispatch, rejectWithValue }) => {
    try {
      const response = await invoke<any>('create_customer_command', { payload });
      dispatch(fetchAllCustomers(undefined));
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to create customer');
    }
  }
);

// 4. Update Customer (Re-fetches fresh joined list afterwards)
export const updateCustomer = createAsyncThunk(
  'customer/update',
  async (payload: UpdateCustomerDto, { dispatch, rejectWithValue }) => {
    try {
      const response = await invoke<any>('update_customer_command', { payload });
      dispatch(fetchAllCustomers(undefined));
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update customer');
    }
  }
);

// 5. Delete Customer
export const deleteCustomer = createAsyncThunk(
  'customer/delete',
  async (id: number, { dispatch, rejectWithValue }) => {
    try {
      await invoke<void>('delete_customer_command', { id });
      dispatch(fetchAllCustomers(undefined));
      return id;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to delete customer');
    }
  }
);

// --- Slice ---

const customerSlice = createSlice({
  name: 'customer',
  initialState,
  reducers: {
    clearSelectedCustomer: (state) => {
      state.selectedCustomer = null;
    },
    clearCustomerStatus: (state) => {
      state.statusMsg = '';
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch All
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
        state.error = action.payload as string;
      })

      // Fetch By ID
      .addCase(fetchCustomerById.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCustomerById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedCustomer = action.payload;
      })
      .addCase(fetchCustomerById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Create
      .addCase(createCustomer.pending, (state) => {
        state.loading = true;
        state.statusMsg = 'Creating customer...';
      })
      .addCase(createCustomer.fulfilled, (state) => {
        state.loading = false;
        state.statusMsg = 'Customer created successfully!';
      })
      .addCase(createCustomer.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Update
      .addCase(updateCustomer.pending, (state) => {
        state.loading = true;
        state.statusMsg = 'Updating customer...';
      })
      .addCase(updateCustomer.fulfilled, (state) => {
        state.loading = false;
        state.statusMsg = 'Customer updated successfully!';
      })
      .addCase(updateCustomer.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Delete
      .addCase(deleteCustomer.pending, (state) => {
        state.loading = true;
        state.statusMsg = 'Deleting customer...';
      })
      .addCase(deleteCustomer.fulfilled, (state) => {
        state.loading = false;
        state.statusMsg = 'Customer deleted successfully!';
      })
      .addCase(deleteCustomer.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearSelectedCustomer, clearCustomerStatus } = customerSlice.actions;
export default customerSlice.reducer;