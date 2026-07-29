import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { invoke } from "@tauri-apps/api/core";

// --- Types ---
export interface BrandWithCompanyDto {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
  company_id: number;
  company_name: string | null;
  created_at: string;
  updated_at: string | null;
}

// Updated according to backend multi-field filter DTO
export interface BrandFilterInput {
  search?: string;
  name?: string;
  description?: string;
  company_name?: string;
  is_active?: boolean;
  company_id?: number;
}

interface BrandState {
  brands: BrandWithCompanyDto[];
  searchedBrand: BrandWithCompanyDto | null;
  loading: boolean;
  statusMsg: string;
  statusColor: string;
}

const initialState: BrandState = {
  brands: [],
  searchedBrand: null,
  loading: false,
  statusMsg: "",
  statusColor: "black",
};

// --- Thunks (Async Tauri Invokes) ---

// 1. Fetch All Brands (with optional multi-field filters)
export const fetchBrands = createAsyncThunk(
  "brand/fetchBrands",
  async (filter: BrandFilterInput | undefined, { rejectWithValue }) => {
    try {
      const data = await invoke<BrandWithCompanyDto[]>("get_all_brands_command", { filter });
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to fetch brands");
    }
  }
);

// 2. Create Brand
export const createBrand = createAsyncThunk(
  "brand/createBrand",
  async (
    payload: { name: string; description: string | null; is_active?: boolean; company_id: number },
    { dispatch, rejectWithValue }
  ) => {
    try {
      const response = await invoke<BrandWithCompanyDto>("create_brand_command", { payload });
      dispatch(fetchBrands(undefined));
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to create brand");
    }
  }
);

// 3. Update Brand
export const updateBrand = createAsyncThunk(
  "brand/updateBrand",
  async (
    payload: { id: number; name: string; description: string | null; is_active?: boolean; company_id: number },
    { dispatch, rejectWithValue }
  ) => {
    try {
      const response = await invoke<BrandWithCompanyDto>("update_brand_command", { payload });
      dispatch(fetchBrands(undefined));
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to update brand");
    }
  }
);

// 4. Search Brand By ID
export const searchBrandById = createAsyncThunk(
  "brand/searchBrandById",
  async (id: number, { rejectWithValue }) => {
    try {
      const data = await invoke<BrandWithCompanyDto>("get_brand_by_id_command", { id });
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Brand not found");
    }
  }
);

// 5. Delete Brand
export const deleteBrand = createAsyncThunk(
  "brand/deleteBrand",
  async (id: number, { dispatch, rejectWithValue }) => {
    try {
      await invoke("delete_brand_command", { id });
      dispatch(fetchBrands(undefined));
      return id;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to delete brand");
    }
  }
);

// --- Slice ---
const brandSlice = createSlice({
  name: "brand",
  initialState,
  reducers: {
    clearSearchedBrand: (state) => {
      state.searchedBrand = null;
    },
    setBrandStatus: (state, action: PayloadAction<{ msg: string; color: string }>) => {
      state.statusMsg = action.payload.msg;
      state.statusColor = action.payload.color;
    },
    resetBrandStatus: (state) => {
      state.statusMsg = "";
      state.statusColor = "black";
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Brands
      .addCase(fetchBrands.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchBrands.fulfilled, (state, action) => {
        state.loading = false;
        state.brands = action.payload;
      })
      .addCase(fetchBrands.rejected, (state, action) => {
        state.loading = false;
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Create Brand
      .addCase(createBrand.pending, (state) => {
        state.statusMsg = "Saving brand...";
        state.statusColor = "blue";
      })
      .addCase(createBrand.fulfilled, (state, action) => {
        state.statusMsg = `Success! Brand saved with ID: ${action.payload.id}`;
        state.statusColor = "green";
      })
      .addCase(createBrand.rejected, (state, action) => {
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Update Brand
      .addCase(updateBrand.pending, (state) => {
        state.statusMsg = "Updating brand...";
        state.statusColor = "blue";
      })
      .addCase(updateBrand.fulfilled, (state, action) => {
        state.statusMsg = `Success! Brand ID: ${action.payload.id} updated.`;
        state.statusColor = "green";
      })
      .addCase(updateBrand.rejected, (state, action) => {
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Search Brand By ID
      .addCase(searchBrandById.fulfilled, (state, action) => {
        state.searchedBrand = action.payload;
        state.statusMsg = `Found brand: ${action.payload.name}`;
        state.statusColor = "green";
      })
      .addCase(searchBrandById.rejected, (state, action) => {
        state.searchedBrand = null;
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      })

      // Delete Brand
      .addCase(deleteBrand.pending, (state) => {
        state.statusMsg = "Deleting brand...";
        state.statusColor = "blue";
      })
      .addCase(deleteBrand.fulfilled, (state, action) => {
        state.statusMsg = `Brand ID: ${action.payload} deleted successfully.`;
        state.statusColor = "green";
      })
      .addCase(deleteBrand.rejected, (state, action) => {
        state.statusMsg = `Error: ${action.payload}`;
        state.statusColor = "red";
      });
  },
});

export const { clearSearchedBrand, setBrandStatus, resetBrandStatus } = brandSlice.actions;
export default brandSlice.reducer;