import { useSignUp } from "@clerk/clerk-expo";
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
import { authStyles } from "../../assets/styles/auth.styles";
import { Image } from "expo-image";
import { COLORS } from "../../constants/colors"; // Kept for reference if needed, though theme is preferred
import { useTheme } from "../ThemeContext"; // Import Theme Context
import { useLanguage } from "../LanguageContext"; // Import Language Context
import SafeAreaWrapper from "../components/safeAreaWrapper"; // Import SafeAreaWrapper
import { showAlert } from "../../lib/platformAlert";

const VerifyEmail = ({ email, onBack }) => {
  const { isLoaded, signUp, setActive } = useSignUp();
  const { theme } = useTheme(); // Use Theme Hook
  const { t } = useLanguage();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  const handleVerification = async () => {
    if (!isLoaded) return;

    setLoading(true);
    try {
      const signUpAttempt = await signUp.attemptEmailAddressVerification({ code });

      if (signUpAttempt.status === "complete") {
        await setActive({ session: signUpAttempt.createdSessionId });
      } else {
        showAlert(t('common.error'), t('auth.verificationFailed'));
        console.error(JSON.stringify(signUpAttempt, null, 2));
      }
    } catch (err) {
      showAlert(t('common.error'), err.errors?.[0]?.message || t('auth.verificationFailed'));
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
          contentContainerStyle={authStyles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Image Container */}
          <View style={authStyles.imageContainer}>
            <Image
              source={require("../../assets/images/icon.png")}
              style={authStyles.image}
              contentFit="contain"
            />
          </View>

          {/* Title */}
          <Text style={[authStyles.title, { color: theme.text }]}>{t('auth.verifyEmailTitle')}</Text>
          <Text style={[authStyles.subtitle, { color: theme.textLight }]}>
            {t('auth.verifyEmailSubtitle', { email })}
          </Text>

          <View style={authStyles.formContainer}>
            {/* Verification Code Input */}
            <View style={authStyles.inputContainer}>
              <TextInput
                style={[
                  authStyles.textInput,
                  {
                    backgroundColor: theme.card,
                    color: theme.text,
                    borderColor: theme.border,
                  },
                ]}
                placeholder={t('auth.enterVerificationCode')}
                placeholderTextColor={theme.textLight}
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                autoCapitalize="none"
              />
            </View>

            {/* Verify Button */}
            <TouchableOpacity
              style={[
                authStyles.authButton,
                { backgroundColor: theme.primary },
                loading && authStyles.buttonDisabled,
              ]}
              onPress={handleVerification}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Text style={[authStyles.buttonText, { color: theme.white }]}>
                {loading ? t('auth.verifying') : t('auth.verifyEmailButton')}
              </Text>
            </TouchableOpacity>

            {/* Back to Sign Up */}
            <TouchableOpacity style={authStyles.linkContainer} onPress={onBack}>
              <Text style={[authStyles.linkText, { color: theme.text }]}>
                <Text style={[authStyles.link, { color: theme.primary }]}>{t('auth.backToSignUp')}</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaWrapper>
  );
};
export default VerifyEmail;