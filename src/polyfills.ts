import { getRandomValues } from "expo-crypto";

// uuid and Convex call the Web Crypto API. Expo Go does not provide it
// until this runs, and it must run before those packages are imported.
const current = globalThis.crypto;

if (typeof current?.getRandomValues !== "function") {
  const crypto = current ?? ({} as Crypto);
  crypto.getRandomValues = getRandomValues as Crypto["getRandomValues"];
  Object.defineProperty(globalThis, "crypto", {
    value: crypto,
    configurable: true,
    writable: true,
  });
}
