import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from './ThemeContext';
import { useLanguage } from './LanguageContext';

export default function AlertsScreen() {
  const { theme } = useTheme();
  const { t } = useLanguage();
  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={[styles.title, { color: theme.text }]}>{t('alerts.screenTitle')}</Text>
      <Text style={[styles.text, { color: theme.textLight }]}>{t('alerts.notificationsTitle')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    alignItems: 'center',
    paddingTop: 50,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 10,
  },
  text: {
    fontSize: 16,
  }
});