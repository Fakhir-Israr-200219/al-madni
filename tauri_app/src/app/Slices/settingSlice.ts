import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { invoke } from '@tauri-apps/api/core';

// ✅ Types (Backend DTOs ke mutabiq)
export interface SettingDto {
  key: string;
  value: string;
}

export interface UpdateSettingsDto {
  settings: SettingDto[];
}

export interface SettingsResponseDto {
  settings: Record<string, string>; // HashMap frontend mein Object ban jata hai
}

interface SettingsState {
  settings: Record<string, string>;
  loading: boolean;
  error: string | null;
}

const initialState: SettingsState = {
  settings: {},
  loading: false,
  error: null,
};

// ✅ 1. Fetch Settings
export const fetchSettings = createAsyncThunk(
  'settings/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await invoke<SettingsResponseDto>('get_settings_command');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch settings');
    }
  }
);

// ✅ 2. Update Settings (Bulk)
export const updateSettings = createAsyncThunk(
  'settings/update',
  async (payload: UpdateSettingsDto, { rejectWithValue }) => {
    try {
      return await invoke<SettingsResponseDto>('update_settings_command', { payload });
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update settings');
    }
  }
);

// ✅ 3. Verify PIN (Invoice ya Payment edit ke waqt)
export const verifyPin = createAsyncThunk(
  'settings/verifyPin',
  async (
    { pinType, enteredPin }: { pinType: string; enteredPin: string },
    { rejectWithValue }
  ) => {
    try {
      return await invoke<boolean>('verify_pin_command', {
        pinType,
        enteredPin,
      });
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to verify PIN');
    }
  }
);

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    // Agar zaroorat pade toh clear function
    clearSettings: (state) => {
      state.settings = {};
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch
      .addCase(fetchSettings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSettings.fulfilled, (state, action) => {
        state.loading = false;
        state.settings = action.payload.settings;
      })
      .addCase(fetchSettings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Update
      .addCase(updateSettings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateSettings.fulfilled, (state, action) => {
        state.loading = false;
        state.settings = action.payload.settings;
      })
      .addCase(updateSettings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Verify Pin
      .addCase(verifyPin.pending, (state) => {
        state.loading = true;
      })
      .addCase(verifyPin.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(verifyPin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearSettings } = settingsSlice.actions;
export default settingsSlice.reducer;