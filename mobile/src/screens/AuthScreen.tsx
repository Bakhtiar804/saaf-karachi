import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ServerSettingsModal } from '../components/ServerSettingsModal';
import { loginWithEmail, signupWithEmail, socialAuth } from '../services/api';
import { SK_COLORS, SK_RADII, SK_SHADOWS, SK_SPACING } from '../theme/tokens';
import {
  AuthResponse,
  KARACHI_DISTRICTS,
  UserRole,
} from '../types/saaf';

interface Props {
  onAuthenticated: (res: AuthResponse) => void;
}

export function AuthScreen({ onAuthenticated }: Props) {
  const [mode, setMode] = useState<'SIGNUP' | 'LOGIN'>('SIGNUP');
  const [role, setRole] = useState<UserRole>('CITIZEN');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [district, setDistrict] = useState<string>('Karachi South');
  const [truckId, setTruckId] = useState('KHI-TRK-04');
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Social modal state (collects Gmail/Facebook email when OAuth client IDs are not yet bound)
  const [socialModal, setSocialModal] = useState<'GOOGLE' | 'FACEBOOK' | null>(null);
  const [socialEmail, setSocialEmail] = useState('');
  const [socialName, setSocialName] = useState('');

  const handleEmailAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Required', 'Please enter your email and password.');
      return;
    }
    if (mode === 'SIGNUP' && !name.trim()) {
      Alert.alert('Required', 'Please enter your full name.');
      return;
    }

    setLoading(true);
    try {
      const res =
        mode === 'SIGNUP'
          ? await signupWithEmail({
              name: name.trim(),
              email: email.trim(),
              password,
              role,
              district,
              truckId: role === 'DRIVER' ? truckId.trim() || 'KHI-TRK-04' : undefined,
            })
          : await loginWithEmail({
              email: email.trim(),
              password,
            });
      onAuthenticated(res);
    } catch (e: unknown) {
      Alert.alert(
        mode === 'SIGNUP' ? 'Sign Up Failed' : 'Sign In Failed',
        e instanceof Error ? e.message : 'Unable to reach backend server.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSocialSubmit = async () => {
    if (!socialModal) return;
    if (!socialEmail.trim() || !socialEmail.includes('@')) {
      Alert.alert('Valid Email Required', 'Please enter your Gmail / email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await socialAuth({
        provider: socialModal,
        email: socialEmail.trim(),
        name: socialName.trim() || socialEmail.trim().split('@')[0],
        role,
        district,
        truckId: role === 'DRIVER' ? truckId.trim() || 'KHI-TRK-04' : undefined,
      });
      setSocialModal(null);
      onAuthenticated(res);
    } catch (e: unknown) {
      Alert.alert(
        'Social Sign-In Failed',
        e instanceof Error ? e.message : 'Unable to connect to backend.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.topRow}>
            <View style={styles.brandPill}>
              <Ionicons name="leaf" size={16} color={SK_COLORS.primary} />
              <Text style={styles.brandPillText}>Saaf Karachi</Text>
            </View>
            <TouchableOpacity
              style={styles.serverBtn}
              onPress={() => setShowSettings(true)}
            >
              <Ionicons name="server-outline" size={16} color={SK_COLORS.primary} />
              <Text style={styles.serverBtnText}>API URL</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>
            {mode === 'SIGNUP' ? 'Create Account' : 'Welcome Back'}
          </Text>
          <Text style={styles.subtitle}>
            {mode === 'SIGNUP'
              ? 'Sign up as a Citizen or verify as a Truck Driver to access your portal.'
              : 'Sign in to continue to your Saaf Karachi portal.'}
          </Text>

          {/* Sign Up / Sign In Switch */}
          <View style={styles.modeSwitch}>
            <TouchableOpacity
              style={[styles.modeBtn, mode === 'SIGNUP' && styles.modeBtnActive]}
              onPress={() => setMode('SIGNUP')}
            >
              <Text
                style={[styles.modeText, mode === 'SIGNUP' && styles.modeTextActive]}
              >
                Sign Up
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeBtn, mode === 'LOGIN' && styles.modeBtnActive]}
              onPress={() => setMode('LOGIN')}
            >
              <Text
                style={[styles.modeText, mode === 'LOGIN' && styles.modeTextActive]}
              >
                Sign In
              </Text>
            </TouchableOpacity>
          </View>

          {/* Role Selector (for Sign Up & Social Auth) */}
          <View style={styles.card}>
            <Text style={styles.label}>Account Type</Text>
            <View style={styles.roleRow}>
              <TouchableOpacity
                style={[styles.roleChip, role === 'CITIZEN' && styles.roleChipActive]}
                onPress={() => setRole('CITIZEN')}
              >
                <Ionicons
                  name="person"
                  size={16}
                  color={
                    role === 'CITIZEN' ? SK_COLORS.primary : SK_COLORS.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.roleChipText,
                    role === 'CITIZEN' && styles.roleChipTextActive,
                  ]}
                >
                  Citizen
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.roleChip, role === 'DRIVER' && styles.roleChipActive]}
                onPress={() => setRole('DRIVER')}
              >
                <Ionicons
                  name="bus"
                  size={16}
                  color={
                    role === 'DRIVER' ? SK_COLORS.primary : SK_COLORS.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.roleChipText,
                    role === 'DRIVER' && styles.roleChipTextActive,
                  ]}
                >
                  Truck Driver
                </Text>
              </TouchableOpacity>
            </View>

            {role === 'DRIVER' ? (
              <View style={styles.driverNote}>
                <Ionicons name="shield-checkmark" size={16} color={SK_COLORS.warning} />
                <Text style={styles.driverNoteText}>
                  Drivers must verify their Gmail before opening the Driver Portal.
                </Text>
              </View>
            ) : null}

            {mode === 'SIGNUP' ? (
              <>
                <Text style={[styles.label, { marginTop: SK_SPACING.md }]}>
                  Full Name
                </Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Ali Raza"
                  placeholderTextColor={SK_COLORS.textMuted}
                  style={styles.input}
                />
              </>
            ) : null}

            <Text style={[styles.label, { marginTop: SK_SPACING.md }]}>
              {role === 'DRIVER' ? 'Gmail Address' : 'Email Address'}
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder={role === 'DRIVER' ? 'driver@gmail.com' : 'you@example.com'}
              placeholderTextColor={SK_COLORS.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.input}
            />

            <Text style={[styles.label, { marginTop: SK_SPACING.md }]}>Password</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={SK_COLORS.textMuted}
              secureTextEntry
              style={styles.input}
            />

            {mode === 'SIGNUP' ? (
              <>
                <Text style={[styles.label, { marginTop: SK_SPACING.md }]}>
                  District
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.districtRow}
                >
                  {KARACHI_DISTRICTS.map((d) => {
                    const active = d === district;
                    return (
                      <TouchableOpacity
                        key={d}
                        onPress={() => setDistrict(d)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text
                          style={[styles.chipText, active && styles.chipTextActive]}
                        >
                          {d}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {role === 'DRIVER' ? (
                  <>
                    <Text style={[styles.label, { marginTop: SK_SPACING.md }]}>
                      Assigned Truck ID
                    </Text>
                    <TextInput
                      value={truckId}
                      onChangeText={setTruckId}
                      placeholder="KHI-TRK-04"
                      autoCapitalize="characters"
                      placeholderTextColor={SK_COLORS.textMuted}
                      style={styles.input}
                    />
                  </>
                ) : null}
              </>
            ) : null}

            <TouchableOpacity
              style={[styles.submitBtn, loading && { opacity: 0.65 }]}
              disabled={loading}
              onPress={handleEmailAuth}
            >
              {loading ? (
                <ActivityIndicator color={SK_COLORS.textOnPrimary} />
              ) : (
                <Text style={styles.submitText}>
                  {mode === 'SIGNUP'
                    ? role === 'DRIVER'
                      ? 'Sign Up & Verify Gmail'
                      : 'Create Citizen Account'
                    : 'Sign In'}
                </Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR CONTINUE WITH</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Google & Facebook Buttons */}
          <View style={styles.socialRow}>
            <TouchableOpacity
              style={styles.socialBtn}
              onPress={() => {
                setSocialEmail(email || '');
                setSocialName(name || '');
                setSocialModal('GOOGLE');
              }}
            >
              <Ionicons name="logo-google" size={18} color="#DB4437" />
              <Text style={styles.socialBtnText}>Google</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.socialBtn}
              onPress={() => {
                setSocialEmail(email || '');
                setSocialName(name || '');
                setSocialModal('FACEBOOK');
              }}
            >
              <Ionicons name="logo-facebook" size={18} color="#1877F2" />
              <Text style={styles.socialBtnText}>Facebook</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Social Account Prompt Modal */}
      <Modal
        visible={!!socialModal}
        transparent
        animationType="fade"
        onRequestClose={() => setSocialModal(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Continue with {socialModal === 'GOOGLE' ? 'Google' : 'Facebook'}
            </Text>
            <Text style={styles.modalSub}>
              {role === 'DRIVER'
                ? 'Enter your Driver Gmail to continue & verify your driver portal.'
                : 'Enter your account email to create/sign in as Citizen.'}
            </Text>
            <TextInput
              value={socialName}
              onChangeText={setSocialName}
              placeholder="Full Name"
              placeholderTextColor={SK_COLORS.textMuted}
              style={[styles.input, { marginBottom: SK_SPACING.sm }]}
            />
            <TextInput
              value={socialEmail}
              onChangeText={setSocialEmail}
              placeholder={
                socialModal === 'GOOGLE' ? 'yourname@gmail.com' : 'email@facebook.com'
              }
              placeholderTextColor={SK_COLORS.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.input}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setSocialModal(null)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirm}
                disabled={loading}
                onPress={handleSocialSubmit}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalConfirmText}>Continue</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ServerSettingsModal
        visible={showSettings}
        onClose={() => setShowSettings(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: SK_COLORS.background,
  },
  container: {
    padding: SK_SPACING.xl,
    paddingBottom: 40,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SK_SPACING.md,
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: SK_COLORS.mint,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: SK_RADII.pill,
  },
  brandPillText: {
    color: SK_COLORS.primary,
    fontWeight: '700',
    fontSize: 12,
  },
  serverBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: SK_COLORS.surface,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: SK_RADII.pill,
  },
  serverBtnText: {
    color: SK_COLORS.primary,
    fontWeight: '600',
    fontSize: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: SK_COLORS.forest,
  },
  subtitle: {
    fontSize: 14,
    color: SK_COLORS.textSecondary,
    marginTop: 4,
    marginBottom: SK_SPACING.lg,
    lineHeight: 20,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: SK_COLORS.surfaceMuted,
    padding: 4,
    borderRadius: SK_RADII.md,
    marginBottom: SK_SPACING.md,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: SK_RADII.sm,
  },
  modeBtnActive: {
    backgroundColor: SK_COLORS.surface,
    ...SK_SHADOWS.sm,
  },
  modeText: {
    fontSize: 14,
    fontWeight: '600',
    color: SK_COLORS.textSecondary,
  },
  modeTextActive: {
    color: SK_COLORS.primary,
    fontWeight: '700',
  },
  card: {
    backgroundColor: SK_COLORS.surface,
    borderRadius: SK_RADII.lg,
    padding: SK_SPACING.lg,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    ...SK_SHADOWS.sm,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: SK_COLORS.forest,
    marginBottom: 6,
  },
  roleRow: {
    flexDirection: 'row',
    gap: SK_SPACING.sm,
  },
  roleChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: SK_RADII.md,
    backgroundColor: SK_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
  },
  roleChipActive: {
    backgroundColor: SK_COLORS.mint,
    borderColor: SK_COLORS.primary,
  },
  roleChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: SK_COLORS.textSecondary,
  },
  roleChipTextActive: {
    color: SK_COLORS.primary,
    fontWeight: '700',
  },
  driverNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: SK_COLORS.warningBg,
    padding: 10,
    borderRadius: SK_RADII.sm,
    marginTop: SK_SPACING.sm,
  },
  driverNoteText: {
    flex: 1,
    fontSize: 12,
    color: SK_COLORS.warning,
    fontWeight: '600',
  },
  input: {
    backgroundColor: SK_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    borderRadius: SK_RADII.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: SK_COLORS.text,
  },
  districtRow: {
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: SK_RADII.pill,
    backgroundColor: SK_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
  },
  chipActive: {
    backgroundColor: SK_COLORS.mint,
    borderColor: SK_COLORS.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: SK_COLORS.textSecondary,
  },
  chipTextActive: {
    color: SK_COLORS.primary,
  },
  submitBtn: {
    marginTop: SK_SPACING.lg,
    backgroundColor: SK_COLORS.primary,
    paddingVertical: 14,
    borderRadius: SK_RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: SK_COLORS.textOnPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: SK_SPACING.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: SK_COLORS.border,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '700',
    color: SK_COLORS.textMuted,
  },
  socialRow: {
    flexDirection: 'row',
    gap: SK_SPACING.md,
  },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: SK_COLORS.surface,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    paddingVertical: 13,
    borderRadius: SK_RADII.md,
    ...SK_SHADOWS.sm,
  },
  socialBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: SK_COLORS.forest,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 63, 48, 0.45)',
    justifyContent: 'center',
    padding: SK_SPACING.xl,
  },
  modalCard: {
    backgroundColor: SK_COLORS.surface,
    borderRadius: SK_RADII.lg,
    padding: SK_SPACING.xl,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: SK_COLORS.forest,
  },
  modalSub: {
    fontSize: 13,
    color: SK_COLORS.textSecondary,
    marginTop: 4,
    marginBottom: SK_SPACING.md,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: SK_SPACING.sm,
    marginTop: SK_SPACING.lg,
  },
  modalCancel: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: SK_RADII.md,
    backgroundColor: SK_COLORS.mint,
  },
  modalCancelText: {
    color: SK_COLORS.primary,
    fontWeight: '600',
  },
  modalConfirm: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: SK_RADII.md,
    backgroundColor: SK_COLORS.primary,
  },
  modalConfirmText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
