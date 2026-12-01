// mobile/app/alert-settings.jsx
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Vibration,
  Platform,
  Linking
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import SafeAreaWrapper from './components/safeAreaWrapper';
import CustomHeader from './components/customHeader';
import { useTheme } from './ThemeContext';
import { useLanguage } from './LanguageContext';
import { API_URL } from '../constants/api';
import { translateDisasterCategory } from '../lib/disasterTaxonomy';
import { translateSeverity } from '../lib/incidentMeta';
import { resolveEffectiveUser } from '../lib/e2eAuth';
import { showAlert } from '../lib/platformAlert';
import * as Notifications from 'expo-notifications';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Location from 'expo-location';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const DISASTER_CATEGORIES = {
  wildfires: {
    name: 'Incendios Forestales',
    icon: 'flame',
    severity: 'high'
  },
  volcanoes: {
    name: 'Volcanes',
    icon: 'warning',
    severity: 'high'
  },
  severeStorms: {
    name: 'Tormentas Severas',
    icon: 'thunderstorm',
    severity: 'medium'
  },
  floods: {
    name: 'Inundaciones',
    icon: 'water',
    severity: 'medium'
  },
  drought: {
    name: 'Sequías',
    icon: 'sunny',
    severity: 'low'
  },
  earthquakes: {
    name: 'Terremotos',
    icon: 'pulse',
    severity: 'high'
  },
  landslides: {
    name: 'Deslizamientos',
    icon: 'triangle',
    severity: 'medium'
  },
};
const ALERT_SOUNDS = {
  earthquakes: require('../assets/sounds/AlertaSismica.mp3'),
  wildfires: require('../assets/sounds/alarmaincendios.mp3'),
  volcanoes: require('../assets/sounds/sirenaVolcan.mp3'),
  severeStorms: require('../assets/sounds/TormentasDeslizamientos.mp3'),
  landslides: require('../assets/sounds/TormentasDeslizamientos.mp3'),
  drought: require('../assets/sounds/SequiasInundacion.mp3'),
  floods: require('../assets/sounds/SequiasInundacion.mp3'),
};
export default function AlertSettingsScreen() {
  const { user: clerkUser } = useUser();
  const user = resolveEffectiveUser(clerkUser);
  const router = useRouter();
  const { theme } = useTheme();
  const { t, language } = useLanguage();

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isAlarmPlaying, setIsAlarmPlaying] = useState(false);
  const [flashEnabled, setFlashEnabled] = useState(false);

  const [sound, setSound] = useState(null);
  const soundRef = useRef(null);

  const [permission, requestPermission] = useCameraPermissions();

  const [config, setConfig] = useState({
    selectedTypes: [],
    vibrateEnabled: true,
    soundEnabled: true,
    flashEnabled: false,
    soundLevel: 80,
    alarmMode: true,
    notifyCurrentLocation: true,
    notifyOnlySelectedZones: false
  });

  useEffect(() => {
    if (user) {
      loadConfig();
    }

    return () => {
      if (soundRef.current) {
        soundRef.current.remove();
        soundRef.current = null;
      }
    };
  }, [user]);

  const loadConfig = async () => {
    try {
      const userId = user?.id || 'default-user';

      const response = await fetch(
        `${API_URL}/alerts/config/${userId}`
      );

      if (response.ok) {
        const data = await response.json();
        setConfig(data);
      }
    } catch (error) {
      console.error('Error loading config:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveConfig = async () => {
    setIsSaving(true);

    try {
      const userId = user?.id || 'default-user';

      const response = await fetch(
        `${API_URL}/alerts/config/${userId}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(config)
        }
      );

      if (response.ok) {
        showAlert(
          t('common.success'),
          t('alerts.savedSuccess')
        );
      }
    } catch (error) {
      console.error('Error saving config:', error);

      showAlert(
        t('common.error'),
        t('alerts.saveError')
      );
    } finally {
      setIsSaving(false);
    }
  };

  const toggleDisasterType = (type) => {
    setConfig(prev => ({
      ...prev,
      selectedTypes: prev.selectedTypes.includes(type)
        ? prev.selectedTypes.filter(t => t !== type)
        : [...prev.selectedTypes, type]
    }));
  };

  const stopAlarm = async () => {
    try {
      if (soundRef.current) {
        soundRef.current.pause();
        soundRef.current.remove();
        soundRef.current = null;
      }

      setSound(null);
    } catch (err) {
      console.log('Error stopping sound:', err);
    }

    Vibration.cancel();
    setFlashEnabled(false);
    setIsAlarmPlaying(false);

    console.log('🛑 Alarm stopped');
  };

 const playAlarmSound = async (disasterType) => {
  try {
    if (soundRef.current) {
      soundRef.current.pause();
      soundRef.current.remove();
      soundRef.current = null;
    }

    const soundFile = ALERT_SOUNDS[disasterType];

    if (!soundFile) {
      throw new Error(t('alerts.noSoundConfigured', { type: disasterType }));
    }

    // Permitir reproducción incluso con el iPhone en modo silencio
    await setAudioModeAsync({
      playsInSilentMode: true,
    });

    const alarmSound = createAudioPlayer(soundFile);

    alarmSound.loop = true;
    alarmSound.volume = config.soundLevel / 100;

    alarmSound.play();

    setSound(alarmSound);
    soundRef.current = alarmSound;
    setIsAlarmPlaying(true);

    console.log(`🔊 Reproduciendo alarma: ${disasterType}`);

    setTimeout(() => {
      if (soundRef.current === alarmSound) {
        stopAlarm();
        console.log('🔕 Alarma detenida automáticamente después de 30 segundos');
      }
    }, 30000);

  } catch (error) {
    console.error('Error reproduciendo alarma:', error);

    if (config.vibrateEnabled) {
      Vibration.vibrate([0, 500, 200, 500], true);
      setIsAlarmPlaying(true);
    }

    showAlert(
      t('alerts.soundErrorTitle'),
      t('alerts.soundErrorMsg', { error: error.message })
    );
  }
};



  const testAlert = async () => {
    try {
      console.log('🧪 Testing alert...');

      console.log('Config:', {
        flash: config.flashEnabled,
        sound: config.soundEnabled,
        vibrate: config.vibrateEnabled,
        alarmMode: config.alarmMode
      });

      // 1. Handle flash if enabled
      if (
        config.flashEnabled &&
        Platform.OS !== 'web'
      ) {
        console.log('📸 Flash is enabled in config');
        console.log('Permission status:', permission);

        if (!permission?.granted) {
          console.log(
            '❌ Permission not granted, requesting...'
          );

          const result = await requestPermission();

          console.log(
            'Permission result:',
            result
          );

          if (!result?.granted) {
            showAlert(
              t('alerts.permissionNeededTitle'),
              t('alerts.cameraFlashPermissionMsg'),
              [
                {
                  text: t('common.cancel'),
                  style: 'cancel'
                },
                {
                  text: t('alerts.openSettings'),
                  onPress: () => {
                    if (Platform.OS === 'ios') {
                      Linking.openURL('app-settings:');
                    } else {
                      Linking.openSettings();
                    }
                  }
                }
              ]
            );

            return;
          }
        }

        console.log(
          '✅ Permission granted, enabling flash...'
        );

        setFlashEnabled(true);

        console.log(
          '🔦 Flash state set to true'
        );
      } else {
        console.log(
          'Flash not enabled or platform is web'
        );
      }

      // 2. Get location
      let locationText = t('alerts.yourLocation');

      try {
        const { status } =
          await Location.requestForegroundPermissionsAsync();

        if (status === 'granted') {
          const location =
            await Location.getCurrentPositionAsync({});

          try {
            const address =
              await Location.reverseGeocodeAsync({
                latitude: location.coords.latitude,
                longitude: location.coords.longitude
              });

            locationText =
              address[0]?.city ||
              address[0]?.region ||
              t('alerts.yourArea');
          } catch (geoErr) {
            console.log('Reverse geocode error:', geoErr);
          }
        }
      } catch (e) {
        console.log('Location error:', e);
      }

      // 3. Get selected disaster for the test notification
      const disasterType = config.selectedTypes[0];

      if (!disasterType) {
        showAlert(
          t('alerts.selectDisasterTitle'),
          t('alerts.selectDisasterMsg')
        );
        return;
      }

      const disasterName = translateDisasterCategory(disasterType, language);

      // 4. Alarm Mode vs Single Notification
      if (config.alarmMode) {
        if (config.vibrateEnabled) {
          Vibration.vibrate(
            [0, 500, 200, 500, 200, 500],
            true
          );
        }

        if (config.soundEnabled) {
          const disasterType = config.selectedTypes[0];

          if (!disasterType) {
            showAlert(
              t('alerts.selectDisasterTitle'),
              t('alerts.selectDisasterSoundMsg')
            );
            return;
          }

          await playAlarmSound(disasterType);
        }

        await Notifications.scheduleNotificationAsync({
          content: {
            title: t('alerts.alarmNotifTitle', { disaster: disasterName.toUpperCase() }),
            body: t('alerts.alarmNotifBody', { disaster: disasterName, location: locationText }),
            sound: config.soundEnabled,
            priority:
              Notifications.AndroidNotificationPriority.MAX,
            color: '#FF0000',
          },
          trigger: null,
        });

        showAlert(
          t('alerts.alarmActiveTitle'),
          t('alerts.alarmActiveBody', {
            vibrate: config.vibrateEnabled ? t('common.yes') : t('common.no'),
            sound: config.soundEnabled ? t('common.yes') : t('common.no'),
            level: config.soundLevel,
            flash: flashEnabled
              ? t('alerts.flashYes')
              : config.flashEnabled
                ? t('alerts.flashActivating')
                : t('common.no'),
          }),
          [
            {
              text: t('alerts.stopAlarm'),
              onPress: stopAlarm,
              style: 'destructive'
            }
          ],
          {
            cancelable: false
          }
        );

      } else {
        if (config.vibrateEnabled) {
          Vibration.vibrate(
            [0, 500, 200, 500]
          );
        }

        await Notifications.scheduleNotificationAsync({
          content: {
            title: t('alerts.singleNotifTitle', { disaster: disasterName }),
            body: t('alerts.singleNotifBody', { disaster: disasterName.toLowerCase(), location: locationText }),
            sound: config.soundEnabled,
            priority:
              Notifications.AndroidNotificationPriority.HIGH,
          },
          trigger: null,
        });

        showAlert(
          t('alerts.testSentTitle'),
          t('alerts.testSentBody')
        );

        if (flashEnabled) {
          setTimeout(() => {
            setFlashEnabled(false);

            console.log(
              '🔦 Flash disabled (single mode)'
            );
          }, 5000);
        }
      }

    } catch (error) {
      console.error(
        'Error testing alert:',
        error
      );

      showAlert(
        t('common.error'),
        t('alerts.testErrorMsg', { error: error.message })
      );
    }
  };

  if (isLoading) {
    return (
      <SafeAreaWrapper
        style={[
          styles.container,
          {
            backgroundColor: theme.background
          }
        ]}
      >
        <Stack.Screen
          options={{
            headerShown: false
          }}
        />

        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="large"
            color={theme.primary}
          />
        </View>
      </SafeAreaWrapper>
    );
  }

  return (
    <SafeAreaWrapper
      style={[
        styles.container,
        {
          backgroundColor: theme.background
        }
      ]}
    >
      <Stack.Screen
        options={{
          headerShown: false
        }}
      />

      <CustomHeader
        title={t('alerts.screenTitle')}
        backTo="/(tabs)/user"
      />

      <ScrollView style={styles.scrollView}>

        {/* Disaster Types */}
        <View style={styles.section}>
          <Text
            style={[
              styles.sectionTitle,
              { color: theme.text }
            ]}
          >
            {t('alerts.disasterTypesTitle')}
          </Text>

          {Object.entries(
            DISASTER_CATEGORIES
          ).map(([id, info]) => (
            <TouchableOpacity
              key={id}
              style={[
                styles.disasterCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border
                },
                config.selectedTypes.includes(id) && {
                  backgroundColor: theme.primary,
                  borderColor: theme.primary
                }
              ]}
              onPress={() =>
                toggleDisasterType(id)
              }
            >
              <Ionicons
                name={info.icon}
                size={24}
                color={
                  config.selectedTypes.includes(id)
                    ? theme.white
                    : theme.primary
                }
              />

              <Text
                style={[
                  styles.disasterName,
                  {
                    color: theme.text
                  },
                  config.selectedTypes.includes(id) && {
                    color: theme.white
                  }
                ]}
              >
                {translateDisasterCategory(id, language)}
              </Text>

              <View
                style={[
                  styles.severityBadge,
                  {
                    backgroundColor:
                      info.severity === 'high'
                        ? '#ff4444'
                        : info.severity === 'medium'
                          ? '#ffaa00'
                          : '#44ff44'
                  }
                ]}
              >
                <Text
                  style={styles.severityText}
                >
                  {translateSeverity(info.severity, t)}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Notifications */}
        <View style={styles.section}>
          <Text
            style={[
              styles.sectionTitle,
              { color: theme.text }
            ]}
          >
            {t('alerts.notificationsSection')}
          </Text>

          {/* Alarm Mode */}
          <View
            style={[
              styles.settingRow,
              {
                backgroundColor: theme.card
              }
            ]}
          >
            <View style={styles.settingLeft}>
              <Ionicons
                name="alarm"
                size={20}
                color={theme.primary}
              />

              <View
                style={{
                  marginLeft: 12,
                  flex: 1
                }}
              >
                <Text
                  style={[
                    styles.settingLabel,
                    { color: theme.text }
                  ]}
                >
                  {t('alerts.alarmModeLabel')}
                </Text>

                <Text
                  style={[
                    styles.settingHint,
                    { color: theme.textLight }
                  ]}
                >
                  {t('alerts.alarmModeHint')}
                </Text>
              </View>
            </View>

            <Switch
              value={config.alarmMode}
              onValueChange={(value) =>
                setConfig({
                  ...config,
                  alarmMode: value
                })
              }
              trackColor={{
                false: theme.border,
                true: theme.primary
              }}
            />
          </View>

          {/* Vibration */}
          <View
            style={[
              styles.settingRow,
              {
                backgroundColor: theme.card
              }
            ]}
          >
            <View style={styles.settingLeft}>
              <Ionicons
                name="phone-portrait"
                size={20}
                color={theme.primary}
              />

              <Text
                style={[
                  styles.settingLabel,
                  { color: theme.text }
                ]}
              >
                {t('alerts.vibrationLabel')}
              </Text>
            </View>

            <Switch
              value={config.vibrateEnabled}
              onValueChange={(value) =>
                setConfig({
                  ...config,
                  vibrateEnabled: value
                })
              }
              trackColor={{
                false: theme.border,
                true: theme.primary
              }}
            />
          </View>

          {/* Sound */}
          <View
            style={[
              styles.settingRow,
              {
                backgroundColor: theme.card
              }
            ]}
          >
            <View style={styles.settingLeft}>
              <Ionicons
                name="volume-high"
                size={20}
                color={theme.primary}
              />

              <Text
                style={[
                  styles.settingLabel,
                  { color: theme.text }
                ]}
              >
                {t('alerts.soundLabel')}
              </Text>
            </View>

            <Switch
              value={config.soundEnabled}
              onValueChange={(value) =>
                setConfig({
                  ...config,
                  soundEnabled: value
                })
              }
              trackColor={{
                false: theme.border,
                true: theme.primary
              }}
            />
          </View>

          {/* Volume */}
          {config.soundEnabled && (
            <View
              style={[
                styles.sliderContainer,
                {
                  backgroundColor: theme.card
                }
              ]}
            >
              <Text
                style={[
                  styles.sliderLabel,
                  { color: theme.text }
                ]}
              >
                {t('alerts.volumeLabel', { level: config.soundLevel })}
              </Text>

              <Slider
                style={styles.slider}
                minimumValue={0}
                maximumValue={100}
                step={10}
                value={config.soundLevel}
                onValueChange={(value) =>
                  setConfig({
                    ...config,
                    soundLevel: value
                  })
                }
                minimumTrackTintColor={
                  theme.primary
                }
                maximumTrackTintColor={
                  theme.border
                }
              />
            </View>
          )}

          {/* Flash */}
          <View
            style={[
              styles.settingRow,
              {
                backgroundColor: theme.card
              }
            ]}
          >
            <View style={styles.settingLeft}>
              <Ionicons
                name="flashlight"
                size={20}
                color={theme.primary}
              />

              <View
                style={{
                  marginLeft: 12,
                  flex: 1
                }}
              >
                <Text
                  style={[
                    styles.settingLabel,
                    { color: theme.text }
                  ]}
                >
                  {t('alerts.flashLabel')}
                </Text>

                <Text
                  style={[
                    styles.settingHint,
                    { color: theme.textLight }
                  ]}
                >
                  {flashEnabled
                    ? t('alerts.flashActive')
                    : t('alerts.flashRequiresCamera')}
                </Text>
              </View>
            </View>

            <Switch
              value={config.flashEnabled}
              onValueChange={(value) =>
                setConfig({
                  ...config,
                  flashEnabled: value
                })
              }
              trackColor={{
                false: theme.border,
                true: theme.primary
              }}
            />
          </View>
        </View>

        {/* Locations */}
        <View style={styles.section}>
          <Text
            style={[
              styles.sectionTitle,
              { color: theme.text }
            ]}
          >
            {t('alerts.locationsSection')}
          </Text>

          {/* Current Location */}
          <View
            style={[
              styles.settingRow,
              {
                backgroundColor: theme.card
              }
            ]}
          >
            <View style={styles.settingLeft}>
              <Ionicons
                name="location"
                size={20}
                color={theme.primary}
              />

              <Text
                style={[
                  styles.settingLabel,
                  { color: theme.text }
                ]}
              >
                {t('alerts.currentLocationLabel')}
              </Text>
            </View>

            <Switch
              value={
                config.notifyCurrentLocation
              }
              onValueChange={(value) =>
                setConfig({
                  ...config,
                  notifyCurrentLocation: value
                })
              }
              trackColor={{
                false: theme.border,
                true: theme.primary
              }}
            />
          </View>

          {/* Saved Zones */}
          <View
            style={[
              styles.settingRow,
              {
                backgroundColor: theme.card
              }
            ]}
          >
            <View style={styles.settingLeft}>
              <Ionicons
                name="map"
                size={20}
                color={theme.primary}
              />

              <Text
                style={[
                  styles.settingLabel,
                  { color: theme.text }
                ]}
              >
                {t('alerts.onlySavedZonesLabel')}
              </Text>
            </View>

            <Switch
              value={
                config.notifyOnlySelectedZones
              }
              onValueChange={(value) =>
                setConfig({
                  ...config,
                  notifyOnlySelectedZones: value
                })
              }
              trackColor={{
                false: theme.border,
                true: theme.primary
              }}
            />
          </View>
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={[
            styles.saveButton,
            {
              backgroundColor: theme.primary
            },
            isSaving &&
              styles.saveButtonDisabled
          ]}
          onPress={saveConfig}
          disabled={isSaving}
        >
          <Text
            style={[
              styles.saveButtonText,
              {
                color: theme.white
              }
            ]}
          >
            {isSaving
              ? t('alerts.saving')
              : t('alerts.saveChanges')}
          </Text>
        </TouchableOpacity>

        {/* Test Button */}
        <TouchableOpacity
          style={[
            styles.testButton,
            {
              backgroundColor: theme.card,
              borderColor: theme.primary
            }
          ]}
          onPress={testAlert}
          disabled={isAlarmPlaying}
        >
          <Ionicons
            name="notifications"
            size={24}
            color={theme.primary}
          />

          <Text
            style={[
              styles.testButtonText,
              {
                color: theme.primary
              }
            ]}
          >
            {isAlarmPlaying
              ? t('alerts.alarmPlaying')
              : t('alerts.testAlert')}
          </Text>
        </TouchableOpacity>

        {/* Stop Alarm */}
        {isAlarmPlaying && (
          <TouchableOpacity
            style={[
              styles.stopButton,
              {
                backgroundColor: '#ff4444'
              }
            ]}
            onPress={stopAlarm}
          >
            <Ionicons
              name="stop-circle"
              size={24}
              color="#ffffff"
            />

            <Text
              style={[
                styles.stopButtonText,
                {
                  color: '#ffffff'
                }
              ]}
            >
              {t('alerts.stopAlarm')}
            </Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Flash Camera - Positioned off-screen */}
      {flashEnabled &&
        permission?.granted && (
          <View style={styles.flashCamera}>
            <CameraView
              style={styles.flashCameraView}
              torch="on"
              facing="back"
            />
          </View>
        )}
    </SafeAreaWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },

  scrollView: {
    flex: 1
  },

  section: {
    padding: 16
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12
  },

  disasterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1
  },

  disasterName: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16
  },

  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8
  },

  severityText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600'
  },

  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8
  },

  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },

  settingLabel: {
    marginLeft: 12,
    fontSize: 16
  },

  settingHint: {
    marginLeft: 12,
    fontSize: 12,
    marginTop: 2
  },

  sliderContainer: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 8
  },

  sliderLabel: {
    fontSize: 14,
    marginBottom: 8
  },

  slider: {
    width: '100%',
    height: 40
  },

  saveButton: {
    padding: 16,
    borderRadius: 12,
    margin: 16,
    alignItems: 'center'
  },

  saveButtonDisabled: {
    opacity: 0.6
  },

  saveButtonText: {
    fontSize: 16,
    fontWeight: '600'
  },

  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    margin: 16,
    marginTop: 8,
    borderWidth: 2,
    gap: 12
  },

  testButtonText: {
    fontSize: 16,
    fontWeight: '600'
  },

  stopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    margin: 16,
    marginTop: 0,
    gap: 12
  },

  stopButtonText: {
    fontSize: 16,
    fontWeight: '700'
  },

  flashCamera: {
    position: 'absolute',
    top: -1000,
    left: -1000,
    width: 200,
    height: 200
  },

  flashCameraView: {
    width: 200,
    height: 200
  }
});