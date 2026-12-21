import account from "./account";
import admin from "./admin";
import apply from "./apply";
import approvals from "./approvals";
import auth from "./auth";
import brand from "./brand";
import cart from "./cart";
import catalog from "./catalog";
import checkout from "./checkout";
import company from "./company";
import compare from "./compare";
import contact from "./contact";
import dashboard from "./dashboard";
import help from "./help";
import home from "./home";
import invoices from "./invoices";
import lists from "./lists";
import nav from "./nav";
import notifications from "./notifications";
import orders from "./orders";
import quickOrder from "./quickOrder";
import quotes from "./quotes";

/**
 * English source dictionary. Keys are namespaced by feature (`cart.title`); each namespace file
 * is typed so its keys must start with its prefix. `MessageKey` is derived from this object, so a
 * misspelled key in `t()` is a compile error, and every other language must provide every key.
 */
const en = {
  ...brand,
  ...nav,
  ...notifications,
  ...catalog,
  ...cart,
  ...checkout,
  ...quickOrder,
  ...quotes,
  ...orders,
  ...invoices,
  ...approvals,
  ...dashboard,
  ...account,
  ...company,
  ...lists,
  ...compare,
  ...auth,
  ...apply,
  ...help,
  ...contact,
  ...admin,
  ...home,
};

export default en;
