export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

export const infoLinkClass = "font-medium break-all text-primary hover:underline";
