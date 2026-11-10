import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { invoke } from '@tauri-apps/api/core';

// --- Types Aligned with Rust DTOs ---

export interface EmployeeResponseDto {
  id: number;
  company_id: number; // ✅ Add kiya
  name: string;
  email: string | null;
  phone: string | null;
  role_id: number | null;
  pin_code: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
  
  // Joined fields
  role_name: string | null; 
  company_name: string | null; // ✅ Add kiya
}

export interface CreateEmployeeDto {
  company_id: number; // ✅ Add kiya (Required)
  name: string;
  email?: string | null;
  phone?: string | null;
  role_id?: number | null;
  pin_code?: string | null;
  is_active?: boolean | null;
}

export interface UpdateEmployeeDto {
  id: number;
  company_id: number; // ✅ Add kiya (Required)
  name: string;
  email?: string | null;
  phone?: string | null;
  role_id?: number | null;
  pin_code?: string | null;
  is_active?: boolean | null;
}

export interface EmployeeFilterDto {
  search?: string | null;
  company_id?: number | null;      // ✅ Add kiya
  company_ids?: number[] | null;   // ✅ Add kiya
  role_id?: number | null;
  role_ids?: number[] | null;
  is_active?: boolean | null;
}

export interface EmployeeState {
  employees: EmployeeResponseDto[];
  selectedEmployee: EmployeeResponseDto | null;
  loading: boolean;
  error: string | null;
  statusMsg: string;
}

const initialState: EmployeeState = {
  employees: [],
  selectedEmployee: null,
  loading: false,
  error: null,
  statusMsg: '',
};

// --- Async Thunks ---

// 1. Fetch All Employees
export const fetchAllEmployees = createAsyncThunk(
  'employee/fetchAll',
  async (filter: EmployeeFilterDto | undefined, { rejectWithValue }) => {
    try {
      return await invoke<EmployeeResponseDto[]>('get_all_employees_command', { filter });
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch employees');
    }
  }
);

// 2. Fetch Employee By ID
export const fetchEmployeeById = createAsyncThunk(
  'employee/fetchById',
  async (id: number, { rejectWithValue }) => {
    try {
      return await invoke<EmployeeResponseDto>('get_employee_by_id_command', { id });
    } catch (error: any) {
      return rejectWithValue(error.message || 'Employee not found');
    }
  }
);

// 3. Create Employee
export const createEmployee = createAsyncThunk(
  'employee/create',
  async (payload: CreateEmployeeDto, { dispatch, rejectWithValue }) => {
    try {
      const response = await invoke<any>('create_employee_command', { payload });
      dispatch(fetchAllEmployees(undefined));
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to create employee');
    }
  }
);

// 4. Update Employee
export const updateEmployee = createAsyncThunk(
  'employee/update',
  async (payload: UpdateEmployeeDto, { dispatch, rejectWithValue }) => {
    try {
      const response = await invoke<any>('update_employee_command', { payload });
      dispatch(fetchAllEmployees(undefined));
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update employee');
    }
  }
);

// 5. Delete Employee
export const deleteEmployee = createAsyncThunk(
  'employee/delete',
  async (id: number, { dispatch, rejectWithValue }) => {
    try {
      await invoke<void>('delete_employee_command', { id });
      dispatch(fetchAllEmployees(undefined));
      return id;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to delete employee');
    }
  }
);

// --- Slice ---

const employeeSlice = createSlice({
  name: 'employee',
  initialState,
  reducers: {
    clearSelectedEmployee: (state) => {
      state.selectedEmployee = null;
    },
    clearEmployeeStatus: (state) => {
      state.statusMsg = '';
      state.error = null;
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
        state.error = action.payload as string;
      })

      // Fetch By ID
      .addCase(fetchEmployeeById.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchEmployeeById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedEmployee = action.payload;
      })
      .addCase(fetchEmployeeById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Create
      .addCase(createEmployee.pending, (state) => {
        state.loading = true;
        state.statusMsg = 'Creating employee...';
      })
      .addCase(createEmployee.fulfilled, (state) => {
        state.loading = false;
        state.statusMsg = 'Employee created successfully!';
      })
      .addCase(createEmployee.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Update
      .addCase(updateEmployee.pending, (state) => {
        state.loading = true;
        state.statusMsg = 'Updating employee...';
      })
      .addCase(updateEmployee.fulfilled, (state) => {
        state.loading = false;
        state.statusMsg = 'Employee updated successfully!';
      })
      .addCase(updateEmployee.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Delete
      .addCase(deleteEmployee.pending, (state) => {
        state.loading = true;
        state.statusMsg = 'Deleting employee...';
      })
      .addCase(deleteEmployee.fulfilled, (state) => {
        state.loading = false;
        state.statusMsg = 'Employee deleted successfully!';
      })
      .addCase(deleteEmployee.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearSelectedEmployee, clearEmployeeStatus } = employeeSlice.actions;
export default employeeSlice.reducer;