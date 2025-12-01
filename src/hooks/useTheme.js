import { useSelector } from 'react-redux';
import { lightTheme, darkTheme } from '../styles/theme';

export const useTheme = () => {
  const isDarkMode = useSelector(state => state.darkMode.isDarkMode);
  return isDarkMode ? darkTheme : lightTheme;
};
