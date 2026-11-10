import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { invoke } from '@tauri-apps/api/core';

// --- Types Aligned with Rust DTOs ---

export interface InvoiceItemInputDto {
  product_id: number;
  quantity: number;
  unit_price: number;
  discount_percentage?: number | null;
  manual_discount?: number | null;
  total_discount?: number | null;
  subtotal: number;
}

export interface InvoiceItemModel {
  id: number;
  invoice_id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  discount_percentage?: number | null;
  manual_discount?: number | null;
  total_discount?: number | null;
  subtotal: number;
  created_at: string;
}

// ✅ Updated CreateInvoiceDto — company_id added
export interface CreateInvoiceDto {
  invoice_number: string;
  company_id: number; // ✅ Add kiya (Required)
  customer_id?: number | null;
  employee_id: number;
  total_amount: number;
  discount_amount?: number | null;
  tax_amount?: number | null;
  grand_total: number;
  due_amount?: number | null;
  status: string;
  items?: InvoiceItemInputDto[] | null;
  created_at?: string | null;
}

// ✅ Updated UpdateInvoiceDto — company_id added
export interface UpdateInvoiceDto {
  id: number;
  invoice_number: string;
  company_id: number; // ✅ Add kiya (Required)
  customer_id?: number | null;
  employee_id: number;
  total_amount: number;
  discount_amount?: number | null;
  tax_amount?: number | null;
  grand_total: number;
  due_amount?: number | null;
  status: string;
  created_at?: string | null;
  items?: InvoiceItemInputDto[] | null;
}

// ✅ Updated InvoiceResponseDto — company_id & company_name added
export interface InvoiceResponseDto {
  id: number;
  invoice_number: string;
  company_id: number; // ✅ Add kiya
  customer_id: number | null;
  employee_id: number;
  total_amount: number;
  discount_amount: number;
  tax_amount: number;
  grand_total: number;
  due_amount: number;
  status: string;
  created_at: string;
  updated_at: string | null;
  customer_name: string | null;
  employee_name: string | null;
  company_name: string | null; // ✅ Add kiya
}

// ✅ Updated InvoiceWithItemsResponseDto — company_id & company_name added
export interface InvoiceWithItemsResponseDto {
  id: number;
  invoice_number: string;
  company_id: number; // ✅ Add kiya
  customer_id: number | null;
  employee_id: number;
  total_amount: number;
  discount_amount: number;
  tax_amount: number;
  grand_total: number;
  due_amount: number;
  status: string;
  created_at: string;
  updated_at: string | null;
  customer_name: string | null;
  employee_name: string | null;
  company_name: string | null; // ✅ Add kiya
  items: InvoiceItemModel[];
}

// ✅ Updated InvoiceFilterDto — company_id & company_ids added
export interface InvoiceFilterDto {
  search?: string | null;
  invoice_number?: string | null;
  company_id?: number | null;       // ✅ Add kiya
  company_ids?: number[] | null;    // ✅ Add kiya
  customer_id?: number | null;
  customer_ids?: number[] | null;
  employee_id?: number | null;
  employee_ids?: number[] | null;
  status?: string | null;
  min_grand_total?: number | null;
  max_grand_total?: number | null;
  date_from?: string | null;
  date_to?: string | null;
}

export interface InvoiceState {
  invoices: InvoiceResponseDto[];
  selectedInvoice: InvoiceResponseDto | null;
  selectedInvoiceWithItems: InvoiceWithItemsResponseDto | null;
  loading: boolean;
  error: string | null;
  statusMsg: string;
}

const initialState: InvoiceState = {
  invoices: [],
  selectedInvoice: null,
  selectedInvoiceWithItems: null,
  loading: false,
  error: null,
  statusMsg: '',
};

// --- Async Thunks ---

// 1. Fetch All Invoices
export const fetchAllInvoices = createAsyncThunk(
  'invoice/fetchAll',
  async (filter: InvoiceFilterDto | undefined, { rejectWithValue }) => {
    try {
      return await invoke<InvoiceResponseDto[]>('get_all_invoices_command', { filter });
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch invoices');
    }
  }
);

// 2. Fetch Invoice By ID
export const fetchInvoiceById = createAsyncThunk(
  'invoice/fetchById',
  async (id: number, { rejectWithValue }) => {
    try {
      return await invoke<InvoiceResponseDto>('get_invoice_by_id_command', { id });
    } catch (error: any) {
      return rejectWithValue(error.message || 'Invoice not found');
    }
  }
);

