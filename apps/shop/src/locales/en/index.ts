import account from "./account";
import admin from "./admin";
import affiliate from "./affiliate";
import alerts from "./alerts";
import analytics from "./analytics";
import auth from "./auth";
import blog from "./blog";
import brand from "./brand";
import card from "./card";
import cart from "./cart";
import catalog from "./catalog";
import chat from "./chat";
import checkout from "./checkout";
import collections from "./collections";
import color from "./color";
import compare from "./compare";
import consent from "./consent";
import contact from "./contact";
import giftcards from "./giftcards";
import help from "./help";
import home from "./home";
import loyalty from "./loyalty";
import newsletter from "./newsletter";
import notifications from "./notifications";
import orders from "./orders";
import payments from "./payments";
import policies from "./policies";
import product from "./product";
import qa from "./qa";
import registry from "./registry";
import returns from "./returns";
import reviews from "./reviews";
import shell from "./shell";
import stores from "./stores";
import wishlist from "./wishlist";

/**
 * English source dictionary of Nuts & Bolts Shop. Keys are namespaced by feature (`cart.title`); each
 * namespace file is typed so its keys must start with its prefix and has one owner (see the file's
 * comment). `MessageKey` is derived from this object, so a misspelled key in `t()` is a compile
 * error, and every other language must provide every key.
 */
const en = {
  ...brand,
  ...shell,
  ...card,
  ...color,
  ...notifications,
  ...account,
  ...admin,
  ...affiliate,
  ...alerts,
  ...analytics,
  ...auth,
  ...blog,
  ...cart,
  ...catalog,
  ...chat,
  ...checkout,
  ...collections,
  ...compare,
  ...consent,
  ...contact,
  ...giftcards,
  ...help,
  ...home,
  ...loyalty,
  ...newsletter,
  ...orders,
  ...payments,
  ...policies,
  ...product,
  ...qa,
  ...registry,
  ...returns,
  ...reviews,
  ...stores,
  ...wishlist,
};

export default en;
