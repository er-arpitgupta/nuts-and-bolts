import { loadTestMessages } from "@nb/test-utils/setup";
import core from "@nb/ui/locales/en";
import commerce from "@nb/commerce/locales/en";
import trade from "@/locales/en";
import { configureTradeCommerce } from "@/app/commerce";

loadTestMessages(core, commerce, trade);
configureTradeCommerce();
