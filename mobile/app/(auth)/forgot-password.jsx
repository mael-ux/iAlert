import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useSignIn } from '@clerk/clerk-expo';
import { useRouter } from 'expo-router';
import { authStyles } from '../../assets/styles/auth.styles';
import { Image } from 'expo-image';
import { COLORS } from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../ThemeContext'; // Import Theme Context
import { useLanguage } from '../LanguageContext'; // Import Language Context
import SafeAreaWrapper from '../components/safeAreaWrapper'; // Import SafeAreaWrapper
import { showAlert } from '../../lib/platformAlert';

export default function ForgotPassword() {
  const { signIn, setActive, isLoaded } = useSignIn();
  const router = useRouter();
  const { theme } = useTheme(); // Use Theme Hook
  const { t } = useLanguage();
  
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState(1); // 1: email, 2: code + new password
  const [loading, setLoading] = useState(false);

  const handleSendCode = async () => {
    if (!email) {
      showAlert(t('common.error'), t('auth.enterEmailError'));
      return;
    }
    
    if (!isLoaded) return;
    
    setLoading(true);
    try {
      await signIn.create({
        strategy: 'reset_password_email_code',
        identifier: email,
      });
      setStep(2);
      showAlert(t('common.success'), t('auth.resetCodeSent'));
    } catch (err) {
      showAlert(t('common.error'), err.errors?.[0]?.message || t('auth.resetCodeFailed'));
      console.error(JSON.stringify(err, null, 2));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!code || !newPassword) {
      showAlert(t('common.error'), t('auth.fillAllFields'));
      return;
    }

    if (newPassword.length < 6) {
      showAlert(t('common.error'), t('auth.passwordMinLength'));
      return;
    }

    if (!isLoaded) return;

    setLoading(true);
    try {
      const result = await signIn.attemptFirstFactor({
        strategy: 'reset_password_email_code',
        code,
        password: newPassword,
      });

      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId });
        showAlert(t('common.success'), t('auth.passwordResetSuccess'));
        router.replace('/');
      }
    } catch (err) {
      showAlert(t('common.error'), err.errors?.[0]?.message || t('auth.passwordResetFailed'));
      console.error(JSON.stringify(err, null, 2));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaWrapper style={[authStyles.container, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={authStyles.keyboardView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
      >
        <ScrollView
          contentContainerStyle={authStyles.scrollContent}
          showsVerticalScrollIndicator={false}
          scrollEnabled={false}
        >
          {/* Image Container */}
          <View style={authStyles.imageContainer}>
            <Image
              source={require('../../assets/images/icon.png')}
              style={authStyles.image}
              contentFit="contain"
            />
          </View>

          <Text style={[authStyles.title, { color: theme.text }]}>
            {step === 1 ? t('auth.resetPasswordTitle') : t('auth.enterNewPasswordTitle')}
          </Text>
          
          {step === 1 ? (
            <>
              <Text style={[authStyles.subtitle, { color: theme.textLight }]}>
                {t('auth.resetPasswordSubtitle')}
              </Text>
              
              <View style={authStyles.formContainer}>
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

                <TouchableOpacity
                  style={[
                    authStyles.authButton, 
                    { backgroundColor: theme.primary },
                    loading && authStyles.buttonDisabled
                  ]}
                  onPress={handleSendCode}
                  disabled={loading}
                  activeOpacity={0.8}
                >
                  <Text style={[authStyles.buttonText, { color: theme.white }]}>
                    {loading ? t('auth.sending') : t('auth.sendResetCode')}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <Text style={[authStyles.subtitle, { color: theme.textLight }]}>
                {t('auth.enterCodeSentTo', { email })}
              </Text>
              
              <View style={authStyles.formContainer}>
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
                    placeholder={t('auth.verificationCodePlaceholder')}
                    placeholderTextColor={theme.textLight}
                    value={code}
                    onChangeText={setCode}
                    keyboardType="number-pad"
                  />
                </View>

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
                    placeholder={t('auth.newPasswordPlaceholder')}
                    placeholderTextColor={theme.textLight}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                  />
                  <TouchableOpacity
                    style={authStyles.eyeButton}
                    onPress={() => setShowPassword(!showPassword)}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                      size={20}
                      color={theme.textLight}
                    />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[
                    authStyles.authButton, 
                    { backgroundColor: theme.primary },
                    loading && authStyles.buttonDisabled
                  ]}
                  onPress={handleResetPassword}
                  disabled={loading}
                  activeOpacity={0.8}
                >
                  <Text style={[authStyles.buttonText, { color: theme.white }]}>
                    {loading ? t('auth.resetting') : t('auth.resetPasswordButton')}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
          
          <TouchableOpacity 
            style={authStyles.linkContainer} 
            onPress={() => router.back()}
          >
            <Text style={[authStyles.linkText, { color: theme.text }]}>
              <Text style={[authStyles.link, { color: theme.primary }]}>{t('auth.backToSignIn')}</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaWrapper>
  );
}