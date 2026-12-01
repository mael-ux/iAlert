import React, { useEffect } from "react";
import { ClerkProvider, SignedIn, SignedOut } from "@clerk/clerk-expo";
import { Slot, useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { ThemeProvider } from "./ThemeContext";
import { LanguageProvider } from "./LanguageContext";
import { useAlertPolling } from "./hooks/useAlertPolling";

const CLERK_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ||
  "pk_test_aW1tdW5lLWJvYmNhdC00My5jbGVyay5hY2NvdW50cy5kZXYk";

const tokenCache = {
  async getToken(key) {
    try {
      const item = await SecureStore.getItemAsync(key);
      return item;
    } catch (err) {
      return null;
    }
  },
  async saveToken(key, value) {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch (err) {
      return;
    }
  },
};

function InitialLayout() {
  const router = useRouter();
  
  // Real-time disaster alerts polling
  useAlertPolling();

  return <Slot />;
}

export default function RootLayout() {
  if (!CLERK_PUBLISHABLE_KEY) {
    throw new Error("Missing Clerk Publishable Key");
  }

  return (
    <ClerkProvider tokenCache={tokenCache} publishableKey={CLERK_PUBLISHABLE_KEY}>
      {/* ✅ CRITICAL FIX: ThemeProvider & LanguageProvider must wrap EVERYTHING including SignedIn/SignedOut */}
      <ThemeProvider>
        <LanguageProvider>
          <SignedIn>
            <InitialLayout />
          </SignedIn>
          <SignedOut>
            <Slot />
          </SignedOut>
        </LanguageProvider>
      </ThemeProvider>
    </ClerkProvider>
  );
}
