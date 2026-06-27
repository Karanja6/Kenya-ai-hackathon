export const cleanDigits = (value: string, maxLength?: number) => {
  const digits = value.replace(/\D/g, "");
  return maxLength ? digits.slice(0, maxLength) : digits;
};

export const isValidPhoneNumber = (phone: string) => {
  return /^\d{10}$/.test(phone);
};

export const isValidCardNumber = (cardNumber: string) => {
  return /^\d{16}$/.test(cardNumber);
};

export const isValidCvv = (cvv: string) => {
  return /^\d{3}$/.test(cvv);
};

export const formatCardNumber = (value: string) => {
  const digits = cleanDigits(value, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
};

export const formatExpiryDate = (value: string) => {
  const digits = cleanDigits(value, 4);

  if (digits.length <= 2) return digits;

  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
};

export const isValidExpiryDate = (expiryDate: string) => {
  return /^(0[1-9]|1[0-2])\/\d{2}$/.test(expiryDate);
};