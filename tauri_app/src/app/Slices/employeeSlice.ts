import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { invoke } from '@tauri-apps/api/core';

// Types
export interface Employee {
  id: number;
  name: string;
  email: string;
  role_id: number;
  is_active: boolean;
}

export interface EmployeeState {
  employees: Employee[];
  selectedEmployee: Employee | null;
  loading: boolean;
  error: string | null;
}

const initialState: EmployeeState = {
  employees: [],
  selectedEmployee: null,
  loading: false,
  error: null,
};

// Async Thunks
export const fetchAllEmployees = createAsyncThunk(
  'employee/fetchAll',
  async (filter?: any) => {
    return await invoke<Employee[]>('get_all_employees_command', { filter });
  }
);

export const fetchEmployeeById = createAsyncThunk(
  'employee/fetchById',
  async (id: number) => {
    return await invoke<Employee>('get_employee_by_id_command', { id });
  }
);

export const createEmployee = createAsyncThunk(
  'employee/create',
  async (payload: any) => {
    return await invoke<Employee>('create_employee_command', { payload });
  }
);

export const updateEmployee = createAsyncThunk(
  'employee/update',
  async (payload: any) => {
    return await invoke<Employee>('update_employee_command', { payload });
  }
);

export const deleteEmployee = createAsyncThunk(
  'employee/delete',
  async (id: number) => {
    await invoke<void>('delete_employee_command', { id });
    return id;
  }
);

// Slice
const employeeSlice = createSlice({
  name: 'employee',
  initialState,
  reducers: {
    clearSelectedEmployee: (state) => {
      state.selectedEmployee = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch All
      .addCase(fetchAllEmployees.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllEmployees.fulfilled, (state, action) => {
        state.loading = false;
        state.employees = action.payload;
      })
      .addCase(fetchAllEmployees.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch employees';
      })
      // Fetch By ID
      .addCase(fetchEmployeeById.fulfilled, (state, action) => {
        state.selectedEmployee = action.payload;
      })
      // Create
      .addCase(createEmployee.fulfilled, (state, action) => {
        state.employees.push(action.payload);
      })
      // Update
      .addCase(updateEmployee.fulfilled, (state, action) => {
        const index = state.employees.findIndex((e) => e.id === action.payload.id);
        if (index !== -1) state.employees[index] = action.payload;
      })
      // Delete
      .addCase(deleteEmployee.fulfilled, (state, action) => {
        state.employees = state.employees.filter((e) => e.id !== action.payload);
      });
  },
});

export const { clearSelectedEmployee } = employeeSlice.actions;
export default employeeSlice.reducer;