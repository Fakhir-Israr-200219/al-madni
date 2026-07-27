import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { invoke } from '@tauri-apps/api/core';

export interface Invoice {
  id: number;
  invoice_number: string;
  customer_id?: number;
  employee_id: number;
  grand_total: number;
  status: string;
}

export interface InvoiceState {
  invoices: Invoice[];
  selectedInvoice: any | null;
  loading: boolean;
  error: string | null;
}

const initialState: InvoiceState = {
  invoices: [],
  selectedInvoice: null,
  loading: false,
  error: null,
};

// Async Thunks
export const fetchAllInvoices = createAsyncThunk(
  'invoice/fetchAll',
  async (filter?: any) => {
    return await invoke<Invoice[]>('get_all_invoices_command', { filter });
  }
);

export const fetchInvoiceWithItems = createAsyncThunk(
  'invoice/fetchWithItems',
  async (invoiceId: number) => {
    return await invoke<any>('get_invoice_with_line_items_command', { invoiceId });
  }
);

export const fetchInvoiceByNumber = createAsyncThunk(
  'invoice/fetchByNumber',
  async (invoiceNumber: string) => {
    return await invoke<Invoice>('get_invoice_by_number_command', { invoiceNumber });
  }
);

export const createInvoice = createAsyncThunk(
  'invoice/create',
  async (payload: any) => {
    return await invoke<Invoice>('create_invoice_command', { payload });
  }
);

export const updateInvoice = createAsyncThunk(
  'invoice/update',
  async (payload: any) => {
    return await invoke<Invoice>('update_invoice_command', { payload });
  }
);

export const deleteInvoice = createAsyncThunk(
  'invoice/delete',
  async (id: number) => {
    await invoke<void>('delete_invoice_command', { id });
    return id;
  }
);

const invoiceSlice = createSlice({
  name: 'invoice',
  initialState,
  reducers: {
    clearSelectedInvoice: (state) => {
      state.selectedInvoice = null;
    },
  },
  extraReducers: (builder) => {
    builder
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
        state.error = action.error.message || 'Failed to fetch invoices';
      })
      .addCase(fetchInvoiceWithItems.fulfilled, (state, action) => {
        state.selectedInvoice = action.payload;
      })
      .addCase(createInvoice.fulfilled, (state, action) => {
        state.invoices.unshift(action.payload);
      })
      .addCase(updateInvoice.fulfilled, (state, action) => {
        const index = state.invoices.findIndex((i) => i.id === action.payload.id);
        if (index !== -1) state.invoices[index] = action.payload;
      })
      .addCase(deleteInvoice.fulfilled, (state, action) => {
        state.invoices = state.invoices.filter((i) => i.id !== action.payload);
      });
  },
});

export const { clearSelectedInvoice } = invoiceSlice.actions;
export default invoiceSlice.reducer;