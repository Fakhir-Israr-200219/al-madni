import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { invoke } from "@tauri-apps/api/core";

// --- Types (Rust DTOs se match) ---

export interface CreditResponseDto {
  id: number;
  customer_id: number | null;
  employee_id: number;
  invoice_id: number;
  total_invoice_amount: number;
  balance: number;
  current_paid_amount: number;
  created_at: string;
  updated_at: string | null;
}

export interface CreditWithDetailsDto {
  id: number;
  customer_id: number | null;
  employee_id: number;
  invoice_id: number;
  total_invoice_amount: number;
  balance: number;
  current_paid_amount: number;
  created_at: string;      // chrono::NaiveDateTime -> JSON string
  updated_at: string | null;
  customer_name: string | null;
  employee_name: string;
  invoice_number: string;
}

export interface CreateCreditDto {
  customer_id: number | null;
  employee_id: number;
  invoice_id: number;
  total_invoice_amount: number;
  balance: number;
  current_paid_amount: number;
}

export interface UpdateCreditDto {
  id: number;
  customer_id?: number | null;
  employee_id?: number;
  balance?: number;
  current_paid_amount?: number;
}

interface CreditState {
  credits: CreditWithDetailsDto[];
  searchedCredit: CreditResponseDto | null;
  searchedCreditWithDetails: CreditWithDetailsDto | null;
  customerCredits: CreditResponseDto[];
  loading: boolean;
  statusMsg: string;
  statusColor: string;
}

const initialState: CreditState = {
  credits: [],
  searchedCredit: null,
  searchedCreditWithDetails: null,
  customerCredits: [],
  loading: false,
  statusMsg: "",
  statusColor: "black",
};

// --- Thunks ---

// 1. Create Credit
export const createCredit = createAsyncThunk(
  "credit/createCredit",
  async (payload: CreateCreditDto, { dispatch, rejectWithValue }) => {
    try {
      const response = await invoke<CreditResponseDto>("create_credit_command", { payload });
      dispatch(fetchAllCreditsWithDetails());
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to create credit");
    }
  }
);

// 2. Fetch All Credits (with details)
export const fetchAllCreditsWithDetails = createAsyncThunk(
  "credit/fetchAllCreditsWithDetails",
  async (_, { rejectWithValue }) => {
    try {
      const data = await invoke<CreditWithDetailsDto[]>("get_all_credits_with_details_command");
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to fetch credits");
    }
  }
);

// 3. Get Credit By ID
export const getCreditById = createAsyncThunk(
  "credit/getCreditById",
  async (id: number, { rejectWithValue }) => {
    try {
      const data = await invoke<CreditResponseDto | null>("get_credit_by_id_command", { id });
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Credit not found");
    }
  }
);

// 4. Get Credit By ID (with details)
export const getCreditByIdWithDetails = createAsyncThunk(
  "credit/getCreditByIdWithDetails",
  async (id: number, { rejectWithValue }) => {
    try {
      const data = await invoke<CreditWithDetailsDto | null>(
        "get_credit_by_id_with_details_command",
        { id }
      );
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Credit not found");
    }
  }
);

// 5. Get Credits By Customer ID
export const getCreditsByCustomerId = createAsyncThunk(
  "credit/getCreditsByCustomerId",
  async (customer_id: number, { rejectWithValue }) => {
    try {
      const data = await invoke<CreditResponseDto[]>("get_credits_by_customer_id_command", {
        customerId: customer_id,
      });
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to fetch customer credits");
    }
  }
);

// 6. Get Credit By Invoice ID
export const getCreditByInvoiceId = createAsyncThunk(
  "credit/getCreditByInvoiceId",
  async (invoice_id: number, { rejectWithValue }) => {
    try {
      const data = await invoke<CreditResponseDto | null>("get_credit_by_invoice_id_command", {
        invoiceId: invoice_id,
      });
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Credit not found for this invoice");
    }
  }
);

