import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { ServerSettingsModal } from './src/components/ServerSettingsModal';
import { AuthScreen } from './src/screens/AuthScreen';
import { DriverRouteScreen } from './src/screens/DriverRouteScreen';
import { DriverVerifyScreen } from './src/screens/DriverVerifyScreen';
import { ReliefMapScreen } from './src/screens/ReliefMapScreen';
import { ReportPileScreen } from './src/screens/ReportPileScreen';
import { SK_COLORS, SK_RADII, SK_SPACING } from './src/theme/tokens';
import { AuthUser } from './src/types/saaf';

type CitizenTab = 'MAP' | 'REPORT';

const AUTH_USER_KEY = 'saaf_karachi_auth_user';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [requiresDriverVerification, setRequiresDriverVerification] = useState(false);
  const [devOtpCode, setDevOtpCode] = useState<string | undefined>(undefined);
  const [citizenTab, setCitizenTab] = useState<CitizenTab>('MAP');
  const [showSettings, setShowSettings] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Restore session
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(AUTH_USER_KEY);
        if (saved) {
          const parsed: AuthUser = JSON.parse(saved);
          setUser(parsed);
          if (parsed.role === 'DRIVER' && !parsed.emailVerified) {
            setRequiresDriverVerification(true);
          }
        }
      } catch {
        // ignore
      } finally {
        setLoadingInitial(false);
      }
    })();
  }, []);

  const saveUserSession = async (u: AuthUser) => {
    setUser(u);
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(u));
  };

  const handleSignOut = async () => {
    setUser(null);
    setRequiresDriverVerification(false);
    setDevOtpCode(undefined);
    await AsyncStorage.removeItem(AUTH_USER_KEY);
  };

  if (loadingInitial) {
    return (
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <View style={styles.splash}>
          <Ionicons name="leaf" size={48} color={SK_COLORS.primary} />
          <Text style={styles.splashText}>Saaf Karachi</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />

      {/* 1. Unauthenticated -> Auth Screen (Signup, Signin, Google, Facebook) */}
      {!user ? (
        <AuthScreen
          onAuthenticated={async (res) => {
            if (res.requiresDriverVerification) {
              setUser(res.user);
              setRequiresDriverVerification(true);
              setDevOtpCode(res.devVerificationCode);
              await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(res.user));
            } else {
              await saveUserSession(res.user);
            }
          }}
        />
      ) : requiresDriverVerification || (user.role === 'DRIVER' && !user.emailVerified) ? (
        /* 2. Driver awaiting Gmail OTP Verification */
        <DriverVerifyScreen
          user={user}
          initialDevCode={devOtpCode}
          onVerified={async (verifiedUser) => {
            setRequiresDriverVerification(false);
            setDevOtpCode(undefined);
            await saveUserSession(verifiedUser);
          }}
          onSignOut={handleSignOut}
        />
      ) : user.role === 'DRIVER' ? (
        /* 3. Verified Driver Portal */
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <DriverRouteScreen
            truckId={user.truckId || 'KHI-TRK-04'}
            district={user.district}
            driverName={user.name}
            onSignOut={handleSignOut}
            onOpenSettings={() => setShowSettings(true)}
          />
        </SafeAreaView>
      ) : (
        /* 4. Citizen Portal (Relief Map + Report Pile) */
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          {/* Citizen Top Bar */}
          <View style={styles.citizenHeader}>
            <View>
              <Text style={styles.appTitle}>Saaf Karachi</Text>
              <Text style={styles.appSub}>
                Citizen: {user.name} • {user.district}
              </Text>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => setShowSettings(true)}
              >
                <Ionicons name="server-outline" size={18} color={SK_COLORS.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.signOutBtn}
                onPress={handleSignOut}
              >
                <Ionicons name="log-out-outline" size={15} color={SK_COLORS.danger} />
                <Text style={styles.signOutText}>Sign Out</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Active Citizen Tab */}
          <View style={{ flex: 1 }}>
            {citizenTab === 'MAP' ? (
              <ReliefMapScreen
                district={user.district}
                onOpenSettings={() => setShowSettings(true)}
              />
            ) : (
              <ReportPileScreen
                userName={user.name}
                defaultDistrict={user.district}
              />
            )}
          </View>

          {/* Bottom Navigation (Relief Map & Report Pile) */}
          <View style={styles.tabBar}>
            <TouchableOpacity
              style={styles.tabItem}
              onPress={() => setCitizenTab('MAP')}
            >
              <Ionicons
                name={citizenTab === 'MAP' ? 'water' : 'water-outline'}
                size={22}
                color={
                  citizenTab === 'MAP' ? SK_COLORS.primary : SK_COLORS.textSecondary
                }
              />
              <Text
                style={[
                  styles.tabLabel,
                  citizenTab === 'MAP' && styles.tabLabelActive,
                ]}
              >
                Relief Map
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.tabItem}
              onPress={() => setCitizenTab('REPORT')}
            >
              <Ionicons
                name={citizenTab === 'REPORT' ? 'camera' : 'camera-outline'}
                size={22}
                color={
                  citizenTab === 'REPORT'
                    ? SK_COLORS.primary
                    : SK_COLORS.textSecondary
                }
              />
              <Text
                style={[
                  styles.tabLabel,
                  citizenTab === 'REPORT' && styles.tabLabelActive,
                ]}
              >
                Report Pile
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      )}

      <ServerSettingsModal
        visible={showSettings}
        onClose={() => setShowSettings(false)}
      />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: SK_COLORS.background,
  },
  splash: {
    flex: 1,
    backgroundColor: SK_COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  splashText: {
    fontSize: 24,
    fontWeight: '800',
    color: SK_COLORS.forest,
  },
  citizenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SK_SPACING.lg,
    paddingVertical: SK_SPACING.md,
    backgroundColor: SK_COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: SK_COLORS.border,
  },
  appTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: SK_COLORS.forest,
  },
  appSub: {
    fontSize: 12,
    color: SK_COLORS.textSecondary,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    padding: 8,
    borderRadius: SK_RADII.sm,
    backgroundColor: SK_COLORS.mint,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: SK_RADII.sm,
    backgroundColor: SK_COLORS.dangerBg,
  },
  signOutText: {
    fontSize: 12,
    fontWeight: '700',
    color: SK_COLORS.danger,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: SK_COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: SK_COLORS.border,
    paddingVertical: 9,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: SK_COLORS.textSecondary,
  },
  tabLabelActive: {
    color: SK_COLORS.primary,
    fontWeight: '800',
  },
});
