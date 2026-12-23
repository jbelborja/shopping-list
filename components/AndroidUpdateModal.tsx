import React, { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, Text, View, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from '@/lib/i18n';
import {
  AppUpdateInfo,
  checkForAndroidUpdate,
  downloadAndInstallUpdate,
  openApkInBrowser,
} from '@/lib/appUpdate';

export function AndroidUpdateModal() {
  const { t } = useTranslation();
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [visible, setVisible] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    let cancelled = false;
    checkForAndroidUpdate().then((info) => {
      if (!cancelled && info) {
        setUpdateInfo(info);
        setVisible(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  if (Platform.OS !== 'android' || !updateInfo) return null;

  const handleUpdate = async () => {
    setError(null);
    setDownloading(true);
    setProgress(0);
    try {
      await downloadAndInstallUpdate(updateInfo.apkUrl, setProgress);
      setVisible(false);
    } catch (e) {
      console.error('Failed to download/install update', e);
      setError(t('update.downloadError'));
    } finally {
      setDownloading(false);
    }
  };

  const handleOpenBrowser = async () => {
    try {
      await openApkInBrowser(updateInfo.apkUrl);
      setVisible(false);
    } catch (e) {
      console.error('Failed to open APK URL in browser', e);
    }
  };

  const percent = Math.round(progress * 100);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {
        if (!downloading) setVisible(false);
      }}
    >
      <View className="flex-1 bg-black/80 items-center justify-center p-4">
        <View className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-md shadow-2xl shadow-black/50">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center">
              <View className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/30 items-center justify-center mr-3">
                <Ionicons name="cloud-download-outline" size={20} color="#818CF8" />
              </View>
              <Text className="text-white text-lg font-bold">{t('update.title')}</Text>
            </View>
            {!downloading && (
              <Pressable
                onPress={() => setVisible(false)}
                className="p-1 rounded-lg"
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
              >
                <Ionicons name="close" size={22} color="#94A3B8" />
              </Pressable>
            )}
          </View>

          <Text className="text-slate-300 text-sm leading-5 mb-4">
            {t('update.message', { version: updateInfo.version })}
          </Text>

          {downloading && (
            <View className="mb-4">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-xs font-medium text-indigo-300">
                  {percent >= 100
                    ? t('update.installing')
                    : t('update.downloading', { percent })}
                </Text>
                <ActivityIndicator size="small" color="#818CF8" />
              </View>
              <View className="h-2 bg-slate-800 rounded-full overflow-hidden">
                <View
                  className="h-full bg-indigo-500 rounded-full"
                  style={{ width: `${percent}%` }}
                />
              </View>
            </View>
          )}

          {error && (
            <View className="mb-4 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30">
              <Text className="text-rose-300 text-xs leading-4">{error}</Text>
            </View>
          )}

          <View className="flex-row justify-end gap-2">
            {!downloading && (
              <Pressable
                onPress={() => setVisible(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 active:bg-slate-700"
              >
                <Text className="text-slate-300 text-sm font-semibold">{t('update.later')}</Text>
              </Pressable>
            )}

            {error && !downloading && (
              <Pressable
                onPress={handleOpenBrowser}
                className="px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 active:bg-slate-700"
              >
                <Text className="text-indigo-300 text-sm font-semibold">
                  {t('update.openInBrowser')}
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={handleUpdate}
              disabled={downloading}
              className={`px-4 py-2.5 rounded-xl ${
                downloading ? 'bg-indigo-600/50' : 'bg-indigo-600 active:bg-indigo-500'
              }`}
            >
              <Text className="text-white text-sm font-semibold">
                {error ? t('update.retry') : t('update.updateNow')}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
