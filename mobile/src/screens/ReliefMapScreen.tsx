import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { fetchHeatPoints } from '../services/api';
import { SK_COLORS, SK_RADII, SK_SHADOWS, SK_SPACING } from '../theme/tokens';
import {
  HeatAlert,
  HeatPoint,
  KARACHI_DEFAULT_REGION,
} from '../types/saaf';
import {
  formatDistance,
  haversineDistanceMeters,
  openGoogleMapsNavigation,
} from '../utils/geo';

interface Props {
  district: string;
  onOpenSettings: () => void;
}

export function ReliefMapScreen({ district, onOpenSettings }: Props) {
  const [alert, setAlert] = useState<HeatAlert | null>(null);
  const [points, setPoints] = useState<HeatPoint[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'WATER' | 'SHADE'>('ALL');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let lat = userCoords?.lat;
      let lng = userCoords?.lng;

      if (!lat || !lng) {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
          setUserCoords({ lat, lng });
        }
      }

      const data = await fetchHeatPoints(lat, lng, district);
      setAlert(data.alert);
      setPoints(data.points);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Unable to load heat points');
    } finally {
      setLoading(false);
    }
  }, [district, userCoords?.lat, userCoords?.lng]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredPoints = useMemo(() => {
    const base =
      filter === 'ALL' ? points : points.filter((p) => p.type === filter);
    if (!userCoords) return base;
    return [...base].sort(
      (a, b) =>
        haversineDistanceMeters(userCoords.lat, userCoords.lng, a.lat, a.lng) -
        haversineDistanceMeters(userCoords.lat, userCoords.lng, b.lat, b.lng)
    );
  }, [points, filter, userCoords]);

  const region = userCoords
    ? {
        latitude: userCoords.lat,
        longitude: userCoords.lng,
        latitudeDelta: 0.045,
        longitudeDelta: 0.045,
      }
    : KARACHI_DEFAULT_REGION;

  const isExtreme = alert?.level === 'EXTREME';

  return (
    <View style={styles.container}>
      {/* Live Heat Alert Banner */}
      <View
        style={[
          styles.heatBanner,
          isExtreme ? styles.heatBannerExtreme : styles.heatBannerNormal,
        ]}
      >
        <View style={styles.heatIconWrap}>
          <Ionicons
            name="thermometer"
            size={22}
            color={isExtreme ? SK_COLORS.danger : SK_COLORS.warning}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.heatTitle}>
            {alert
              ? `${alert.tempC}°C (Feels ${alert.heatIndexC}°C) • ${alert.level} HEAT`
              : 'Loading Karachi Heat Index...'}
          </Text>
          <Text style={styles.heatSub} numberOfLines={2}>
            {alert?.advisory || 'Stay hydrated and use nearby Sabeels & Shade shelters.'}
          </Text>
        </View>
      </View>

      {error ? (
        <TouchableOpacity style={styles.errorBanner} onPress={onOpenSettings}>
          <Ionicons name="cloud-offline" size={18} color={SK_COLORS.danger} />
          <Text style={styles.errorText} numberOfLines={2}>
            {error} (Tap to set API URL)
          </Text>
        </TouchableOpacity>
      ) : null}

      {/* Map */}
      <View style={styles.mapWrap}>
        <MapView
          style={styles.map}
          region={region}
          showsUserLocation
          showsMyLocationButton
        >
          {filteredPoints.map((pt) => (
            <Marker
              key={pt.id}
              coordinate={{ latitude: pt.lat, longitude: pt.lng }}
              title={pt.name}
              description={`${pt.category} • ${pt.district}`}
              pinColor={pt.type === 'WATER' ? '#347C9B' : '#087C55'}
            />
          ))}
        </MapView>

        <View style={styles.filterRow}>
          {(['ALL', 'WATER', 'SHADE'] as const).map((key) => {
            const active = filter === key;
            const label =
              key === 'ALL' ? 'All Relief' : key === 'WATER' ? 'Water (Sabeel)' : 'Shade';
            return (
              <TouchableOpacity
                key={key}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setFilter(key)}
              >
                <Text
                  style={[styles.filterText, active && styles.filterTextActive]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Nearest Points List */}
      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>
          Nearest Relief Points ({filteredPoints.length})
        </Text>
        {loading ? <ActivityIndicator size="small" color={SK_COLORS.primary} /> : null}
      </View>

      <FlatList
        data={filteredPoints}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadData} />
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading ? (
            <Text style={styles.emptyText}>
              No relief points loaded yet. Pull to refresh or check API URL.
            </Text>
          ) : undefined
        }
        renderItem={({ item }) => {
          const dist = userCoords
            ? formatDistance(
                haversineDistanceMeters(
                  userCoords.lat,
                  userCoords.lng,
                  item.lat,
                  item.lng
                )
              )
            : item.district;
          const isWater = item.type === 'WATER';

          return (
            <View style={styles.pointCard}>
              <View
                style={[
                  styles.pointIcon,
                  { backgroundColor: isWater ? SK_COLORS.infoBg : SK_COLORS.mint },
                ]}
              >
                <Ionicons
                  name={isWater ? 'water' : 'umbrella'}
                  size={20}
                  color={isWater ? SK_COLORS.info : SK_COLORS.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.pointName}>{item.name}</Text>
                <Text style={styles.pointMeta}>
                  {item.category} • {dist} •{' '}
                  <Text
                    style={{
                      color: item.isOpen ? SK_COLORS.success : SK_COLORS.danger,
                      fontWeight: '700',
                    }}
                  >
                    {item.isOpen ? 'Open Now' : 'Closed'}
                  </Text>
                </Text>
              </View>
              <TouchableOpacity
                style={styles.navBtn}
                onPress={() => openGoogleMapsNavigation(item.lat, item.lng, item.name)}
              >
                <Ionicons name="navigate" size={14} color={SK_COLORS.textOnPrimary} />
                <Text style={styles.navBtnText}>Navigate</Text>
              </TouchableOpacity>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: SK_COLORS.background,
  },
  heatBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SK_SPACING.md,
    marginHorizontal: SK_SPACING.lg,
    marginTop: SK_SPACING.sm,
    marginBottom: SK_SPACING.sm,
    padding: SK_SPACING.md,
    borderRadius: SK_RADII.md,
    borderWidth: 1,
  },
  heatBannerExtreme: {
    backgroundColor: SK_COLORS.dangerBg,
    borderColor: '#F2C0C0',
  },
  heatBannerNormal: {
    backgroundColor: SK_COLORS.warningBg,
    borderColor: '#F5DFAA',
  },
  heatIconWrap: {
    width: 38,
    height: 38,
    borderRadius: SK_RADII.sm,
    backgroundColor: SK_COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heatTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: SK_COLORS.forest,
  },
  heatSub: {
    fontSize: 12,
    color: SK_COLORS.textSecondary,
    marginTop: 2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: SK_SPACING.lg,
    marginBottom: SK_SPACING.sm,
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
    height: 230,
    marginHorizontal: SK_SPACING.lg,
    borderRadius: SK_RADII.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    ...SK_SHADOWS.sm,
  },
  map: {
    flex: 1,
  },
  filterRow: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    gap: 6,
  },
  filterPill: {
    backgroundColor: SK_COLORS.surface,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: SK_RADII.pill,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
  },
  filterPillActive: {
    backgroundColor: SK_COLORS.primary,
    borderColor: SK_COLORS.primary,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: SK_COLORS.forest,
  },
  filterTextActive: {
    color: SK_COLORS.textOnPrimary,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SK_SPACING.lg,
    paddingTop: SK_SPACING.md,
    paddingBottom: SK_SPACING.xs,
  },
  listTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: SK_COLORS.forest,
  },
  listContent: {
    padding: SK_SPACING.lg,
    paddingTop: SK_SPACING.xs,
    gap: SK_SPACING.sm,
  },
  emptyText: {
    textAlign: 'center',
    color: SK_COLORS.textSecondary,
    marginTop: 20,
    fontSize: 13,
  },
  pointCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SK_SPACING.md,
    backgroundColor: SK_COLORS.surface,
    padding: SK_SPACING.md,
    borderRadius: SK_RADII.md,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    ...SK_SHADOWS.sm,
  },
  pointIcon: {
    width: 40,
    height: 40,
    borderRadius: SK_RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointName: {
    fontSize: 14,
    fontWeight: '700',
    color: SK_COLORS.forest,
  },
  pointMeta: {
    fontSize: 12,
    color: SK_COLORS.textSecondary,
    marginTop: 2,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: SK_COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: SK_RADII.sm,
  },
  navBtnText: {
    color: SK_COLORS.textOnPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
});
