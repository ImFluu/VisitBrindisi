import { createSlice } from '@reduxjs/toolkit';

const languageSlice = createSlice({
  name: 'language',
  initialState: {
    currentLanguage: 'it',
    availableLanguages: [
      { code: 'it', name: 'Italiano', nativeName: 'Italiano' },
      { code: 'en', name: 'Inglese', nativeName: 'English' },
    ],
  },
  reducers: {
    setLanguage: (state, action) => {
      state.currentLanguage = action.payload;
    },
  },
});

export const { setLanguage } = languageSlice.actions;
export default languageSlice.reducer;