import { useSignIn, useOAuth } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  View,
  Text,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";

import { authStyles } from "../../assets/styles/auth.styles";
import { useTheme } from "../ThemeContext"; // Import Theme Context
import { useLanguage } from "../LanguageContext"; // Import Language Context
import SafeAreaWrapper from "../components/safeAreaWrapper"; // Import SafeAreaWrapper
import { showAlert } from "../../lib/platformAlert";

// This is required for Apple Sign In to work on iOS
WebBrowser.maybeCompleteAuthSession();

const SignInScreen = () => {
  const router = useRouter();
  const { theme } = useTheme(); // Use Theme Hook
  const { t } = useLanguage();

  const { signIn, setActive, isLoaded } = useSignIn();

  // --- OAuth Setup ---
  const { startOAuthFlow: startGoogleOAuth } = useOAuth({ strategy: "oauth_google" });
  const { startOAuthFlow: startAppleOAuth } = useOAuth({ strategy: "oauth_apple" });

  const onSocialSignIn = async (provider) => {
    if (!isLoaded) return;

    try {
      const startAuth = provider === 'google' ? startGoogleOAuth : startAppleOAuth;
      // Note: For sign-in, we just need the session.
      const { createdSessionId, setActive } = await startAuth();

      if (createdSessionId) {
        // If successful, sign the user in
        setActive({ session: createdSessionId });
        router.replace("/"); // Navigate to your main app (POTD screen)
      } else {
        // This can happen if the user needs to complete profile info
        console.log("OAuth flow started, but no session created.");
      }
    } catch (err) {
      console.error("OAuth error", JSON.stringify(err, null, 2));
      showAlert(t('common.error'), err.errors?.[0]?.message || t('auth.socialSignInFailed'));
    }
  };
  // --- End of OAuth Setup ---

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    if (!email || !password) {
      showAlert(t('common.error'), t('auth.fillAllFields'));
      return;
    }

    if (!isLoaded) return;

    setLoading(true);

    try {
      const signInAttempt = await signIn.create({
        identifier: email,
        password,
      });

      if (signInAttempt.status === "complete") {
        await setActive({ session: signInAttempt.createdSessionId });
        router.replace("/");
      } else {
        showAlert(t('common.error'), t('auth.signInFailed'));
        console.error(JSON.stringify(signInAttempt, null, 2));
      }
    } catch (err) {
      showAlert(t('common.error'), err.errors?.[0]?.message || t('auth.signInFailed'));
      console.error(JSON.stringify(err, null, 2));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaWrapper style={[authStyles.container, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={authStyles.keyboardView}
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
      >
        <ScrollView
          scrollEnabled={false}
          contentContainerStyle={authStyles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={authStyles.imageContainer}>
            <Image
              source={require("../../assets/images/icon.png")}
              style={authStyles.image}
              contentFit="contain"
            />
          </View>

          <Text style={[authStyles.title, { color: theme.text }]}>{t('auth.welcomeBack')}</Text>

          <View style={authStyles.formContainer}>
            {/* Email Input */}
            <View style={authStyles.inputContainer}>
              <TextInput
                style={[
                  authStyles.textInput, 
                  { 
                    backgroundColor: theme.card, 
                    color: theme.text, 
                    borderColor: theme.border 
                  }
                ]}
                placeholder={t('auth.emailPlaceholder')}
                placeholderTextColor={theme.textLight}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            {/* PASSWORD INPUT */}
            <View style={authStyles.inputContainer}>
              <TextInput
                style={[
                  authStyles.textInput, 
                  { 
                    backgroundColor: theme.card, 
                    color: theme.text, 
                    borderColor: theme.border 
                  }
                ]}
                placeholder={t('auth.passwordPlaceholder')}
                placeholderTextColor={theme.textLight}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={authStyles.eyeButton}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Ionicons
                  name={showPassword ? "eye-outline" : "eye-off-outline"}
                  size={20}
                  color={theme.textLight}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => router.push("/(auth)/forgot-password")}
              style={{ alignSelf: 'flex-end', marginBottom: 15 }}
            >
              <Text style={{ color: theme.primary, fontSize: 14 }}>
                {t('auth.forgotPassword')}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                authStyles.authButton, 
                { backgroundColor: theme.primary },
                loading && authStyles.buttonDisabled
              ]}
              onPress={handleSignIn}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Text style={[authStyles.buttonText, { color: theme.white }]}>
                {loading ? t('auth.signingIn') : t('auth.signInTitle')}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={authStyles.dividerContainer}>
            <View style={[authStyles.dividerLine, { backgroundColor: theme.border }]} />
            <Text style={[authStyles.dividerText, { color: theme.textLight }]}>{t('auth.orDivider')}</Text>
            <View style={[authStyles.dividerLine, { backgroundColor: theme.border }]} />
          </View>

          <View style={authStyles.socialContainer}>
            <TouchableOpacity
              style={[authStyles.socialButton, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }]}
              onPress={() => onSocialSignIn('google')}
            >
              <Image 
                source={require("../../assets/images/google.png")} 
                style={authStyles.socialIcon}
              />
              <Text style={[authStyles.socialButtonText, { color: theme.text }]}>
                {t('auth.continueWithGoogle')}
              </Text>
            </TouchableOpacity>
            
            {Platform.OS === 'ios' && (
              <TouchableOpacity
                style={[authStyles.socialButton, { backgroundColor: '#000' }]} 
                onPress={() => onSocialSignIn('apple')}
              >
                <Image
                  source={require("../../assets/images/Apple-Logo.png")} 
                  style={authStyles.socialIcon}
                  tintColor="#fff" 
                />
                <Text style={[authStyles.socialButtonText, { color: '#fff' }]}>
                  {t('auth.continueWithApple')}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={authStyles.linkContainer}
            onPress={() => router.push("/(auth)/sign-up")}
          >
            <Text style={[authStyles.linkText, { color: theme.text }]}>
              {t('auth.noAccountPrefix')} <Text style={[authStyles.link, { color: theme.primary }]}>{t('auth.signUpLink')}</Text>
            </Text>
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaWrapper>
  );
};

export default SignInScreen;