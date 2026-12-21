import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import type { TokenStorage } from "@convex-dev/auth/react";

/**
 * SecureStore has no web implementation. `undefined` there lets Convex Auth
 * fall back to localStorage.
 */
export const secureStorage: TokenStorage | undefined =
  Platform.OS === "web"
    ? undefined
    : {
        getItem: SecureStore.getItemAsync,
        setItem: SecureStore.setItemAsync,
        removeItem: SecureStore.deleteItemAsync,
      };
