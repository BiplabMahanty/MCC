import { RefreshControl, ScrollView, StyleSheet, Text, View, Pressable, ActivityIndicator, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import React from 'react';

import ErrorState from '../../../components/common/ErrorState';
import Loader from '../../../components/common/Loader';
import colors from '../../../theme/colors';
import StudentPageHeader from '../components/StudentPageHeader';
import usePortalQuery from '../hooks/usePortalQuery';
import { createProfileImageUpload, updateStudentProfileImage } from '../services/profileApi';

function dateValue(value) {
  return value ? String(value).slice(0, 10) : '';
}

function InfoRow({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text selectable style={styles.rowValue}>{value || 'Not provided'}</Text>
    </View>
  );
}

function AvatarCircle({ name, imageUrl, onPress, uploading }) {
  return (
    <Pressable style={styles.avatarWrap} onPress={onPress} disabled={uploading}>
      <View style={styles.avatarCircle}>
        {imageUrl ? (
          <Text style={styles.avatarText}>📷</Text>
        ) : (
          <Text style={styles.avatarText}>{name?.charAt(0).toUpperCase() ?? '?'}</Text>
        )}
      </View>
      {uploading && <ActivityIndicator size="small" color={colors.dashGreen} style={styles.uploadingIndicator} />}
      <Text style={styles.avatarName}>{name}</Text>
      <Text style={styles.editHint}>Tap to change photo</Text>
    </Pressable>
  );
}

export default function StudentProfileScreen({ navigation }) {
  const query = usePortalQuery('student', 'profile');
  const profile = query.data?.data;
  const [uploading, setUploading] = React.useState(false);

  async function pickAndUploadImage() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled) return;

      const asset = result.assets[0];
      const fileName = asset.fileName || `profile-${Date.now()}.jpg`;
      const mimeType = asset.mimeType || 'image/jpeg';
      const byteSize = asset.fileSize || 0;

      setUploading(true);

      const uploadData = await createProfileImageUpload(fileName, mimeType, byteSize);
      const formData = new FormData();

      Object.entries(uploadData.data.fields).forEach(([key, value]) => {
        formData.append(key, value);
      });

      formData.append('file', {
        uri: asset.uri,
        type: mimeType,
        name: fileName,
      });

      await fetch(uploadData.data.uploadUrl, {
        method: 'POST',
        body: formData,
      });

      await updateStudentProfileImage({
        url: uploadData.data.url,
        storageKey: uploadData.data.storageKey,
        mimeType,
      });

      query.refetch();
      Alert.alert('Success', 'Profile photo updated successfully');
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to upload photo');
    } finally {
      setUploading(false);
    }
  }

  return (
    <View style={styles.root}>
      <StudentPageHeader
        title="My Profile"
        subtitle="Account and institute information"
        onBack={navigation.goBack}
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={query.refetch} />}
      >
        {query.isPending ? <Loader message="Loading profile…" /> : null}
        {query.error ? (
          <ErrorState message={query.error.message} onRetry={query.refetch} retrying={query.isFetching} />
        ) : null}

        {profile ? (
          <>
            <AvatarCircle name={profile.name} imageUrl={profile.studentProfile?.profileImage?.url} onPress={pickAndUploadImage} uploading={uploading} />
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Personal Info</Text>
              <InfoRow label="Name" value={profile.name} />
              <InfoRow label="Email" value={profile.email} />
              <InfoRow label="Phone" value={profile.phone} />
              <InfoRow label="Date of Birth" value={dateValue(profile.dateOfBirth)} />
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Academic Info</Text>
              <InfoRow label="Student Code" value={profile.studentCode} />
              <InfoRow label="Batch" value={profile.batchId?.name} />
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Guardian Info</Text>
              <InfoRow label="Guardian Name" value={profile.guardianName} />
              <InfoRow label="Guardian Phone" value={profile.guardianPhone} />
            </View>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.dashBg },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 14, paddingBottom: 36 },

  avatarWrap: { alignItems: 'center', paddingVertical: 10, gap: 10 },
  avatarCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: colors.dashGreen,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 30, fontWeight: '900' },
  avatarName: { fontSize: 18, fontWeight: '800', color: colors.dashText },
  editHint: { fontSize: 12, color: colors.dashSubText, fontStyle: 'italic' },
  uploadingIndicator: { position: 'absolute', bottom: 0, right: 0 },

  card: {
    backgroundColor: colors.dashCard,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.dashBorder,
    padding: 14,
    gap: 2,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  cardTitle: { fontSize: 13, fontWeight: '800', color: colors.dashGreen, marginBottom: 6 },

  row: { borderBottomColor: colors.dashBorder, borderBottomWidth: 1, paddingVertical: 11, gap: 3 },
  rowLabel: { fontSize: 11, fontWeight: '700', color: colors.dashSubText },
  rowValue: { fontSize: 15, fontWeight: '600', color: colors.dashText },
});
