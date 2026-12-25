import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { reportPile } from '../services/api';
import { SK_COLORS, SK_RADII, SK_SHADOWS, SK_SPACING } from '../theme/tokens';
import { GarbagePile, KARACHI_DISTRICTS } from '../types/saaf';
import { detectKarachiDistrict, reverseGeocodeCoords } from '../utils/geo';

interface Props {
  userName: string;
  defaultDistrict: string;
  onReported?: (pile: GarbagePile) => void;
}

export function ReportPileScreen({
  userName,
  defaultDistrict,
  onReported,
}: Props) {
  const [title, setTitle] = useState('');
  const [district, setDistrict] = useState(defaultDistrict);
  const [detectedAddress, setDetectedAddress] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [aiResult, setAiResult] = useState<GarbagePile | null>(null);

  const detectLocation = async () => {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') {
      Alert.alert('GPS Needed', 'Please allow location access to tag garbage coordinates.');
      return;
    }
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    const lat = pos.coords.latitude;
    const lng = pos.coords.longitude;
    setCoords({ lat, lng });
    const geo = await reverseGeocodeCoords(lat, lng);
    setDistrict(geo.district || detectKarachiDistrict(lat, lng));
    setDetectedAddress(geo.address);
  };

  useEffect(() => {
    detectLocation().catch(() => {});
  }, []);

  const capturePhoto = async (useGallery = false) => {
    if (!useGallery) {
      const camPerm = await ImagePicker.requestCameraPermissionsAsync();
      if (camPerm.status !== 'granted') {
        Alert.alert('Camera Permission', 'Camera access is needed to photograph garbage piles.');
        return;
      }
    }

    const result = useGallery
      ? await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.6,
          base64: true,
        })
      : await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.6,
          base64: true,
        });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setPhotoUri(asset.uri);
      setPhotoBase64(
        asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : null
      );
      setAiResult(null);
      if (!coords) {
        detectLocation().catch(() => {});
      }
    }
  };

  const handleSubmit = async () => {
    if (!photoBase64) {
      Alert.alert('Photo Required', 'Please take a photo of the garbage pile first.');
      return;
    }
    const lat = coords?.lat ?? 24.8607;
    const lng = coords?.lng ?? 67.0011;

    setSubmitting(true);
    try {
      const pile = await reportPile({
        title: title.trim() || `Garbage Pile in ${district}`,
        district,
        lat,
        lng,
        photoBase64,
        reportedBy: userName,
      });
      setAiResult(pile);
      setTitle('');
      onReported?.(pile);
    } catch (e: unknown) {
      Alert.alert(
        'Upload Failed',
        e instanceof Error ? e.message : 'Could not submit report to backend.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.heading}>Report Garbage Pile</Text>
      <Text style={styles.sub}>
        Capture a photo. GPS + District are auto-detected, and Gemini AI estimates
        recyclable value.
      </Text>

      {/* Camera Card */}
      <View style={styles.card}>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={styles.preview} />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="camera-outline" size={44} color={SK_COLORS.primary} />
            <Text style={styles.placeholderText}>No photo captured yet</Text>
          </View>
        )}

        <View style={styles.camBtnRow}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => capturePhoto(false)}
          >
            <Ionicons name="camera" size={18} color={SK_COLORS.textOnPrimary} />
            <Text style={styles.primaryBtnText}>Take Photo</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => capturePhoto(true)}
          >
            <Ionicons name="images-outline" size={18} color={SK_COLORS.primary} />
            <Text style={styles.secondaryBtnText}>Gallery</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* GPS + District Card */}
      <View style={styles.card}>
        <View style={styles.gpsHeader}>
          <View style={styles.gpsLeft}>
            <Ionicons name="location" size={18} color={SK_COLORS.primary} />
            <View>
              <Text style={styles.gpsTitle}>
                {coords
                  ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`
                  : 'Detecting GPS...'}
              </Text>
              {detectedAddress ? (
                <Text style={{ fontSize: 11, color: SK_COLORS.textSecondary }}>
                  {detectedAddress}
                </Text>
              ) : null}
            </View>
          </View>
          <TouchableOpacity onPress={detectLocation}>
            <Text style={styles.refreshLink}>Refresh GPS</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Detected District</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {KARACHI_DISTRICTS.map((d) => {
            const active = d === district;
            return (
              <TouchableOpacity
                key={d}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setDistrict(d)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {d}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Text style={[styles.label, { marginTop: SK_SPACING.md }]}>
          Location Landmark (Optional)
        </Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Near Empress Market Gate 2"
          placeholderTextColor={SK_COLORS.textMuted}
          style={styles.input}
        />

        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.65 }]}
          disabled={submitting}
          onPress={handleSubmit}
        >
          {submitting ? (
            <ActivityIndicator color={SK_COLORS.textOnPrimary} />
          ) : (
            <>
              <Ionicons name="sparkles" size={18} color={SK_COLORS.textOnPrimary} />
              <Text style={styles.submitBtnText}>Submit &amp; Run Gemini AI Scan</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Gemini AI Response Card */}
      {aiResult ? (
        <View style={styles.aiCard}>
          <View style={styles.aiHeader}>
            <Ionicons name="checkmark-circle" size={22} color={SK_COLORS.success} />
            <Text style={styles.aiTitle}>Gemini AI Scan Complete</Text>
          </View>
          <Text style={styles.aiSummary}>{aiResult.aiSummary}</Text>
          <View style={styles.aiTags}>
            {aiResult.recyclables.map((item) => (
              <View key={item} style={styles.aiTag}>
                <Text style={styles.aiTagText}>{item}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.aiMeta}>
            Reported in {aiResult.district} • Status: {aiResult.status}
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: SK_COLORS.background,
  },
  content: {
    padding: SK_SPACING.lg,
    paddingBottom: 32,
    gap: SK_SPACING.md,
  },
  heading: {
    fontSize: 22,
    fontWeight: '800',
    color: SK_COLORS.forest,
  },
  sub: {
    fontSize: 13,
    color: SK_COLORS.textSecondary,
    lineHeight: 19,
  },
  card: {
    backgroundColor: SK_COLORS.surface,
    borderRadius: SK_RADII.lg,
    padding: SK_SPACING.lg,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    ...SK_SHADOWS.sm,
  },
  preview: {
    width: '100%',
    height: 200,
    borderRadius: SK_RADII.md,
    marginBottom: SK_SPACING.md,
  },
  placeholder: {
    height: 160,
    borderRadius: SK_RADII.md,
    backgroundColor: SK_COLORS.mintLight,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: SK_COLORS.borderHover,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SK_SPACING.md,
  },
  placeholderText: {
    marginTop: 8,
    color: SK_COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  camBtnRow: {
    flexDirection: 'row',
    gap: SK_SPACING.sm,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: SK_COLORS.primary,
    paddingVertical: 12,
    borderRadius: SK_RADII.md,
  },
  primaryBtnText: {
    color: SK_COLORS.textOnPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: SK_COLORS.mint,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: SK_RADII.md,
  },
  secondaryBtnText: {
    color: SK_COLORS.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  gpsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SK_SPACING.md,
  },
  gpsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gpsTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: SK_COLORS.forest,
  },
  refreshLink: {
    fontSize: 12,
    fontWeight: '700',
    color: SK_COLORS.primary,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: SK_COLORS.textSecondary,
    marginBottom: 6,
  },
  chipRow: {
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
  input: {
    backgroundColor: SK_COLORS.surfaceMuted,
    borderRadius: SK_RADII.md,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: SK_COLORS.text,
  },
  submitBtn: {
    marginTop: SK_SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: SK_COLORS.primary,
    paddingVertical: 14,
    borderRadius: SK_RADII.md,
  },
  submitBtnText: {
    color: SK_COLORS.textOnPrimary,
    fontWeight: '700',
    fontSize: 15,
  },
  aiCard: {
    backgroundColor: SK_COLORS.mint,
    borderRadius: SK_RADII.lg,
    padding: SK_SPACING.lg,
    borderWidth: 1,
    borderColor: SK_COLORS.borderHover,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  aiTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: SK_COLORS.forest,
  },
  aiSummary: {
    fontSize: 15,
    fontWeight: '700',
    color: SK_COLORS.primaryActive,
    marginBottom: SK_SPACING.sm,
  },
  aiTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: SK_SPACING.sm,
  },
  aiTag: {
    backgroundColor: SK_COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: SK_RADII.pill,
  },
  aiTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: SK_COLORS.primary,
  },
  aiMeta: {
    fontSize: 12,
    color: SK_COLORS.textSecondary,
  },
});