// 7. Update Credit
export const updateCredit = createAsyncThunk(
  "credit/updateCredit",
  async (payload: UpdateCreditDto, { dispatch, rejectWithValue }) => {
    try {
      // ✅ Decimal ko string banao, aur fields ko camelCase mein bhejo
      const tauriPayload: any = {
        id: payload.id,
      };
      if (payload.customer_id !== undefined) {
        tauriPayload.customerId = payload.customer_id;
      }
      if (payload.employee_id !== undefined) {
        tauriPayload.employeeId = payload.employee_id;
      }
      if (payload.balance !== undefined) {
        tauriPayload.balance = String(payload.balance);
      }
      if (payload.current_paid_amount !== undefined) {
        tauriPayload.currentPaidAmount = String(payload.current_paid_amount);
      }

      console.log("🚀 Tauri payload:", tauriPayload);

      const response = await invoke<CreditResponseDto>("update_credit_command", {
        payload: tauriPayload,
      });
      dispatch(fetchAllCreditsWithDetails());
      return response;
    } catch (error: any) {
      console.error("❌ RAW ERROR:", error);
      return rejectWithValue(error?.toString() || "Failed to update credit");
    }
  }
);

// 8. Delete Credit
export const deleteCredit = createAsyncThunk(
  "credit/deleteCredit",
  async (id: number, { dispatch, rejectWithValue }) => {
    try {
      const deleted = await invoke<number>("delete_credit_command", { id });
      dispatch(fetchAllCreditsWithDetails());
      return deleted;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to delete credit");
    }
  }
);

// 9. Delete Credits By Invoice ID
export const deleteCreditsByInvoiceId = createAsyncThunk(
  "credit/deleteCreditsByInvoiceId",
  async (invoice_id: number, { dispatch, rejectWithValue }) => {
    try {
      const deleted = await invoke<number>("delete_credits_by_invoice_id_command", {
        invoiceId: invoice_id,
      });
      dispatch(fetchAllCreditsWithDetails());
      return deleted;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to delete credits");
    }
  }
);

// 10. Delete Credits By Customer ID
export const deleteCreditsByCustomerId = createAsyncThunk(
  "credit/deleteCreditsByCustomerId",
  async (customer_id: number, { dispatch, rejectWithValue }) => {
    try {
      const deleted = await invoke<number>("delete_credits_by_customer_id_command", {
        customerId: customer_id,
      });
      dispatch(fetchAllCreditsWithDetails());
      return deleted;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to delete credits");
    }
  }
);

