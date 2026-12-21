export type {
  User,
  Company,
  Address,
  AddressInput,
  Role,
  PaymentTerms,
  Permission,
} from "./model/types";
export { can, canManageUser, canGrantRole, visibleUsers } from "./model/rules";
export {
  normalizeEmail,
  isValidEmail,
  validatePassword,
  validateName,
  isValidPhone,
  initials,
  firstName,
  EMPTY_ADDRESS,
  validateAddress,
  hashPassword,
} from "@nb/commerce/account";
export { AddressBlock } from "@nb/commerce/account/ui";
export { useAccountsStore, useSessionStore } from "./model/store";
export {
  useCurrentUser,
  useCurrentCompany,
  usePermissions,
  useUsers,
  useCompanies,
} from "./model/hooks";
export {
  login,
  logout,
  changePassword,
  requestPasswordReset,
  updateProfile,
  startSessionWatch,
  newUserRecord,
  type AuthResult,
} from "./api/auth";
export {
  createUser,
  updateUserByAdmin,
  setUserActive,
  resetUserPassword,
  updateCompanySettings,
} from "./api/admin";
export { addAddress, updateAddress, removeAddress, setDefaultAddress } from "./api/addresses";
export { RoleBadge, UserAvatar } from "./ui/UserParts";
