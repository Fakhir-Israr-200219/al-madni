import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { invoke } from '@tauri-apps/api/core';

// =====================================================
// Types — aligned with Rust DTOs
// =====================================================

export interface CreatePaymentDto {
  invoice_id: number;
  customer_id?: number | null;
  employee_id: number;
  amount: number;
  payment_method: string;
  payment_date: string; // "YYYY-MM-DD"
  note?: string | null;
}

export interface UpdatePaymentDto {
  id: number;
  amount?: number | null;
  payment_method?: string | null;
  payment_date?: string | null; // "YYYY-MM-DD"
  note?: string | null;
}

export interface PaymentResponseDto {
  id: number;
  invoice_id: number;
  customer_id: number | null;
  employee_id: number;
  amount: number;              // rust_decimal may serialize as string — always use toNum()
  payment_method: string;
  payment_date: string;        // "YYYY-MM-DD"
  note: string | null;
  created_at: string;
  updated_at: string | null;
  customer_name: string | null;
  employee_name: string | null;
  invoice_number: string | null;
}

export interface PaymentFilterDto {
  search?: string | null;
  invoice_id?: number | null;
  customer_id?: number | null;
  customer_ids?: number[] | null;
  employee_id?: number | null;
  employee_ids?: number[] | null;
  payment_method?: string | null;
  payment_methods?: string[] | null;
  min_amount?: number | null;
  max_amount?: number | null;
  date_from?: string | null; // "YYYY-MM-DD"
  date_to?: string | null;   // "YYYY-MM-DD"
}

// =====================================================
// Payment method options (single source of truth)
// =====================================================
export const PAYMENT_METHODS = [
  'cash',
  'bank',
  'card',
  'easypaisa',
  'jazzcash',
  'cheque',
  'other',
] as const;

export type PaymentMethod = typeof PAYMENT_METHODS[number];

// =====================================================
// State
// =====================================================
export interface PaymentState {
  payments: PaymentResponseDto[];
  selectedPayment: PaymentResponseDto | null;
  invoicePayments: PaymentResponseDto[]; // one invoice ke payments (PaymentsCard ke liye)
  loading: boolean;
  error: string | null;
  statusMsg: string;
}

const initialState: PaymentState = {
  payments: [],
  selectedPayment: null,
  invoicePayments: [],
  loading: false,
  error: null,
  statusMsg: '',
};

// =====================================================
// Async Thunks
// =====================================================

// 1. Fetch All Payments (with optional filter)
export const fetchAllPayments = createAsyncThunk(
  'payment/fetchAll',
  async (filter: PaymentFilterDto | undefined, { rejectWithValue }) => {
    try {
      return await invoke<PaymentResponseDto[]>('get_all_payments_command', { filter });
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Failed to fetch payments');
    }
  }
);

// 2. Fetch Payment by ID
export const fetchPaymentById = createAsyncThunk(
  'payment/fetchById',
  async (id: number, { rejectWithValue }) => {
    try {
      return await invoke<PaymentResponseDto | null>('get_payment_by_id_command', { id });
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Payment not found');
    }
  }
);

// 3. Fetch Payments by Invoice ID (PaymentsCard ke liye)
export const fetchPaymentsByInvoiceId = createAsyncThunk(
  'payment/fetchByInvoice',
  async (invoiceId: number, { rejectWithValue }) => {
    try {
      return await invoke<PaymentResponseDto[]>('get_payments_by_invoice_id_command', {
        invoiceId,
      });
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Failed to fetch invoice payments');
    }
  }
);

// 4. Fetch Payments by Customer ID
export const fetchPaymentsByCustomerId = createAsyncThunk(
  'payment/fetchByCustomer',
  async (customerId: number, { rejectWithValue }) => {
    try {
      return await invoke<PaymentResponseDto[]>('get_payments_by_customer_id_command', {
        customerId,
      });
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Failed to fetch customer payments');
    }
  }
);

// 5. Record Payment (CREATE)
export const recordPayment = createAsyncThunk(
  'payment/record',
  async (payload: CreatePaymentDto, { dispatch, rejectWithValue }) => {
    try {
      const response = await invoke<PaymentResponseDto>('record_payment_command', {
        payload,
      });
      // Related data refresh
      dispatch(fetchAllPayments(undefined));
      dispatch(fetchPaymentsByInvoiceId(payload.invoice_id));
      return response;
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Failed to record payment');
    }
  }
);

// 6. Update Payment
export const updatePayment = createAsyncThunk(
  'payment/update',
  async (payload: UpdatePaymentDto, { dispatch, rejectWithValue }) => {
    try {
      const response = await invoke<PaymentResponseDto>('update_payment_command', {
        payload,
      });
      dispatch(fetchAllPayments(undefined));
      // invoice_id mile toh us invoice ke payments refresh karo
      if (response?.invoice_id) {
        dispatch(fetchPaymentsByInvoiceId(response.invoice_id));
      }
      return response;
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Failed to update payment');
    }
  }
);

