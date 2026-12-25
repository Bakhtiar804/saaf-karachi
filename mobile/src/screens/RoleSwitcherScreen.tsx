import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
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
import { SK_COLORS, SK_RADII, SK_SHADOWS, SK_SPACING } from '../theme/tokens';
import { KARACHI_DISTRICTS, UserRole } from '../types/saaf';

interface Props {
  initialName: string;
  initialTruckId: string;
  initialDistrict: string;
  onSelectRole: (params: {
    role: UserRole;
    name: string;
    truckId: string;
    district: string;
  }) => void;
}

export function RoleSwitcherScreen({
  initialName,
  initialTruckId,
  initialDistrict,
  onSelectRole,
}: Props) {
  const [name, setName] = useState(initialName || 'Ali Raza');
  const [truckId, setTruckId] = useState(initialTruckId || 'KHI-TRK-04');
  const [district, setDistrict] = useState(initialDistrict || 'Karachi South');
  const [showSettings, setShowSettings] = useState(false);

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.topRow}>
            <View style={styles.brandPill}>
              <Ionicons name="leaf" size={16} color={SK_COLORS.primary} />
              <Text style={styles.brandPillText}>Civic Field App</Text>
            </View>
            <TouchableOpacity
              style={styles.serverBtn}
              onPress={() => setShowSettings(true)}
            >
              <Ionicons name="server-outline" size={16} color={SK_COLORS.primary} />
              <Text style={styles.serverBtnText}>API URL</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>Saaf Karachi</Text>
          <Text style={styles.subtitle}>
            Clean &amp; Cool civic response for citizens, volunteers, and waste
            collection fleets.
          </Text>

          <View style={styles.profileCard}>
            <Text style={styles.label}>Your Name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Enter your name"
              placeholderTextColor={SK_COLORS.textMuted}
              style={styles.input}
            />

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
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {d}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <Text style={styles.sectionTitle}>Choose Your Mode</Text>

          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.roleCard, styles.citizenCard]}
            onPress={() =>
              onSelectRole({
                role: 'CITIZEN',
                name: name.trim() || 'Citizen',
                truckId,
                district,
              })
            }
          >
            <View style={styles.roleIconWrap}>
              <Ionicons name="sunny" size={26} color={SK_COLORS.primary} />
            </View>
            <View style={styles.roleBody}>
              <Text style={styles.roleTitle}>Citizen &amp; Volunteer</Text>
              <Text style={styles.roleDesc}>
                Heatwave Sabeel &amp; Shade map, AI garbage reporting, and
                community clean-up points.
              </Text>
            </View>
            <Ionicons name="arrow-forward-circle" size={28} color={SK_COLORS.primary} />
          </TouchableOpacity>

          <View style={[styles.roleCard, styles.driverCard]}>
            <View style={styles.driverTop}>
              <View style={[styles.roleIconWrap, { backgroundColor: SK_COLORS.warningBg }]}>
                <Ionicons name="bus" size={26} color={SK_COLORS.warning} />
              </View>
              <View style={styles.roleBody}>
                <Text style={styles.roleTitle}>Truck Driver / Worker</Text>
                <Text style={styles.roleDesc}>
                  Assigned garbage boxes, Collect/Skip actions, and live GPS
                  missed-box geofence alerts.
                </Text>
              </View>
            </View>

            <View style={styles.truckRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.smallLabel}>Truck ID</Text>
                <TextInput
                  value={truckId}
                  onChangeText={setTruckId}
                  placeholder="KHI-TRK-04"
                  autoCapitalize="characters"
                  placeholderTextColor={SK_COLORS.textMuted}
                  style={styles.truckInput}
                />
              </View>
              <TouchableOpacity
                style={styles.driverBtn}
                onPress={() =>
                  onSelectRole({
                    role: 'DRIVER',
                    name: name.trim() || 'Driver',
                    truckId: truckId.trim() || 'KHI-TRK-04',
                    district,
                  })
                }
              >
                <Text style={styles.driverBtnText}>Start Route</Text>
                <Ionicons name="navigate" size={16} color={SK_COLORS.textOnPrimary} />
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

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
    marginBottom: SK_SPACING.lg,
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
    fontSize: 32,
    fontWeight: '800',
    color: SK_COLORS.forest,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: SK_COLORS.textSecondary,
    lineHeight: 22,
    marginTop: 6,
    marginBottom: SK_SPACING.xl,
  },
  profileCard: {
    backgroundColor: SK_COLORS.surface,
    borderRadius: SK_RADII.lg,
    padding: SK_SPACING.lg,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    marginBottom: SK_SPACING.xl,
    ...SK_SHADOWS.sm,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: SK_COLORS.forest,
    marginBottom: 6,
  },
  input: {
    backgroundColor: SK_COLORS.surfaceMuted,
    borderRadius: SK_RADII.md,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: SK_COLORS.text,
  },
  districtRow: {
    gap: 8,
    paddingVertical: 2,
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
    fontSize: 13,
    fontWeight: '600',
    color: SK_COLORS.textSecondary,
  },
  chipTextActive: {
    color: SK_COLORS.primary,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: SK_COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: SK_SPACING.md,
  },
  roleCard: {
    backgroundColor: SK_COLORS.surface,
    borderRadius: SK_RADII.lg,
    padding: SK_SPACING.lg,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    marginBottom: SK_SPACING.md,
    ...SK_SHADOWS.sm,
  },
  citizenCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SK_SPACING.md,
  },
  driverCard: {
    gap: SK_SPACING.md,
  },
  driverTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SK_SPACING.md,
  },
  roleIconWrap: {
    width: 52,
    height: 52,
    borderRadius: SK_RADII.md,
    backgroundColor: SK_COLORS.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleBody: {
    flex: 1,
  },
  roleTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: SK_COLORS.forest,
  },
  roleDesc: {
    fontSize: 13,
    color: SK_COLORS.textSecondary,
    lineHeight: 18,
    marginTop: 3,
  },
  truckRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: SK_SPACING.sm,
    paddingTop: SK_SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: SK_COLORS.border,
  },
  smallLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: SK_COLORS.textSecondary,
    marginBottom: 4,
  },
  truckInput: {
    backgroundColor: SK_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    borderRadius: SK_RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '700',
    color: SK_COLORS.forest,
  },
  driverBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: SK_COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: SK_RADII.md,
  },
  driverBtnText: {
    color: SK_COLORS.textOnPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
});
