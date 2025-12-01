import { createSlice } from '@reduxjs/toolkit';

const paymentSlice = createSlice({
  name: 'payments',
  initialState: {
    payments: [],
    paymentMethods: [],
    loading: false,
    error: null,
  },
  reducers: {
    fetchPaymentsStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchPaymentsSuccess: (state, action) => {
      state.loading = false;
      state.payments = action.payload;
      state.error = null;
    },
    fetchPaymentsFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    fetchPaymentMethodsStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchPaymentMethodsSuccess: (state, action) => {
      state.loading = false;
      state.paymentMethods = action.payload;
      state.error = null;
    },
    fetchPaymentMethodsFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    addPayment: (state, action) => {
      state.payments.push(action.payload);
    },
    addPaymentMethod: (state, action) => {
      state.paymentMethods.push(action.payload);
    },
    deletePaymentMethod: (state, action) => {
      state.paymentMethods = state.paymentMethods.filter(method => method.id !== action.payload);
    },
  },
});

export const {
  fetchPaymentsStart,
  fetchPaymentsSuccess,
  fetchPaymentsFailure,
  fetchPaymentMethodsStart,
  fetchPaymentMethodsSuccess,
  fetchPaymentMethodsFailure,
  addPayment,
  addPaymentMethod,
  deletePaymentMethod,
} = paymentSlice.actions;

export default paymentSlice.reducer;