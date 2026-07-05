import type { ConnectionDefaults, RegisterArgs, ResolvedCreds } from "../types";

/**
 * Merge provider-level connection defaults with per-extension register args
 * into a fully-resolved credential set. Register args win over defaults.
 */
export function resolveCreds(
  defaults: ConnectionDefaults,
  args: RegisterArgs,
): ResolvedCreds {
  const wssUrl = args.wssUrl ?? defaults.wssUrl;
  const sipHost = args.sipHost ?? defaults.sipHost;

  if (!wssUrl) {
    throw new Error(
      "[softphone] wssUrl is required — set it on <SoftphoneProvider> or pass it to register().",
    );
  }

  const sipUri = args.sipUri ?? buildUri(args.name, sipHost);
  if (!sipUri) {
    throw new Error(
      "[softphone] register() needs a `sipUri`, or a `name` plus a `sipHost` default on the provider.",
    );
  }

  return {
    wssUrl,
    sipUri,
    password: args.password,
    displayName: args.displayName ?? args.name ?? userPart(sipUri),
    iceServers: args.iceServers ?? defaults.iceServers ?? [],
    userAgent: args.userAgent ?? defaults.userAgent ?? "innocalls-softphone",
    callerIds: args.callerIds ?? defaults.callerIds ?? [],
  };
}

function buildUri(name: string | undefined, host: string | undefined): string | null {
  if (!name || !host) return null;
  return name.startsWith("sip:") ? name : `sip:${name}@${host}`;
}

function userPart(uri: string): string {
  const m = uri.match(/^sips?:([^@]+)@/i);
  return m ? m[1] : uri;
}
