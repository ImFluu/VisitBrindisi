export const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

export const validatePassword = (password) => {
  return password && password.length >= 6;
};

export const validateName = (name) => {
  return name && name.length >= 2;
};

export const validateCardNumber = (number) => {
  const cleaned = number.replace(/\s/g, '');
  return cleaned.length === 16 && /^\d+$/.test(cleaned);
};

export const validateCVV = (cvv) => {
  return cvv && cvv.length === 3 && /^\d+$/.test(cvv);
};

export const validateExpiryDate = (date) => {
  if (!date || date.length !== 5) return false;
  
  const [month, year] = date.split('/');
  const currentYear = new Date().getFullYear() % 100;
  const currentMonth = new Date().getMonth() + 1;
  
  const monthNum = parseInt(month, 10);
  const yearNum = parseInt(year, 10);
  
  if (monthNum < 1 || monthNum > 12) return false;
  if (yearNum < currentYear) return false;
  if (yearNum === currentYear && monthNum < currentMonth) return false;
  
  return true;
};

export const validateForm = (fields) => {
  const errors = {};
  
  if (fields.email && !validateEmail(fields.email)) {
    errors.email = 'Email non valida';
  }
  
  if (fields.password && !validatePassword(fields.password)) {
    errors.password = 'Password deve essere di almeno 6 caratteri';
  }
  
  if (fields.name && !validateName(fields.name)) {
    errors.name = 'Nome deve essere di almeno 2 caratteri';
  }
  
  if (fields.surname && !validateName(fields.surname)) {
    errors.surname = 'Cognome deve essere di almeno 2 caratteri';
  }
  
  if (fields.cardNumber && !validateCardNumber(fields.cardNumber)) {
    errors.cardNumber = 'Numero carta non valido';
  }
  
  if (fields.cvv && !validateCVV(fields.cvv)) {
    errors.cvv = 'CVV non valido';
  }
  
  if (fields.expiryDate && !validateExpiryDate(fields.expiryDate)) {
    errors.expiryDate = 'Data di scadenza non valida';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};