// --- Slice ---
const creditSlice = createSlice({
  name: "credit",
  initialState,
  reducers: {
    clearSearchedCredit: (state) => {
      state.searchedCredit = null;
      state.searchedCreditWithDetails = null;
    },
    clearCustomerCredits: (state) => {
      state.customerCredits = [];
    },
    setCreditStatus: (state, action: PayloadAction<{ msg: string; color: string }>) => {
      state.statusMsg = action.payload.msg;
      state.statusColor = action.payload.color;
    },
    resetCreditStatus: (state) => {
      state.statusMsg = "";
      state.statusColor = "black";
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch All Credits With Details
      .addCase(fetchAllCreditsWithDetails.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchAllCreditsWithDetails.fulfilled, (state, action) => {
        state.loading = false;
        state.credits = action.payload;
      })
      .addCase(fetchAllCreditsWithDetails.rejected, (state, action) => {
        state.loading = false;
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Create Credit
      .addCase(createCredit.pending, (state) => {
        state.statusMsg = "Saving credit...";
        state.statusColor = "blue";
      })
      .addCase(createCredit.fulfilled, (state, action) => {
        state.statusMsg = `Success! Credit saved with ID: ${action.payload.id}`;
        state.statusColor = "green";
      })
      .addCase(createCredit.rejected, (state, action) => {
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Update Credit
      .addCase(updateCredit.pending, (state) => {
        state.statusMsg = "Updating credit...";
        state.statusColor = "blue";
      })
      .addCase(updateCredit.fulfilled, (state, action) => {
        state.statusMsg = `Success! Credit ID: ${action.payload.id} updated.`;
        state.statusColor = "green";
      })
      .addCase(updateCredit.rejected, (state, action) => {
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Get Credit By ID
      .addCase(getCreditById.fulfilled, (state, action) => {
        state.searchedCredit = action.payload;
        if (action.payload) {
          state.statusMsg = `Found credit ID: ${action.payload.id}`;
          state.statusColor = "green";
        } else {
          state.statusMsg = "Credit not found";
          state.statusColor = "orange";
        }
      })
      .addCase(getCreditById.rejected, (state, action) => {
        state.searchedCredit = null;
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Get Credit By ID With Details
      .addCase(getCreditByIdWithDetails.fulfilled, (state, action) => {
        state.searchedCreditWithDetails = action.payload;
        if (action.payload) {
          state.statusMsg = `Found credit ID: ${action.payload.id}`;
          state.statusColor = "green";
        } else {
          state.statusMsg = "Credit not found";
          state.statusColor = "orange";
        }
      })
      .addCase(getCreditByIdWithDetails.rejected, (state, action) => {
        state.searchedCreditWithDetails = null;
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Get Credits By Customer ID
      .addCase(getCreditsByCustomerId.fulfilled, (state, action) => {
        state.customerCredits = action.payload;
        state.statusMsg = `Found ${action.payload.length} credit(s) for customer`;
        state.statusColor = "green";
      })
      .addCase(getCreditsByCustomerId.rejected, (state, action) => {
        state.customerCredits = [];
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Get Credit By Invoice ID
      .addCase(getCreditByInvoiceId.fulfilled, (state, action) => {
        state.searchedCredit = action.payload;
        if (action.payload) {
          state.statusMsg = `Found credit ID: ${action.payload.id} for invoice`;
          state.statusColor = "green";
        } else {
          state.statusMsg = "No credit found for this invoice";
          state.statusColor = "orange";
        }
      })
      .addCase(getCreditByInvoiceId.rejected, (state, action) => {
        state.searchedCredit = null;
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Delete Credit
      .addCase(deleteCredit.pending, (state) => {
        state.statusMsg = "Deleting credit...";
        state.statusColor = "blue";
      })
      .addCase(deleteCredit.fulfilled, (state, action) => {
        state.statusMsg = `Credit ID: ${action.payload} deleted successfully.`;
        state.statusColor = "green";
      })
      .addCase(deleteCredit.rejected, (state, action) => {
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Delete Credits By Invoice ID
      .addCase(deleteCreditsByInvoiceId.pending, (state) => {
        state.statusMsg = "Deleting credits by invoice...";
        state.statusColor = "blue";
      })
      .addCase(deleteCreditsByInvoiceId.fulfilled, (state, action) => {
        state.statusMsg = `${action.payload} credit(s) deleted for invoice.`;
        state.statusColor = "green";
      })
      .addCase(deleteCreditsByInvoiceId.rejected, (state, action) => {
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Delete Credits By Customer ID
      .addCase(deleteCreditsByCustomerId.pending, (state) => {
        state.statusMsg = "Deleting credits by customer...";
        state.statusColor = "blue";
      })
      .addCase(deleteCreditsByCustomerId.fulfilled, (state, action) => {
        state.statusMsg = `${action.payload} credit(s) deleted for customer.`;
        state.statusColor = "green";
      })
      .addCase(deleteCreditsByCustomerId.rejected, (state, action) => {
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      });
  },
});

export const {
  clearSearchedCredit,
  clearCustomerCredits,
  setCreditStatus,
  resetCreditStatus,
} = creditSlice.actions;

export default creditSlice.reducer;