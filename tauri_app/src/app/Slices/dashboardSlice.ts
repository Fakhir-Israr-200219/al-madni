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

export interface DashboardStatsDto {
  current_stock: number;
  this_month_sales: number;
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
      return await invoke<DashboardOverviewDto>('get_dashboard_overview_command');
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