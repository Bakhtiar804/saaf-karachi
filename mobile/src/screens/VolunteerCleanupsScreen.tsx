import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { fetchPiles, updatePileStatus } from '../services/api';
import { SK_COLORS, SK_RADII, SK_SHADOWS, SK_SPACING } from '../theme/tokens';
import { GarbagePile, PileStatus } from '../types/saaf';

interface Props {
  userName: string;
  civicPoints: number;
  onPointsEarned: (pts: number) => void;
  refreshTrigger: number;
}

export function VolunteerCleanupsScreen({
  userName,
  civicPoints,
  onPointsEarned,
  refreshTrigger,
}: Props) {
  const [piles, setPiles] = useState<GarbagePile[]>([]);
  const [filter, setFilter] = useState<'ALL' | PileStatus>('ALL');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadPiles = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchPiles();
      setPiles(data);
    } catch (e: unknown) {
      Alert.alert(
        'Sync Error',
        e instanceof Error ? e.message : 'Unable to fetch reported piles.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPiles();
  }, [loadPiles, refreshTrigger]);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return piles;
    return piles.filter((p) => p.status === filter);
  }, [piles, filter]);

  const handleClaim = async (pile: GarbagePile) => {
    setBusyId(pile.id);
    try {
      const res = await updatePileStatus(pile.id, {
        action: 'CLAIM',
        volunteerName: userName,
      });
      setPiles((prev) => prev.map((p) => (p.id === pile.id ? res.pile : p)));
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to claim pile');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkDone = async (pile: GarbagePile) => {
    const camPerm = await ImagePicker.requestCameraPermissionsAsync();
    if (camPerm.status !== 'granted') {
      Alert.alert('Camera Needed', 'Please allow camera to capture the after-cleanup photo.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.6,
      base64: true,
    });
    if (result.canceled || !result.assets[0]?.base64) return;

    setBusyId(pile.id);
    try {
      const res = await updatePileStatus(pile.id, {
        action: 'DONE',
        volunteerName: userName,
        afterPhotoBase64: `data:image/jpeg;base64,${result.assets[0].base64}`,
      });
      setPiles((prev) => prev.map((p) => (p.id === pile.id ? res.pile : p)));
      onPointsEarned(res.pointsAwarded || 50);
      Alert.alert(
        'Shabash! Clean-Up Verified',
        `You earned +${res.pointsAwarded || 50} Civic Points!`
      );
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to mark done');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.pointsBanner}>
        <View>
          <Text style={styles.pointsLabel}>Volunteer Civic Score</Text>
          <Text style={styles.pointsValue}>{civicPoints} pts</Text>
        </View>
        <View style={styles.badge}>
          <Ionicons name="ribbon" size={18} color={SK_COLORS.primary} />
          <Text style={styles.badgeText}>{userName}</Text>
        </View>
      </View>

      <View style={styles.filterRow}>
        {(['ALL', 'OPEN', 'CLAIMED', 'CLEANED'] as const).map((st) => {
          const active = filter === st;
          return (
            <TouchableOpacity
              key={st}
              style={[styles.pill, active && styles.pillActive]}
              onPress={() => setFilter(st)}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>
                {st}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadPiles} />
        }
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          !loading ? (
            <Text style={styles.empty}>No garbage piles in this filter.</Text>
          ) : undefined
        }
        renderItem={({ item }) => {
          const isBusy = busyId === item.id;
          const badgeStyle =
            item.status === 'CLEANED'
              ? { bg: SK_COLORS.successBg, fg: SK_COLORS.success }
              : item.status === 'CLAIMED'
              ? { bg: SK_COLORS.warningBg, fg: SK_COLORS.warning }
              : { bg: SK_COLORS.dangerBg, fg: SK_COLORS.danger };

          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                {item.photoUrl ? (
                  <Image source={{ uri: item.photoUrl }} style={styles.thumb} />
                ) : (
                  <View style={[styles.thumb, styles.thumbFallback]}>
                    <Ionicons name="trash" size={22} color={SK_COLORS.textMuted} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <View style={styles.titleRow}>
                    <Text style={styles.title} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <View style={[styles.statusBadge, { backgroundColor: badgeStyle.bg }]}>
                      <Text style={[styles.statusText, { color: badgeStyle.fg }]}>
                        {item.status}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.meta}>{item.district}</Text>
                  <Text style={styles.aiLine} numberOfLines={2}>
                    {item.aiSummary}
                  </Text>
                </View>
              </View>

              {item.status === 'OPEN' ? (
                <TouchableOpacity
                  style={styles.claimBtn}
                  disabled={isBusy}
                  onPress={() => handleClaim(item)}
                >
                  {isBusy ? (
                    <ActivityIndicator size="small" color={SK_COLORS.primary} />
                  ) : (
                    <>
                      <Ionicons name="hand-left" size={16} color={SK_COLORS.primary} />
                      <Text style={styles.claimText}>Claim Clean-Up</Text>
                    </>
                  )}
                </TouchableOpacity>
              ) : item.status === 'CLAIMED' ? (
                <TouchableOpacity
                  style={styles.doneBtn}
                  disabled={isBusy}
                  onPress={() => handleMarkDone(item)}
                >
                  {isBusy ? (
                    <ActivityIndicator size="small" color={SK_COLORS.textOnPrimary} />
                  ) : (
                    <>
                      <Ionicons name="camera" size={16} color={SK_COLORS.textOnPrimary} />
                      <Text style={styles.doneText}>
                        Upload After Photo &amp; Mark Done
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              ) : (
                <View style={styles.cleanedBar}>
                  <Ionicons name="checkmark-done" size={16} color={SK_COLORS.success} />
                  <Text style={styles.cleanedText}>
                    Cleaned by {item.claimedBy || 'Volunteer'} (+{item.civicPointsAwarded} pts)
                  </Text>
                </View>
              )}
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
  pointsBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: SK_COLORS.forest,
    marginHorizontal: SK_SPACING.lg,
    marginTop: SK_SPACING.sm,
    padding: SK_SPACING.lg,
    borderRadius: SK_RADII.lg,
  },
  pointsLabel: {
    color: SK_COLORS.mint,
    fontSize: 12,
    fontWeight: '600',
  },
  pointsValue: {
    color: SK_COLORS.textOnDark,
    fontSize: 24,
    fontWeight: '800',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: SK_COLORS.mint,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: SK_RADII.pill,
  },
  badgeText: {
    color: SK_COLORS.primary,
    fontWeight: '700',
    fontSize: 12,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: SK_SPACING.lg,
    paddingVertical: SK_SPACING.md,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: SK_RADII.pill,
    backgroundColor: SK_COLORS.surface,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
  },
  pillActive: {
    backgroundColor: SK_COLORS.primary,
    borderColor: SK_COLORS.primary,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
    color: SK_COLORS.textSecondary,
  },
  pillTextActive: {
    color: SK_COLORS.textOnPrimary,
  },
  list: {
    paddingHorizontal: SK_SPACING.lg,
    paddingBottom: 24,
    gap: SK_SPACING.md,
  },
  empty: {
    textAlign: 'center',
    color: SK_COLORS.textSecondary,
    marginTop: 24,
  },
  card: {
    backgroundColor: SK_COLORS.surface,
    borderRadius: SK_RADII.lg,
    padding: SK_SPACING.md,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    gap: SK_SPACING.md,
    ...SK_SHADOWS.sm,
  },
  cardTop: {
    flexDirection: 'row',
    gap: SK_SPACING.md,
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: SK_RADII.md,
    backgroundColor: SK_COLORS.surfaceMuted,
  },
  thumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: SK_COLORS.forest,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: SK_RADII.pill,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  meta: {
    fontSize: 12,
    color: SK_COLORS.textSecondary,
    marginTop: 2,
  },
  aiLine: {
    fontSize: 12,
    color: SK_COLORS.primary,
    fontWeight: '600',
    marginTop: 4,
  },
  claimBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: SK_COLORS.mint,
    paddingVertical: 11,
    borderRadius: SK_RADII.md,
  },
  claimText: {
    color: SK_COLORS.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  doneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: SK_COLORS.primary,
    paddingVertical: 11,
    borderRadius: SK_RADII.md,
  },
  doneText: {
    color: SK_COLORS.textOnPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  cleanedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: SK_COLORS.successBg,
    paddingVertical: 9,
    borderRadius: SK_RADII.md,
  },
  cleanedText: {
    color: SK_COLORS.success,
    fontWeight: '700',
    fontSize: 12,
  },
});
