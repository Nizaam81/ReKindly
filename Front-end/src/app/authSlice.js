import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import * as authService from "../services/authService.js";

const storage = typeof window === "undefined" ? null : window.sessionStorage;

export const loginUser = createAsyncThunk(
  "auth/login",
  async (credentials, { rejectWithValue }) => {
    try {
      const session = await authService.login(credentials);
      storage?.setItem("reuseconnect_token", session.token);
      return session;
    } catch (error) {
      return rejectWithValue({ message: error.message, status: error.status });
    }
  },
);

export const adminLoginUser = createAsyncThunk(
  "auth/adminLogin",
  async (credentials, { rejectWithValue }) => {
    try {
      const session = await authService.adminLogin(credentials);
      if (session.user?.role !== "admin" || session.user.isAdmin !== true) {
        throw new Error("This account does not have administrator access.");
      }
      storage?.setItem("reuseconnect_token", session.token);
      return session;
    } catch (error) {
      return rejectWithValue({ message: error.message, status: error.status });
    }
  },
);

export const registerUser = createAsyncThunk(
  "auth/register",
  async (details, { rejectWithValue }) => {
    try {
      const session = await authService.register(details);
      storage?.setItem("reuseconnect_token", session.token);
      return session;
    } catch (error) {
      return rejectWithValue({ message: error.message, status: error.status });
    }
  },
);

export const loadCurrentUser = createAsyncThunk(
  "auth/currentUser",
  async (_, { rejectWithValue }) => {
    try {
      const { user } = await authService.getCurrentUser();
      return user;
    } catch (error) {
      if (error.status === 401) {
        storage?.removeItem("reuseconnect_token");
      }
      return rejectWithValue({ message: error.message, status: error.status });
    }
  },
  {
    condition: (_, { getState }) => getState().auth.status !== "loading",
  },
);

export const signOut = createAsyncThunk(
  "auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      await authService.logout();
      return true;
    } catch (error) {
      return rejectWithValue(error.message);
    } finally {
      storage?.removeItem("reuseconnect_token");
    }
  },
);

const savedToken = storage?.getItem("reuseconnect_token") || null;

const initialState = {
  user: null,
  token: savedToken,
  status: savedToken ? "hydrating" : "idle",
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    profileUpdated(state, action) {
      state.user = action.payload;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(loginUser.pending, (state) => {
        state.status = "loading";
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.status = "idle";
      })
      .addCase(loginUser.rejected, (state) => {
        state.status = "idle";
      })
      .addCase(adminLoginUser.pending, (state) => {
        state.status = "loading";
      })
      .addCase(adminLoginUser.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.status = "idle";
      })
      .addCase(adminLoginUser.rejected, (state) => {
        state.status = "idle";
      })
      .addCase(registerUser.pending, (state) => {
        state.status = "loading";
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.status = "idle";
      })
      .addCase(registerUser.rejected, (state) => {
        state.status = "idle";
      })
      .addCase(loadCurrentUser.pending, (state) => {
        state.status = "loading";
      })
      .addCase(loadCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = "idle";
      })
      .addCase(loadCurrentUser.rejected, (state, action) => {
        state.status = "idle";
        if (action.payload?.status === 401) {
          state.user = null;
          state.token = null;
        }
      })
      .addCase(signOut.pending, (state) => {
        state.status = "loading";
      })
      .addCase(signOut.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.status = "idle";
      })
      .addCase(signOut.rejected, (state) => {
        state.user = null;
        state.token = null;
        state.status = "idle";
      });
  },
});

export const { profileUpdated } = authSlice.actions;
export default authSlice.reducer;
