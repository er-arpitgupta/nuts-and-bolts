/**
 * Customer-account logic shared by the storefronts: validation, addresses, countries and password
 * hashing. UI components live in `@nb/commerce/account/ui` and Google sign-in in
 * `@nb/commerce/account/google`, so code that only validates never loads them.
 */
export {
  NAME_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  firstName,
  initials,
  isValidEmail,
  isValidPhone,
  normalizeEmail,
  passwordStrength,
  validateName,
  validatePassword,
} from "./validation";
export {
  EMPTY_ADDRESS,
  formatAddress,
  validateAddress,
  type Address,
  type AddressInput,
} from "./address";
export { COUNTRY_CODES, countryName, countryOptions } from "./countries";
export { hashPassword, verifyPassword } from "./password";
