import { createSlice } from '@reduxjs/toolkit';

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    isAuthenticated: false,
    initializing: true,
    loading: false,
    error: null,
  },
  reducers: {
    loginStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    loginSuccess: (state, action) => {
      state.loading = false;
      state.isAuthenticated = true;
      state.user = action.payload;
      state.error = null;
      // Il tutorialCompleted viene mantenuto dalla persistenza
      // Solo se non esiste (nuovo utente), viene impostato a false
      if (state.tutorialCompleted === undefined) {
        state.tutorialCompleted = false;
      }
    },
    loginFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    registerStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    registerSuccess: (state, action) => {
      state.loading = false;
      state.user = action.payload;
      state.error = null;
      // Nuovo utente, tutorial non completato
      state.tutorialCompleted = false;
    },
    registerFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    logout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      // Mantieni tutorialCompleted anche dopo logout
    },
    updateProfile: (state, action) => {
      state.user = { ...state.user, ...action.payload };
    },
    setInitializing: (state, action) => {
      state.initializing = action.payload;
    },
    setTutorialCompleted: (state, action) => {
      state.tutorialCompleted = action.payload;
    },
  },
});

export const {
  loginStart,
  loginSuccess,
  loginFailure,
  registerStart,
  registerSuccess,
  registerFailure,
  logout,
  updateProfile,
  setInitializing,
  setTutorialCompleted,
} = authSlice.actions;

export default authSlice.reducer;