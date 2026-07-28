import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { invoke } from '@tauri-apps/api/core';

export interface Role {
  id: number;
  name: string;
  description?: string;
  is_active: boolean;
}

export interface RoleState {
  roles: Role[];
  loading: boolean;
  error: string | null;
}

const initialState: RoleState = {
  roles: [],
  loading: false,
  error: null,
};

// Async Thunks
export const fetchAllRoles = createAsyncThunk<Role[], void | undefined>(
  'role/fetchAll',
  async () => {
    return await invoke<Role[]>('get_all_roles_command');
  }
);

export const fetchRoleById = createAsyncThunk(
  'role/fetchById',
  async (id: number) => {
    return await invoke<Role>('get_role_by_id_command', { id });
  }
);

export const createRole = createAsyncThunk(
  'role/create',
  async (payload: any) => {
    return await invoke<Role>('create_role_command', { payload });
  }
);

export const updateRole = createAsyncThunk(
  'role/update',
  async (payload: any) => {
    return await invoke<Role>('update_role_command', { payload });
  }
);

export const deleteRole = createAsyncThunk(
  'role/delete',
  async (id: number) => {
    await invoke<void>('delete_role_command', { id });
    return id;
  }
);

const roleSlice = createSlice({
  name: 'role',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllRoles.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllRoles.fulfilled, (state, action) => {
        state.loading = false;
        state.roles = action.payload;
      })
      .addCase(fetchAllRoles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch roles';
      })
      .addCase(createRole.fulfilled, (state, action) => {
        state.roles.push(action.payload);
      })
      .addCase(updateRole.fulfilled, (state, action) => {
        const index = state.roles.findIndex((r) => r.id === action.payload.id);
        if (index !== -1) state.roles[index] = action.payload;
      })
      .addCase(deleteRole.fulfilled, (state, action) => {
        state.roles = state.roles.filter((r) => r.id !== action.payload);
      });
  },
});

export default roleSlice.reducer;