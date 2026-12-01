import { Platform } from 'react-native';

export const E2E_MOCK_USER = {
  id: 'e2e-test-user',
  firstName: 'Test',
  lastName: 'User',
  username: 'test_user',
  fullName: 'Test User',
  primaryEmailAddress: { emailAddress: 'test@ialert.app' },
  emailAddresses: [{ emailAddress: 'test@ialert.app' }],
  imageUrl: '',
  update: async () => {},
  delete: async () => {},
  setProfileImage: async () => {},
};

export function isE2EBypassActive() {
  return (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    Boolean(window.__E2E_BYPASS_AUTH__)
  );
}

export function resolveEffectiveUser(clerkUser) {
  return clerkUser || (isE2EBypassActive() ? E2E_MOCK_USER : null);
}
