// Caricamento dei font personalizzati
import * as Font from 'expo-font';

export const loadFonts = async () => {
  await Font.loadAsync({
    'QualyBold': require('./Qualy Bold.ttf'),
  });
};
