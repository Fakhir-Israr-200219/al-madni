import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { invoke } from "@tauri-apps/api/core";

// Types
export interface CompanyModel {
  id: number;
  name: string;
  phone: string | null;
}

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

// --- Thunks (Async Tauri Invokes) ---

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

export const registerCompany = createAsyncThunk(
  "company/registerCompany",
  async (payload: { name: string; phone: string | null }, { dispatch, rejectWithValue }) => {
    try {
      const response = await invoke<CompanyModel>("register_company_command", { payload });
      dispatch(fetchCompanies()); // Nayi list automatically fetch karega
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to register company");
    }
  }
);

export const updateCompany = createAsyncThunk(
  "company/updateCompany",
  async (payload: { id: number; name: string; phone: string | null }, { dispatch, rejectWithValue }) => {
    try {
      const response = await invoke<CompanyModel>("update_company_command", { payload });
      dispatch(fetchCompanies());
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to update company");
    }
  }
);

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

// --- Slice ---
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
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch Companies
      .addCase(fetchCompanies.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCompanies.fulfilled, (state, action) => {
        state.loading = false;
        state.companies = action.payload;
      })
      .addCase(fetchCompanies.rejected, (state, action) => {
        state.loading = false;
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Register Company
      .addCase(registerCompany.pending, (state) => {
        state.statusMsg = "Saving...";
        state.statusColor = "blue";
      })
      .addCase(registerCompany.fulfilled, (state, action) => {
        state.statusMsg = `Success! Saved with ID: ${action.payload.id}`;
        state.statusColor = "green";
      })
      .addCase(registerCompany.rejected, (state, action) => {
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Update Company
      .addCase(updateCompany.pending, (state) => {
        state.statusMsg = "Updating...";
        state.statusColor = "blue";
      })
      .addCase(updateCompany.fulfilled, (state, action) => {
        state.statusMsg = `Success! Company ID: ${action.payload.id} updated.`;
        state.statusColor = "green";
      })
      .addCase(updateCompany.rejected, (state, action) => {
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Search Company
      .addCase(searchCompanyById.fulfilled, (state, action) => {
        state.searchedCompany = action.payload;
        state.statusMsg = `Found company: ${action.payload.name}`;
        state.statusColor = "green";
      })
      .addCase(searchCompanyById.rejected, (state, action) => {
        state.searchedCompany = null;
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Delete Company
      .addCase(deleteCompany.pending, (state) => {
        state.statusMsg = "Deleting...";
        state.statusColor = "blue";
      })
      .addCase(deleteCompany.fulfilled, (state, action) => {
        state.statusMsg = `Company ID: ${action.payload} deleted successfully.`;
        state.statusColor = "green";
      })
      .addCase(deleteCompany.rejected, (state, action) => {
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      });
  },
});

export const { clearSearchedCompany, setStatus, resetStatus } = companySlice.actions;
export default companySlice.reducer;