// 3. Fetch Invoice With Line Items
export const fetchInvoiceWithItems = createAsyncThunk(
  'invoice/fetchWithItems',
  async (invoiceId: number, { rejectWithValue }) => {
    try {
      return await invoke<InvoiceWithItemsResponseDto>('get_invoice_with_line_items_command', {
        invoiceId: invoiceId,
      });
    } catch (error: any) {
      console.error('Tauri invoke error:', error);
      return rejectWithValue(error.message || 'Failed to fetch invoice items');
    }
  }
);

// 4. Fetch Invoice By Number
export const fetchInvoiceByNumber = createAsyncThunk(
  'invoice/fetchByNumber',
  async (invoiceNumber: string, { rejectWithValue }) => {
    try {
      return await invoke<InvoiceResponseDto>('get_invoice_by_number_command', {
        invoice_number: invoiceNumber,
      });
    } catch (error: any) {
      return rejectWithValue(error.message || 'Invoice not found');
    }
  }
);

// 5. Create Invoice
export const createInvoice = createAsyncThunk(
  'invoice/create',
  async (payload: CreateInvoiceDto, { dispatch, rejectWithValue }) => {
    try {
      const response = await invoke<any>('create_invoice_command', { payload });
      dispatch(fetchAllInvoices(undefined));
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to create invoice');
    }
  }
);

// 6. Update Invoice
export const updateInvoice = createAsyncThunk(
  'invoice/update',
  async (payload: UpdateInvoiceDto, { dispatch, rejectWithValue }) => {
    try {
      const response = await invoke<InvoiceWithItemsResponseDto>(
        'update_invoice_command',
        { payload }
      );
      dispatch(fetchAllInvoices(undefined));
      return response; 
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update invoice');
    }
  }
);

// 7. Delete Invoice
export const deleteInvoice = createAsyncThunk(
  'invoice/delete',
  async (id: number, { dispatch, rejectWithValue }) => {
    try {
      await invoke<void>('delete_invoice_command', { id });
      dispatch(fetchAllInvoices(undefined));
      return id;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to delete invoice');
    }
  }
);

// --- Slice ---

const invoiceSlice = createSlice({
  name: 'invoice',
  initialState,
  reducers: {
    clearSelectedInvoice: (state) => {
      state.selectedInvoice = null;
      state.selectedInvoiceWithItems = null;
    },
    clearInvoiceStatus: (state) => {
      state.statusMsg = '';
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch All
      .addCase(fetchAllInvoices.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllInvoices.fulfilled, (state, action) => {
        state.loading = false;
        state.invoices = action.payload;
      })
      .addCase(fetchAllInvoices.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Fetch By ID
      .addCase(fetchInvoiceById.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchInvoiceById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedInvoice = action.payload;
      })
      .addCase(fetchInvoiceById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Fetch With Items
      .addCase(fetchInvoiceWithItems.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInvoiceWithItems.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedInvoiceWithItems = action.payload;
        console.log('✅ Invoice with items loaded:', action.payload);
      })
      .addCase(fetchInvoiceWithItems.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        console.error('❌ Failed to fetch invoice with items:', action.payload);
      })

      // Fetch By Number
      .addCase(fetchInvoiceByNumber.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchInvoiceByNumber.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedInvoice = action.payload;
      })
      .addCase(fetchInvoiceByNumber.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Create
      .addCase(createInvoice.pending, (state) => {
        state.loading = true;
        state.statusMsg = 'Creating invoice...';
      })
      .addCase(createInvoice.fulfilled, (state) => {
        state.loading = false;
        state.statusMsg = 'Invoice created successfully!';
      })
      .addCase(createInvoice.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Update
      .addCase(updateInvoice.pending, (state) => {
        state.loading = true;
        state.statusMsg = 'Updating invoice...';
      })
      .addCase(updateInvoice.fulfilled, (state, action) => {
        state.loading = false;
        state.statusMsg = 'Invoice updated successfully!';
        state.selectedInvoiceWithItems = action.payload;
      })
      .addCase(updateInvoice.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Delete
      .addCase(deleteInvoice.pending, (state) => {
        state.loading = true;
        state.statusMsg = 'Deleting invoice...';
      })
      .addCase(deleteInvoice.fulfilled, (state) => {
        state.loading = false;
        state.statusMsg = 'Invoice deleted successfully!';
      })
      .addCase(deleteInvoice.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearSelectedInvoice, clearInvoiceStatus } = invoiceSlice.actions;
export default invoiceSlice.reducer;