import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

export interface DoctorState {
  info: unknown; // Replace 'any' with your Doctor type
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: DoctorState = {
  info: null,
  status: 'idle',
  error: null,
};

// Async thunk for updating doctor info
export const updateDoctorInfo = createAsyncThunk(
  'doctor/updateDoctorInfo',
  async (doctorData: unknown, { rejectWithValue }) => {
    try {
      const response = await axios.put('/api/doctors/update-profile', doctorData);
      return response.data;
    } catch (err: unknown) {
      return rejectWithValue((err as { response?: { data?: unknown } })?.response?.data || 'Unknown error');
    }
  }
);

const doctorSlice = createSlice({
  name: 'doctor',
  initialState,
  reducers: {
    setDoctorInfo(state, action) {
      state.info = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(updateDoctorInfo.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(updateDoctorInfo.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.info = action.payload;
      })
      .addCase(updateDoctorInfo.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      });
  },
});

export const { setDoctorInfo } = doctorSlice.actions;
export default doctorSlice.reducer; 