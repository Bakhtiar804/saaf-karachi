import React, { useEffect, useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getApiBaseUrl, setApiBaseUrl } from '../services/api';
import { SK_COLORS, SK_RADII, SK_SPACING } from '../theme/tokens';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSaved?: (newUrl: string) => void;
}

export function ServerSettingsModal({ visible, onClose, onSaved }: Props) {
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      getApiBaseUrl().then(setUrl);
      setStatus(null);
    }
  }, [visible]);

  const handleSave = async () => {
    if (!url.trim().startsWith('http')) {
      setStatus('URL must start with http:// or https://');
      return;
    }
    const saved = await setApiBaseUrl(url);
    setStatus('Saved! Testing connection...');
    try {
      const res = await fetch(`${saved}/api/heat-points`);
      if (res.ok) {
        setStatus('Connected to Next.js backend!');
        onSaved?.(saved);
        setTimeout(onClose, 600);
      } else {
        setStatus(`Saved, but server returned HTTP ${res.status}`);
        onSaved?.(saved);
      }
    } catch {
      setStatus('Saved, but server is unreachable from phone. Check Wi-Fi & IP.');
      onSaved?.(saved);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>Backend API Server URL</Text>
            <TouchableOpacity onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={SK_COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
          <Text style={styles.hint}>
            For Expo Go on your phone, enter your PC&apos;s local IP running Next.js (e.g.
            http://192.168.1.15:3000) or your deployed Vercel URL.
          </Text>
          <TextInput
            value={url}
            onChangeText={setUrl}
            placeholder="http://192.168.1.100:3000"
            placeholderTextColor={SK_COLORS.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            style={styles.input}
          />
          {status ? <Text style={styles.status}>{status}</Text> : null}
          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Close</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveText}>Save & Test</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 63, 48, 0.45)',
    justifyContent: 'center',
    padding: SK_SPACING.xl,
  },
  card: {
    backgroundColor: SK_COLORS.surface,
    borderRadius: SK_RADII.lg,
    padding: SK_SPACING.xl,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SK_SPACING.sm,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: SK_COLORS.forest,
  },
  hint: {
    fontSize: 13,
    color: SK_COLORS.textSecondary,
    lineHeight: 18,
    marginBottom: SK_SPACING.md,
  },
  input: {
    backgroundColor: SK_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: SK_COLORS.border,
    borderRadius: SK_RADII.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: SK_COLORS.text,
  },
  status: {
    marginTop: SK_SPACING.sm,
    fontSize: 13,
    fontWeight: '600',
    color: SK_COLORS.primary,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: SK_SPACING.sm,
    marginTop: SK_SPACING.lg,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: SK_RADII.md,
    backgroundColor: SK_COLORS.mint,
  },
  cancelText: {
    color: SK_COLORS.primary,
    fontWeight: '600',
  },
  saveBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: SK_RADII.md,
    backgroundColor: SK_COLORS.primary,
  },
  saveText: {
    color: SK_COLORS.textOnPrimary,
    fontWeight: '700',
  },
});
