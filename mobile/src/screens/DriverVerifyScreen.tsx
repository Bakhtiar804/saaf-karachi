import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { verifyDriverEmail } from '../services/api';
import { SK_COLORS, SK_RADII, SK_SHADOWS, SK_SPACING } from '../theme/tokens';
import { AuthUser } from '../types/saaf';

interface Props {
  user: AuthUser;
  initialDevCode?: string;
  onVerified: (verifiedUser: AuthUser) => void;
  onSignOut: () => void;
}

export function DriverVerifyScreen({
  user,
  initialDevCode,
  onVerified,
  onSignOut,
}: Props) {
  const [code, setCode] = useState(initialDevCode || '');
  const [devHint, setDevHint] = useState(initialDevCode || '');
  const [truckId, setTruckId] = useState(user.truckId || 'KHI-TRK-04');
  const [loading, setLoading] = useState(false);

  const handleVerify = async () => {
    if (!code.trim()) {
      Alert.alert('Code Required', 'Please enter the 6-digit Gmail verification code.');
      return;
    }
    setLoading(true);
    try {
      const res = await verifyDriverEmail({
        email: user.email,
        code: code.trim(),
        truckId: truckId.trim() || 'KHI-TRK-04',
        district: user.district,
      });
      if (res.verified && res.user) {
        onVerified(res.user);
      }
    } catch (e: unknown) {
      Alert.alert(
        'Verification Failed',
        e instanceof Error ? e.message : 'Invalid verification code.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setLoading(true);
    try {
      const res = await verifyDriverEmail({ email: user.email, resend: true });
      if (res.devVerificationCode) {
        setDevHint(res.devVerificationCode);
        setCode(res.devVerificationCode);
      }
      Alert.alert('Code Sent', `A new verification code was sent to ${user.email}.`);
    } catch (e: unknown) {
      Alert.alert(
        'Resend Failed',
        e instanceof Error ? e.message : 'Could not resend code.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.topBar}>
          <Text style={styles.brand}>Driver Verification</Text>
          <TouchableOpacity style={styles.signOutBtn} onPress={onSignOut}>
            <Ionicons name="log-out-outline" size={16} color={SK_COLORS.danger} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="mail-open" size={32} color={SK_COLORS.primary} />
          </View>
          <Text style={styles.title}>Verify Your Driver Gmail</Text>
          <Text style={styles.sub}>
            We sent a 6-digit verification code to{' '}
            <Text style={{ fontWeight: '800', color: SK_COLORS.forest }}>
              {user.email}
            </Text>
            . Verify to unlock your assigned Garbage Box route.
          </Text>

          {devHint ? (
            <View style={styles.devBanner}>
              <Ionicons name="information-circle" size={16} color={SK_COLORS.info} />
              <Text style={styles.devText}>
                Dev OTP Code (SMTP not connected yet): {devHint}
              </Text>
            </View>
          ) : null}

          <Text style={styles.label}>6-Digit Verification Code</Text>
          <TextInput
            value={code}
            onChangeText={setCode}
            placeholder="123456"
            keyboardType="number-pad"
            maxLength={6}
            placeholderTextColor={SK_COLORS.textMuted}
            style={styles.codeInput}
          />

          <Text style={[styles.label, { marginTop: SK_SPACING.md }]}>
            Confirm Truck ID
          </Text>
          <TextInput
            value={truckId}
            onChangeText={setTruckId}
            placeholder="KHI-TRK-04"
            autoCapitalize="characters"
            placeholderTextColor={SK_COLORS.textMuted}
            style={styles.input}
          />

          <TouchableOpacity
            style={[styles.verifyBtn, loading && { opacity: 0.65 }]}
            disabled={loading}
            onPress={handleVerify}
          >
            {loading ? (
              <ActivityIndicator color={SK_COLORS.textOnPrimary} />
            ) : (
              <Text style={styles.verifyText}>Verify &amp; Open Driver Portal</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.resendBtn} onPress={handleResend}>
            <Text style={styles.resendText}>Resend Verification Code</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SK_SPACING.xl,
  },
  brand: {
    fontSize: 18,
    fontWeight: '800',
    color: SK_COLORS.forest,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: SK_COLORS.dangerBg,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: SK_RADII.pill,
  },
  signOutText: {
    color: SK_COLORS.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    backgroundColor: SK_COLORS.surface,
    borderRadius: SK_RADII.xl,
    padding: SK_SPACING.xl,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    ...SK_SHADOWS.sm,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: SK_COLORS.mint,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: SK_SPACING.md,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: SK_COLORS.forest,
    textAlign: 'center',
  },
  sub: {
    fontSize: 13,
    color: SK_COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 6,
    marginBottom: SK_SPACING.lg,
  },
  devBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: SK_COLORS.infoBg,
    padding: 10,
    borderRadius: SK_RADII.sm,
    marginBottom: SK_SPACING.md,
  },
  devText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: SK_COLORS.info,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: SK_COLORS.forest,
    marginBottom: 6,
  },
  codeInput: {
    backgroundColor: SK_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    borderRadius: SK_RADII.md,
    paddingVertical: 13,
    paddingHorizontal: 14,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 6,
    textAlign: 'center',
    color: SK_COLORS.forest,
  },
  input: {
    backgroundColor: SK_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    borderRadius: SK_RADII.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    fontWeight: '700',
    color: SK_COLORS.forest,
  },
  verifyBtn: {
    marginTop: SK_SPACING.lg,
    backgroundColor: SK_COLORS.primary,
    paddingVertical: 14,
    borderRadius: SK_RADII.md,
    alignItems: 'center',
  },
  verifyText: {
    color: SK_COLORS.textOnPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  resendBtn: {
    marginTop: SK_SPACING.md,
    alignItems: 'center',
    paddingVertical: 8,
  },
  resendText: {
    color: SK_COLORS.primary,
    fontWeight: '700',
    fontSize: 13,
  },
});
