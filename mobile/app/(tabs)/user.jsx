import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, Modal, Pressable } from 'react-native';
import { useAuth, useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router'; 
import { useTheme } from '../ThemeContext';
import { useLanguage } from '../LanguageContext';
import { resolveEffectiveUser } from '../../lib/e2eAuth';
import { showAlert } from '../../lib/platformAlert';

export default function UserScreen() {
  const { signOut, isSignedIn } = useAuth();
  const { user: clerkUser } = useUser();
  const user = resolveEffectiveUser(clerkUser);
  const { theme } = useTheme();
  const { language, setLanguage, t, availableLanguages } = useLanguage();
  const router = useRouter(); 
  
  const [isLangModalVisible, setIsLangModalVisible] = useState(false);

  const currentLangObj = availableLanguages.find((l) => l.code === language) || availableLanguages[0];

  const handleSignOut = async () => {
    if (!isSignedIn) return;
    try {
      await signOut();
    } catch (err) {
      console.error('Error signing out:', err);
    }
  };

  const handleDeleteAccount = () => {
    showAlert(
      t('user.deleteAccount'),
      t('user.deleteWarning'),
      [
        { text: t('common.cancel'), style: "cancel" },
        {
          text: t('common.delete'),
          style: "destructive",
          onPress: async () => {
            try {
              if (typeof user?.delete !== "function") {
                showAlert(t('common.error'), t('common.error'));
                return;
              }
              await user.delete();
              router.replace("/sign-in");
            } catch (err) {
              console.error("Error deleting account:", err);
              showAlert(
                t('common.error'),
                t('common.error')
              );
            }
          },
        },
      ]
    );
  };

  // Helper component for settings buttons
  const SettingsButton = ({ href, title, icon }) => (
    <TouchableOpacity 
      style={[styles.button, { backgroundColor: theme.card, borderColor: theme.border }]}
      onPress={() => router.push(href)}
      activeOpacity={0.7}
    >
      <View style={styles.buttonContent}>
        <Ionicons name={icon} size={24} color={theme.primary} />
        <Text style={[styles.buttonText, { color: theme.text }]}>{title}</Text>
        <Ionicons name="chevron-forward-outline" size={20} color={theme.textLight || '#ccc'} />
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* 1. SECCIÓN DE USUARIO */}
        <View style={styles.headerSection}>
          <TouchableOpacity 
            style={[styles.profileCard, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => router.push('/editusuario')}
            activeOpacity={0.8}
          >
            <View style={styles.profileInfo}>
              {user?.imageUrl ? (
                <Image 
                  source={{ uri: user.imageUrl }} 
                  style={[styles.realProfileImage, { borderColor: theme.primary }]} 
                />
              ) : (
                <Ionicons name="person-circle-outline" size={60} color={theme.primary} />
              )}
              
              <View style={styles.profileDetails}>
                <Text style={[styles.profileName, { color: theme.text }]}>
                  {user?.firstName ? `${user.firstName} ${user.lastName || ''}` : t('common.user')}
                </Text>
                <Text style={[styles.profileEmail, { color: theme.textLight }]}>
                  {user?.primaryEmailAddress?.emailAddress || t('user.noEmail')}
                </Text>
                <Text style={[styles.editProfileText, { color: theme.primary }]}>
                  {t('user.editProfile')}
                </Text>
              </View>
              
              <Ionicons name="chevron-forward-outline" size={20} color={theme.textLight || '#ccc'} />
            </View>
          </TouchableOpacity>
        </View>

        {/* 2. App Settings Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textLight }]}>
            {t('user.appSettings')}
          </Text>
          
          <SettingsButton
            href="/zones"
            title={t('user.manageZones')}
            icon="map-outline"
          />
          
          <SettingsButton
            href="/alert-settings"
            title={t('user.alertSettings')}
            icon="notifications-outline"
          />
          
          {/* SELECTOR DE IDIOMA MULTILINGÜE */}
          <TouchableOpacity
            style={[styles.toggleRow, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => setIsLangModalVisible(true)}
            activeOpacity={0.7}
          >
            <View style={styles.buttonContent}>
              <Ionicons name="language-outline" size={24} color={theme.primary} />
              <Text style={[styles.buttonText, { color: theme.text }]}>
                {t('user.language')}: {currentLangObj.flag} {currentLangObj.label}
              </Text>
              <Ionicons name="chevron-forward-outline" size={20} color={theme.textLight || '#ccc'} />
            </View>
          </TouchableOpacity>
          
          <SettingsButton
            href="/personalizar"
            title={t('user.customizeApp')}
            icon="color-palette-outline"
          />
        </View>

        {/* 3. NASA & Support Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textLight }]}>
            {t('user.moreSection')}
          </Text>
          
          <SettingsButton
            href="/Nasa"
            title={t('user.nasaGallery')}
            icon="planet-outline"
          />
          
          <SettingsButton
            href="/dudas"
            title={t('user.faq')}
            icon="help-circle-outline"
          />
          
          <SettingsButton
            href="/soporte"
            title={t('user.support')}
            icon="mail-outline"
          />
        </View>

        {/* Sign Out Button */}
        <TouchableOpacity
          style={[styles.button, styles.signOutButton, { backgroundColor: theme.card, borderColor: theme.primary }]}
          onPress={handleSignOut}
        >
          <View style={[styles.buttonContent, { justifyContent: 'center' }]}>
            <Ionicons name="log-out-outline" size={24} color={theme.primary} />
            <Text style={[styles.buttonText, styles.signOutText, { color: theme.primary, flex: 0, marginLeft: 8 }]}>
              {t('user.signOut')}
            </Text>
          </View>
        </TouchableOpacity>
        
        {/* Eliminar Cuenta */}
        <TouchableOpacity
          style={[styles.button, styles.signOutButton, { backgroundColor: theme.card, borderColor: "#dc3545", marginTop: 10 }]}
          onPress={handleDeleteAccount}
        >
          <View style={[styles.buttonContent, { justifyContent: 'center' }]}>
            <Ionicons name="trash-outline" size={24} color="#dc3545" />
            <Text style={[styles.buttonText, { color: "#dc3545", flex: 0, marginLeft: 8 }]}>
              {t('user.deleteAccount')}
            </Text>
          </View>
        </TouchableOpacity>
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modal de Selección de Idioma */}
      <Modal
        visible={isLangModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsLangModalVisible(false)}
      >
        <Pressable 
          style={styles.modalOverlay}
          onPress={() => setIsLangModalVisible(false)}
        >
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              {t('user.selectLanguage')}
            </Text>
            
            <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false}>
              {availableLanguages.map((item) => {
                const isSelected = item.code === language;
                return (
                  <TouchableOpacity
                    key={item.code}
                    style={[
                      styles.langOption,
                      { borderColor: isSelected ? theme.primary : theme.border },
                      isSelected && { backgroundColor: theme.primary + '15' }
                    ]}
                    onPress={() => {
                      setLanguage(item.code);
                      setIsLangModalVisible(false);
                    }}
                  >
                    <Text style={styles.langFlag}>{item.flag}</Text>
                    <Text style={[styles.langText, { color: theme.text, fontWeight: isSelected ? '700' : '400' }]}>
                      {item.label}
                    </Text>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={22} color={theme.primary} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity
              style={[styles.modalCloseBtn, { backgroundColor: theme.primary }]}
              onPress={() => setIsLangModalVisible(false)}
            >
              <Text style={{ color: '#fff', fontWeight: 'bold' }}>{t('common.close')}</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 60,
    paddingHorizontal: 16,
  },
  section: {
    marginBottom: 24,
  },
  headerSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 10,
    marginLeft: 4,
    letterSpacing: 1,
  },
  // Button container style
  button: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    width: '100%',
  },
  // Inner content to enforce row layout
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1, // Allows space for sibling elements (like Switch)
  },
  toggleRow: {
    padding: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    width: '100%',
  },
  buttonText: {
    fontSize: 16,
    marginLeft: 16,
    fontWeight: '500',
    flex: 1, // Pushes the arrow/content to the far right
  },
  signOutButton: {
    marginTop: 10,
  },
  signOutText: {
    fontWeight: '700',
    textAlign: 'center',
  },
  profileCard: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 4,
  },
  profileInfo: {
    flexDirection: 'row', // Ensures horizontal layout for profile
    alignItems: 'center',
  },
  realProfileImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
  },
  profileDetails: {
    marginLeft: 16,
    flex: 1,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 2,
  },
  profileEmail: {
    fontSize: 14,
    marginBottom: 4,
  },
  editProfileText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
    textAlign: 'center',
  },
  langOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    marginBottom: 10,
  },
  langFlag: {
    fontSize: 24,
    marginRight: 12,
  },
  langText: {
    fontSize: 16,
    flex: 1,
  },
  modalCloseBtn: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
});