// 7. Delete Payment
export const deletePayment = createAsyncThunk(
  'payment/delete',
  async (args: { id: number; invoice_id?: number }, { dispatch, rejectWithValue }) => {
    try {
      const affected = await invoke<number>('delete_payment_command', { id: args.id });
      dispatch(fetchAllPayments(undefined));
      if (args.invoice_id) {
        dispatch(fetchPaymentsByInvoiceId(args.invoice_id));
      }
      return { id: args.id, affected };
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Failed to delete payment');
    }
  }
);

// 8. Delete all payments of an invoice
export const deletePaymentsByInvoiceId = createAsyncThunk(
  'payment/deleteByInvoice',
  async (invoiceId: number, { dispatch, rejectWithValue }) => {
    try {
      const affected = await invoke<number>('delete_payments_by_invoice_id_command', {
        invoiceId,
      });
      dispatch(fetchAllPayments(undefined));
      dispatch(fetchPaymentsByInvoiceId(invoiceId));
      return { invoice_id: invoiceId, affected };
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Failed to delete invoice payments');
    }
  }
);

// 9. Delete all payments of a customer
export const deletePaymentsByCustomerId = createAsyncThunk(
  'payment/deleteByCustomer',
  async (customerId: number, { dispatch, rejectWithValue }) => {
    try {
      const affected = await invoke<number>('delete_payments_by_customer_id_command', {
        customerId,
      });
      dispatch(fetchAllPayments(undefined));
      return { customer_id: customerId, affected };
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Failed to delete customer payments');
    }
  }
);

// =====================================================
// Slice
// =====================================================
const paymentSlice = createSlice({
  name: 'payment',
  initialState,
  reducers: {
    clearSelectedPayment: (state) => {
      state.selectedPayment = null;
    },
    clearInvoicePayments: (state) => {
      state.invoicePayments = [];
    },
    clearPaymentStatus: (state) => {
      state.statusMsg = '';
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch All
      .addCase(fetchAllPayments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllPayments.fulfilled, (state, action) => {
        state.loading = false;
        state.payments = action.payload;
      })
      .addCase(fetchAllPayments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Fetch By ID
      .addCase(fetchPaymentById.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchPaymentById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedPayment = action.payload;
      })
      .addCase(fetchPaymentById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Fetch by Invoice
      .addCase(fetchPaymentsByInvoiceId.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPaymentsByInvoiceId.fulfilled, (state, action) => {
        state.loading = false;
        state.invoicePayments = action.payload;
      })
      .addCase(fetchPaymentsByInvoiceId.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Fetch by Customer
      .addCase(fetchPaymentsByCustomerId.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchPaymentsByCustomerId.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(fetchPaymentsByCustomerId.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Record
      .addCase(recordPayment.pending, (state) => {
        state.loading = true;
        state.statusMsg = 'Recording payment...';
        state.error = null;
      })
      .addCase(recordPayment.fulfilled, (state) => {
        state.loading = false;
        state.statusMsg = 'Payment recorded successfully!';
      })
      .addCase(recordPayment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        state.statusMsg = '';
      })

      // Update
      .addCase(updatePayment.pending, (state) => {
        state.loading = true;
        state.statusMsg = 'Updating payment...';
        state.error = null;
      })
      .addCase(updatePayment.fulfilled, (state) => {
        state.loading = false;
        state.statusMsg = 'Payment updated successfully!';
      })
      .addCase(updatePayment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        state.statusMsg = '';
      })

      // Delete
      .addCase(deletePayment.pending, (state) => {
        state.loading = true;
        state.statusMsg = 'Deleting payment...';
        state.error = null;
      })
      .addCase(deletePayment.fulfilled, (state) => {
        state.loading = false;
        state.statusMsg = 'Payment deleted successfully!';
      })
      .addCase(deletePayment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        state.statusMsg = '';
      })

      // Delete by Invoice
      .addCase(deletePaymentsByInvoiceId.fulfilled, (state) => {
        state.statusMsg = 'Invoice payments deleted.';
      })
      .addCase(deletePaymentsByInvoiceId.rejected, (state, action) => {
        state.error = action.payload as string;
      })

      // Delete by Customer
      .addCase(deletePaymentsByCustomerId.fulfilled, (state) => {
        state.statusMsg = 'Customer payments deleted.';
      })
      .addCase(deletePaymentsByCustomerId.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const { clearSelectedPayment, clearInvoicePayments, clearPaymentStatus } =
  paymentSlice.actions;
export default paymentSlice.reducer;