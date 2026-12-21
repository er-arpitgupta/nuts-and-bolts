/**
 * Translation bundles register the type of their English source dictionary here, so `MessageKey`
 * covers exactly the keys a program can use and a misspelled key in `t()` is a compile error.
 * Each package or app that ships strings adds one member (see its `locales/types.ts`):
 *
 *   declare module "@nb/platform/i18n/registry" {
 *     interface MessageRegistry { core: typeof en }
 *   }
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- filled by module augmentation
export interface MessageRegistry {}
