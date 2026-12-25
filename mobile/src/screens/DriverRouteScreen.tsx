import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import MapView, { Circle, Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { useAudioPlayer } from 'expo-audio';
import { Ionicons } from '@expo/vector-icons';
import { fetchFleetRoute, sendBoxEvent } from '../services/api';
import { SK_COLORS, SK_RADII, SK_SHADOWS, SK_SPACING } from '../theme/tokens';
import {
  BoxEventType,
  GarbageBox,
  KARACHI_DEFAULT_REGION,
} from '../types/saaf';
import {
  formatDistance,
  haversineDistanceMeters,
  openGoogleMapsNavigation,
} from '../utils/geo';

const SKIP_REASONS = [
  'Road Blocked / Encroachment',
  'Box Damaged / Missing',
  'Already Empty',
  'Resident / Gate Locked',
] as const;

interface Props {
  truckId: string;
  district: string;
  driverName: string;
  onSignOut: () => void;
  onOpenSettings: () => void;
}

export function DriverRouteScreen({
  truckId,
  district,
  driverName,
  onSignOut,
  onOpenSettings,
}: Props) {
  const [boxes, setBoxes] = useState<GarbageBox[]>([]);
  const [geofenceRadius, setGeofenceRadius] = useState(75);
  const [truckCoords, setTruckCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [skipTarget, setSkipTarget] = useState<GarbageBox | null>(null);
  const [missedPopupBox, setMissedPopupBox] = useState<GarbageBox | null>(null);

  const enteredBoxIds = useRef<Set<string>>(new Set());
  const alertedBoxIds = useRef<Set<string>>(new Set());
  const boxesRef = useRef<GarbageBox[]>([]);
  boxesRef.current = boxes;

  const alertPlayer = useAudioPlayer(require('../../assets/alert.wav'));

  const loadRoute = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const route = await fetchFleetRoute(truckId, district);
      setBoxes(route.boxes);
      setGeofenceRadius(route.geofenceRadiusMeters || 75);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Unable to load driver route');
    } finally {
      setLoading(false);
    }
  }, [truckId, district]);

  useEffect(() => {
    loadRoute();
  }, [loadRoute]);

  const triggerMissedBoxAlert = useCallback(
    async (box: GarbageBox, lat: number, lng: number) => {
      if (alertedBoxIds.current.has(box.id)) return;
      alertedBoxIds.current.add(box.id);

      // 1. Loud sound + Vibration + Red Pop-up
      Vibration.vibrate([0, 450, 180, 450, 180, 450]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      try {
        alertPlayer.seekTo(0);
        alertPlayer.play();
      } catch {
        // Ignore audio focus error if muted
      }

      setBoxes((prev) =>
        prev.map((b) => (b.id === box.id ? { ...b, status: 'MISSED' } : b))
      );
      setMissedPopupBox(box);

      // 2. Sync MISSED_ALERT to backend
      try {
        await sendBoxEvent({
          truckId,
          boxId: box.id,
          boxCode: box.code,
          eventType: 'MISSED_ALERT',
          reason: 'Truck exited geofence without marking Collected',
          lat,
          lng,
          timestamp: new Date().toISOString(),
        });
      } catch {
        // Keep local alert visible even if network drops briefly
      }
    },
    [alertPlayer, truckId]
  );

  // Live GPS Geofence Watcher
  useEffect(() => {
    let subscription: Location.LocationSubscription | null = null;
    let active = true;

    (async () => {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted' || !active) return;

      subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 3000,
          distanceInterval: 8,
        },
        (loc) => {
          const { latitude: lat, longitude: lng } = loc.coords;
          setTruckCoords({ lat, lng });

          for (const box of boxesRef.current) {
            if (box.status !== 'PENDING') continue;
            const dist = haversineDistanceMeters(lat, lng, box.lat, box.lng);

            if (dist <= geofenceRadius) {
              enteredBoxIds.current.add(box.id);
            } else if (
              enteredBoxIds.current.has(box.id) &&
              dist > geofenceRadius + 15
            ) {
              triggerMissedBoxAlert(box, lat, lng);
            }
          }
        }
      );
    })();

    return () => {
      active = false;
      subscription?.remove();
    };
  }, [geofenceRadius, triggerMissedBoxAlert]);

  const handleBoxAction = async (
    box: GarbageBox,
    eventType: Exclude<BoxEventType, 'MISSED_ALERT'>,
    reason?: string
  ) => {
    const lat = truckCoords?.lat ?? box.lat;
    const lng = truckCoords?.lng ?? box.lng;

    // Optimistic UI update
    const nextStatus = eventType === 'COLLECTED' ? 'COLLECTED' : 'SKIPPED';
    setBoxes((prev) =>
      prev.map((b) =>
        b.id === box.id ? { ...b, status: nextStatus, skipReason: reason } : b
      )
    );
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

    try {
      await sendBoxEvent({
        truckId,
        boxId: box.id,
        boxCode: box.code,
        eventType,
        reason,
        lat,
        lng,
        timestamp: new Date().toISOString(),
      });
    } catch (e: unknown) {
      Alert.alert(
        'Sync Warning',
        e instanceof Error ? e.message : 'Saved locally, backend sync failed.'
      );
    }
  };

  const completedCount = boxes.filter(
    (b) => b.status === 'COLLECTED' || b.status === 'SKIPPED'
  ).length;

  const region = truckCoords
    ? {
        latitude: truckCoords.lat,
        longitude: truckCoords.lng,
        latitudeDelta: 0.03,
        longitudeDelta: 0.03,
      }
    : boxes[0]
    ? {
        latitude: boxes[0].lat,
        longitude: boxes[0].lng,
        latitudeDelta: 0.04,
        longitudeDelta: 0.04,
      }
    : KARACHI_DEFAULT_REGION;

  return (
    <View style={styles.container}>
      {/* Driver Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>
            {truckId} • {driverName}
          </Text>
          <Text style={styles.headerSub}>
            {completedCount}/{boxes.length} boxes • {district} • Geofence {geofenceRadius}m
          </Text>
        </View>
        <View style={styles.headerBtns}>
          <TouchableOpacity style={styles.iconBtn} onPress={onOpenSettings}>
            <Ionicons name="server-outline" size={18} color={SK_COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.signOutBtn} onPress={onSignOut}>
            <Ionicons name="log-out-outline" size={16} color={SK_COLORS.danger} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>

      {error ? (
        <TouchableOpacity style={styles.errorBanner} onPress={onOpenSettings}>
          <Ionicons name="cloud-offline" size={16} color={SK_COLORS.danger} />
          <Text style={styles.errorText}>{error} (Tap to set API URL)</Text>
        </TouchableOpacity>
      ) : null}

      {/* Route Map */}
      <View style={styles.mapWrap}>
        <MapView style={styles.map} region={region} showsUserLocation>
          {boxes.map((box) => {
            const color =
              box.status === 'COLLECTED'
                ? '#27814E'
                : box.status === 'MISSED'
                ? '#D65353'
                : box.status === 'SKIPPED'
                ? '#B7791F'
                : '#087C55';
            return (
              <React.Fragment key={box.id}>
                <Marker
                  coordinate={{ latitude: box.lat, longitude: box.lng }}
                  title={`#${box.code} — ${box.label}`}
                  description={`Status: ${box.status}`}
                  pinColor={color}
                />
                {box.status === 'PENDING' ? (
                  <Circle
                    center={{ latitude: box.lat, longitude: box.lng }}
                    radius={geofenceRadius}
                    strokeColor="rgba(8, 124, 85, 0.45)"
                    fillColor="rgba(8, 124, 85, 0.1)"
                  />
                ) : null}
              </React.Fragment>
            );
          })}
        </MapView>
      </View>

      {/* Boxes List */}
      <FlatList
        data={boxes}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadRoute} />
        }
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={{ marginTop: 24 }} color={SK_COLORS.primary} />
          ) : (
            <Text style={styles.empty}>No garbage boxes assigned for {truckId}.</Text>
          )
        }
        renderItem={({ item }) => {
          const distText = truckCoords
            ? formatDistance(
                haversineDistanceMeters(
                  truckCoords.lat,
                  truckCoords.lng,
                  item.lat,
                  item.lng
                )
              )
            : null;

          const statusBg =
            item.status === 'COLLECTED'
              ? SK_COLORS.successBg
              : item.status === 'MISSED'
              ? SK_COLORS.dangerBg
              : item.status === 'SKIPPED'
              ? SK_COLORS.warningBg
              : SK_COLORS.mint;
          const statusFg =
            item.status === 'COLLECTED'
              ? SK_COLORS.success
              : item.status === 'MISSED'
              ? SK_COLORS.danger
              : item.status === 'SKIPPED'
              ? SK_COLORS.warning
              : SK_COLORS.primary;

          return (
            <View style={styles.boxCard}>
              <View style={styles.boxTop}>
                <View style={{ flex: 1 }}>
                  <View style={styles.codeRow}>
                    <Text style={styles.boxCode}>#{item.code}</Text>
                    <View style={[styles.badge, { backgroundColor: statusBg }]}>
                      <Text style={[styles.badgeText, { color: statusFg }]}>
                        {item.status}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.boxLabel}>{item.label}</Text>
                  {distText ? (
                    <Text style={styles.boxDist}>{distText} away</Text>
                  ) : null}
                  {item.skipReason ? (
                    <Text style={styles.reasonLine}>Reason: {item.skipReason}</Text>
                  ) : null}
                </View>

                {item.status === 'PENDING' ? (
                  <TouchableOpacity
                    style={styles.testAlertBtn}
                    onPress={() =>
                      triggerMissedBoxAlert(
                        item,
                        truckCoords?.lat ?? item.lat,
                        truckCoords?.lng ?? item.lng
                      )
                    }
                  >
                    <Ionicons name="notifications-outline" size={14} color={SK_COLORS.danger} />
                    <Text style={styles.testAlertText}>Test Alert</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.collectBtn}
                  onPress={() => handleBoxAction(item, 'COLLECTED')}
                >
                  <Ionicons name="checkmark-circle" size={18} color={SK_COLORS.textOnPrimary} />
                  <Text style={styles.collectText}>Collected</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.skipBtn}
                  onPress={() => setSkipTarget(item)}
                >
                  <Ionicons name="alert-circle" size={18} color={SK_COLORS.warning} />
                  <Text style={styles.skipText}>Skip + Reason</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
      />

      {/* Skip Reason Modal */}
      <Modal
        visible={!!skipTarget}
        transparent
        animationType="fade"
        onRequestClose={() => setSkipTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Skip #{skipTarget?.code}?
            </Text>
            <Text style={styles.modalSub}>Select reason for District Command:</Text>
            {SKIP_REASONS.map((reason) => (
              <TouchableOpacity
                key={reason}
                style={styles.reasonOption}
                onPress={() => {
                  const target = skipTarget;
                  setSkipTarget(null);
                  if (target) handleBoxAction(target, 'SKIPPED', reason);
                }}
              >
                <Text style={styles.reasonOptionText}>{reason}</Text>
                <Ionicons name="chevron-forward" size={16} color={SK_COLORS.textSecondary} />
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.modalCancel}
              onPress={() => setSkipTarget(null)}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* RED MISSED-BOX POP-UP */}
      <Modal
        visible={!!missedPopupBox}
        transparent
        animationType="fade"
        onRequestClose={() => setMissedPopupBox(null)}
      >
        <View style={styles.alertBackdrop}>
          <View style={styles.alertCard}>
            <View style={styles.alertIconCircle}>
              <Ionicons name="warning" size={38} color="#FFFFFF" />
            </View>
            <Text style={styles.alertTitle}>
              Missed Box #{missedPopupBox?.code}!
            </Text>
            <Text style={styles.alertBody}>
              You crossed the {geofenceRadius}m geofence at{' '}
              <Text style={{ fontWeight: '800' }}>{missedPopupBox?.label}</Text> without
              marking it Collected. Please go back or log a reason.
            </Text>
            <View style={styles.alertActions}>
              <TouchableOpacity
                style={styles.alertBackBtn}
                onPress={() => {
                  const box = missedPopupBox;
                  setMissedPopupBox(null);
                  if (box) openGoogleMapsNavigation(box.lat, box.lng, box.label);
                }}
              >
                <Ionicons name="navigate" size={16} color="#FFFFFF" />
                <Text style={styles.alertBackText}>Go Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.alertSkipBtn}
                onPress={() => {
                  const box = missedPopupBox;
                  setMissedPopupBox(null);
                  if (box) setSkipTarget(box);
                }}
              >
                <Text style={styles.alertSkipText}>Log Reason</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: SK_COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SK_SPACING.lg,
    paddingVertical: SK_SPACING.md,
    backgroundColor: SK_COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: SK_COLORS.border,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: SK_COLORS.forest,
  },
  headerSub: {
    fontSize: 12,
    color: SK_COLORS.textSecondary,
    marginTop: 2,
  },
  headerBtns: {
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
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: SK_SPACING.lg,
    marginTop: SK_SPACING.sm,
    padding: 10,
    borderRadius: SK_RADII.sm,
    backgroundColor: SK_COLORS.dangerBg,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: SK_COLORS.danger,
    fontWeight: '600',
  },
  mapWrap: {
    height: 195,
    margin: SK_SPACING.lg,
    marginBottom: SK_SPACING.sm,
    borderRadius: SK_RADII.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    ...SK_SHADOWS.sm,
  },
  map: {
    flex: 1,
  },
  list: {
    padding: SK_SPACING.lg,
    paddingTop: SK_SPACING.xs,
    gap: SK_SPACING.md,
  },
  empty: {
    textAlign: 'center',
    color: SK_COLORS.textSecondary,
    marginTop: 24,
  },
  boxCard: {
    backgroundColor: SK_COLORS.surface,
    borderRadius: SK_RADII.lg,
    padding: SK_SPACING.md,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    gap: SK_SPACING.md,
    ...SK_SHADOWS.sm,
  },
  boxTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  boxCode: {
    fontSize: 15,
    fontWeight: '800',
    color: SK_COLORS.forest,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: SK_RADII.pill,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  boxLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: SK_COLORS.text,
    marginTop: 3,
  },
  boxDist: {
    fontSize: 12,
    color: SK_COLORS.textSecondary,
    marginTop: 2,
  },
  reasonLine: {
    fontSize: 12,
    color: SK_COLORS.warning,
    fontWeight: '600',
    marginTop: 3,
  },
  testAlertBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: SK_COLORS.dangerBg,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: SK_RADII.pill,
  },
  testAlertText: {
    fontSize: 11,
    fontWeight: '700',
    color: SK_COLORS.danger,
  },
  actionRow: {
    flexDirection: 'row',
    gap: SK_SPACING.sm,
  },
  collectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: SK_COLORS.primary,
    paddingVertical: 12,
    borderRadius: SK_RADII.md,
  },
  collectText: {
    color: SK_COLORS.textOnPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  skipBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: SK_COLORS.warningBg,
    paddingVertical: 12,
    borderRadius: SK_RADII.md,
    borderWidth: 1,
    borderColor: '#F3D79B',
  },
  skipText: {
    color: SK_COLORS.warning,
    fontWeight: '700',
    fontSize: 14,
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
  reasonOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: SK_RADII.md,
    backgroundColor: SK_COLORS.surfaceMuted,
    marginBottom: 8,
  },
  reasonOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: SK_COLORS.forest,
  },
  modalCancel: {
    marginTop: 6,
    alignItems: 'center',
    paddingVertical: 10,
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: SK_COLORS.textSecondary,
  },
  alertBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(184, 62, 62, 0.65)',
    justifyContent: 'center',
    padding: SK_SPACING.xl,
  },
  alertCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: SK_RADII.xl,
    padding: SK_SPACING.xl,
    borderWidth: 3,
    borderColor: SK_COLORS.danger,
    alignItems: 'center',
  },
  alertIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: SK_COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SK_SPACING.md,
  },
  alertTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: SK_COLORS.danger,
    textAlign: 'center',
  },
  alertBody: {
    fontSize: 14,
    color: SK_COLORS.forest,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
    marginBottom: SK_SPACING.lg,
  },
  alertActions: {
    flexDirection: 'row',
    gap: SK_SPACING.sm,
    width: '100%',
  },
  alertBackBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: SK_COLORS.danger,
    paddingVertical: 13,
    borderRadius: SK_RADII.md,
  },
  alertBackText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  alertSkipBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SK_COLORS.warningBg,
    paddingVertical: 13,
    borderRadius: SK_RADII.md,
  },
  alertSkipText: {
    color: SK_COLORS.warning,
    fontWeight: '800',
    fontSize: 14,
  },
});
