
const phoneRegex = /^01[3-9]\d{8}$/;

export const validatePhoneNumber = (phone: string): boolean => {
  return phoneRegex.test(phone);
};

export const normalizePhoneNumber = (phone: string): string => {
  return phone.replace(/\D/g, "").replace(/^88/, "");
};
