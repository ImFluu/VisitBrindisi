import { createSlice } from '@reduxjs/toolkit';

const attractionSlice = createSlice({
  name: 'attractions',
  initialState: {
    attractions: [],
    restaurants: [],
    bnb: [],
    loading: false,
    error: null,
  },
  reducers: {
    fetchAttractionsStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchAttractionsSuccess: (state, action) => {
      state.loading = false;
      state.attractions = action.payload;
      state.error = null;
    },
    fetchAttractionsFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    fetchRestaurantsStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchRestaurantsSuccess: (state, action) => {
      state.loading = false;
      state.restaurants = action.payload;
      state.error = null;
    },
    fetchRestaurantsFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    fetchBNBStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchBNBSuccess: (state, action) => {
      state.loading = false;
      state.bnb = action.payload;
      state.error = null;
    },
    fetchBNBFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
  },
});

export const {
  fetchAttractionsStart,
  fetchAttractionsSuccess,
  fetchAttractionsFailure,
  fetchRestaurantsStart,
  fetchRestaurantsSuccess,
  fetchRestaurantsFailure,
  fetchBNBStart,
  fetchBNBSuccess,
  fetchBNBFailure,
} = attractionSlice.actions;

export default attractionSlice.reducer;