export {
  APPLICATION_STATUSES,
  ACCOUNT_MANAGERS,
  EMPLOYEE_BANDS,
  INDUSTRIES,
  REFERRAL_SOURCES,
  REQUESTED_TERMS,
  SPEND_BANDS,
  type ApplicationField,
  type ApplicationInput,
  type EmployeeBand,
  type Industry,
  type ReferralSource,
  type SpendBand,
  type TradeApplication,
} from "./model/types";
export {
  APPLICATION_FIELDS,
  EMPTY_APPLICATION,
  MAX_CREDIT_LIMIT,
  MESSAGE_MAX_LENGTH,
  creditLimitError,
  employeeBandLabel,
  isValidReference,
  normalizeReference,
  spendBandLabel,
  suggestedCreditLimit,
  validateApplication,
  type ApplicationErrors,
} from "./model/rules";
export { useApplication, useApplicationStore, useApplications } from "./model/store";
export {
  applicationPath,
  applicationSignInError,
  approveApplication,
  buildApplication,
  checkApplicationStatus,
  rejectApplication,
  submitApplication,
  type ApprovalResult,
} from "./api/workflow";
export { ApplicationStatusBadge } from "./ui/ApplicationStatusBadge";
