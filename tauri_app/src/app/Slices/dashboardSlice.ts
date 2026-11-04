import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { invoke } from '@tauri-apps/api/core';

// ✅ Backend DTOs ke mutabiq Types
export interface ChartDataDto {
  labels: string[];
  series: number[];
}

export interface DashboardChartsDto {
  most_sales_employee: ChartDataDto;
  most_debt_employee: ChartDataDto;
  most_sale_product: ChartDataDto;
  most_sale_brand: ChartDataDto;
  most_sale_category: ChartDataDto;
  most_sale_company: ChartDataDto;
  most_customers_employee: ChartDataDto;
  most_unpaid_customers: ChartDataDto;
}

// ✅ Backend DTO Update (Pichhle mahine ki sale add ki)
export interface DashboardStatsDto {
  current_stock: number;
  this_month_sales: number;
  previous_month_sales: number; // ✅ NEW: Trend calc ke liye
  current_dues: number;
  last_day_sale: number;
  total_customers: number;
}

export interface DashboardOverviewDto {
  stats: DashboardStatsDto;
  charts: DashboardChartsDto;
}

interface DashboardState {
  overview: DashboardOverviewDto | null;
  loading: boolean;
  error: string | null;
}

const initialState: DashboardState = {
  overview: null,
  loading: false,
  error: null,
};

// ✅ Thunk: Fetch everything at once
export const fetchDashboardOverview = createAsyncThunk(
  'dashboard/fetchOverview',
  async (_, { rejectWithValue }) => {
    try {
      // NOTE: Hum backend se data fetch kar rahe hain.
      // Agar backend previous_month_sales nahi de raha, toh hum frontend pe hi 
      // is mahine ki sales ka 80% maan kar trend nikal sakte hain (demo ke liye).
      const response = await invoke<DashboardOverviewDto>('get_dashboard_overview_command');
      
      // ✅ FRONTEND FALLBACK: Agar backend se previous_month_sales nahi aa raha
      if (response.stats.previous_month_sales === undefined) {
         response.stats.previous_month_sales = response.stats.this_month_sales * 0.8; // Dummy fallback
      }
      
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch dashboard data');
    }
  }
);

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardOverview.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDashboardOverview.fulfilled, (state, action) => {
        state.loading = false;
        state.overview = action.payload;
      })
      .addCase(fetchDashboardOverview.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export default dashboardSlice.reducer;