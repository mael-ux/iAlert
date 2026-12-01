import { Alert, Platform } from 'react-native';

/**
 * Cross-platform alert helper.
 * On native iOS/Android, forwards directly to React Native Alert.alert.
 * On Expo Web, maps 0-1 button alerts to window.alert and 2+ button prompts
 * to window.confirm so callbacks execute instead of failing silently.
 */
export function showAlert(title, message, buttons, options) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons, options);
    return;
  }

  const text = [title, message].filter(Boolean).join('\n\n');
  const buttonList = Array.isArray(buttons) ? buttons : [];

  if (buttonList.length <= 1) {
    if (typeof window !== 'undefined' && typeof window.alert === 'function') {
      window.alert(text);
    }
    buttonList[0]?.onPress?.();
    return;
  }

  if (typeof window === 'undefined' || typeof window.confirm !== 'function') {
    return;
  }

  const confirmed = window.confirm(text);
  if (confirmed) {
    const nonCancelButtons = buttonList.filter((btn) => btn && btn.style !== 'cancel');
    const primaryButton =
      nonCancelButtons.length > 0
        ? nonCancelButtons[nonCancelButtons.length - 1]
        : buttonList[buttonList.length - 1];
    primaryButton?.onPress?.();
  } else {
    const cancelButton = buttonList.find((btn) => btn && btn.style === 'cancel');
    cancelButton?.onPress?.();
  }
}
