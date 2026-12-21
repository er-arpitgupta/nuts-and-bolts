import { loadTestMessages } from "@nb/test-utils/setup";
import core from "@nb/ui/locales/en";
import commerce from "@nb/commerce/locales/en";
import shop from "@/locales/en";
import { configureShopCommerce } from "@/app/commerce";

loadTestMessages(core, commerce, shop);
configureShopCommerce();
