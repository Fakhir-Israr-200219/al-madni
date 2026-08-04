import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { invoke } from "@tauri-apps/api/core";

// ============================================================
// TYPES — Complete Company Model (matches backend)
// ============================================================

export interface CompanyModel {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  logo_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}

// DTOs for Create & Update
export interface CreateCompanyInput {
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  logo_url?: string | null;
  is_active?: boolean | null;
}

export interface UpdateCompanyInput {
  id: number;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  logo_url?: string | null;
  is_active?: boolean | null;
}

// ============================================================
// STATE
// ============================================================

interface CompanyState {
  companies: CompanyModel[];
  searchedCompany: CompanyModel | null;
  loading: boolean;
  statusMsg: string;
  statusColor: string;
}

const initialState: CompanyState = {
  companies: [],
  searchedCompany: null,
  loading: false,
  statusMsg: "",
  statusColor: "black",
};

// ============================================================
// THUNKS
// ============================================================

// 1. Fetch All Companies
export const fetchCompanies = createAsyncThunk(
  "company/fetchCompanies",
  async (_, { rejectWithValue }) => {
    try {
      const data = await invoke<CompanyModel[]>("get_all_companies_command");
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to fetch companies");
    }
  }
);

// 2. Register Company — Complete fields
export const registerCompany = createAsyncThunk(
  "company/registerCompany",
  async (payload: CreateCompanyInput, { dispatch, rejectWithValue }) => {
    try {
      const response = await invoke<CompanyModel>("register_company_command", { payload });
      dispatch(fetchCompanies());
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to register company");
    }
  }
);

// 3. Update Company — Complete fields
export const updateCompany = createAsyncThunk(
  "company/updateCompany",
  async (payload: UpdateCompanyInput, { dispatch, rejectWithValue }) => {
    try {
      const response = await invoke<CompanyModel>("update_company_command", { payload });
      dispatch(fetchCompanies());
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to update company");
    }
  }
);

// 4. Search Company By ID
export const searchCompanyById = createAsyncThunk(
  "company/searchCompanyById",
  async (id: number, { rejectWithValue }) => {
    try {
      const data = await invoke<CompanyModel>("get_company_by_id_command", { id });
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Company not found");
    }
  }
);

// 5. Delete Company
export const deleteCompany = createAsyncThunk(
  "company/deleteCompany",
  async (id: number, { dispatch, rejectWithValue }) => {
    try {
      await invoke("delete_company_command", { id });
      dispatch(fetchCompanies());
      return id;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to delete company");
    }
  }
);

// ============================================================
// SLICE
// ============================================================

const companySlice = createSlice({
  name: "company",
  initialState,
  reducers: {
    clearSearchedCompany: (state) => {
      state.searchedCompany = null;
    },
    setStatus: (state, action: PayloadAction<{ msg: string; color: string }>) => {
      state.statusMsg = action.payload.msg;
      state.statusColor = action.payload.color;
    },
    resetStatus: (state) => {
      state.statusMsg = "";
      state.statusColor = "black";
    },
  },
  extraReducers: (builder) => {
    builder
      // ===== Fetch Companies =====
      .addCase(fetchCompanies.pending, (state) => {
        state.loading = true;
        state.statusMsg = "Loading companies...";
        state.statusColor = "blue";
      })
      .addCase(fetchCompanies.fulfilled, (state, action) => {
        state.loading = false;
        state.companies = action.payload;
        state.statusMsg = `${action.payload.length} companies loaded.`;
        state.statusColor = "green";
      })
      .addCase(fetchCompanies.rejected, (state, action) => {
        state.loading = false;
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // ===== Register Company =====
      .addCase(registerCompany.pending, (state) => {
        state.statusMsg = "Saving company...";
        state.statusColor = "blue";
      })
      .addCase(registerCompany.fulfilled, (state, action) => {
        state.statusMsg = `✅ "${action.payload.name}" saved successfully! (ID: ${action.payload.id})`;
        state.statusColor = "green";
      })
      .addCase(registerCompany.rejected, (state, action) => {
        state.statusMsg = `❌ Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // ===== Update Company =====
      .addCase(updateCompany.pending, (state) => {
        state.statusMsg = "Updating company...";
        state.statusColor = "blue";
      })
      .addCase(updateCompany.fulfilled, (state, action) => {
        state.statusMsg = `✅ "${action.payload.name}" updated successfully! (ID: ${action.payload.id})`;
        state.statusColor = "green";
      })
      .addCase(updateCompany.rejected, (state, action) => {
        state.statusMsg = `❌ Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // ===== Search Company =====
      .addCase(searchCompanyById.pending, (state) => {
        state.statusMsg = "Searching...";
        state.statusColor = "blue";
      })
      .addCase(searchCompanyById.fulfilled, (state, action) => {
        state.searchedCompany = action.payload;
        state.statusMsg = `✅ Found: ${action.payload.name} (ID: ${action.payload.id})`;
        state.statusColor = "green";
      })
      .addCase(searchCompanyById.rejected, (state, action) => {
        state.searchedCompany = null;
        state.statusMsg = `❌ Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // ===== Delete Company =====
      .addCase(deleteCompany.pending, (state) => {
        state.statusMsg = "Deleting company...";
        state.statusColor = "blue";
      })
      .addCase(deleteCompany.fulfilled, (state, action) => {
        state.statusMsg = `✅ Company ID ${action.payload} deleted successfully.`;
        state.statusColor = "green";
      })
      .addCase(deleteCompany.rejected, (state, action) => {
        state.statusMsg = `❌ Error: ${action.payload}`;
        state.statusColor = "red";
      });
  },
});

// ============================================================
// EXPORTS
// ============================================================

export const { clearSearchedCompany, setStatus, resetStatus } = companySlice.actions;
export default companySlice.reducer;