// @innocalls-com/innortc — headless React WebRTC softphone (jsSIP).

// Provider + hooks
export {
  SoftphoneProvider,
  type SoftphoneProviderProps,
} from "./engine/provider";
export { useSoftphone, type SoftphoneApi } from "./engine/use-softphone";
export { useDialer, type DialerApi } from "./dialer/use-dialer";
export {
  useCountryPicker,
  type UseCountryPickerParams,
  type CountryPickerApi,
} from "./dialer/use-country-picker";
export { useRouter, type RouterApi } from "./router/use-router";

// Composable primitives
export * from "./primitives";

// Helpers
export {
  flagEmoji,
  countryKey,
  detectCountry,
  replaceDialCode,
} from "./countries";

// Types
export type {
  CallDirection,
  CallEndReason,
  CallInfo,
  CallPhase,
  CallerId,
  ConnectionDefaults,
  Country,
  IceServer,
  OnCallEnd,
  RegisterArgs,
  RegistrationStatus,
  ResolvedCreds,
  ScreenId,
  SoundOverrides,
} from "./types";
