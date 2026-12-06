import { StatusBar } from 'expo-status-bar';
import { RefreshControl, ScrollView, StyleSheet, View, Pressable, ActivityIndicator, Alert, Text } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import React from 'react';

import ErrorState from '../../../components/common/ErrorState';
import Loader from '../../../components/common/Loader';
import Screen from '../../../components/common/Screen';
import InfoRow from '../components/InfoRow';
import PortalHeader from '../components/PortalHeader';
import usePortalQuery from '../hooks/usePortalQuery';
import { createProfileImageUpload, updateTeacherProfileImage } from '../services/profileApi';

function dateValue(value) {
  return value ? String(value).slice(0, 10) : '';
}

export default function PortalProfileScreen({ navigation, route }) {
  const { role } = route.params;
  const query = usePortalQuery(role, 'profile');
  const profile = query.data?.data;
  const isTeacher = role === 'teacher';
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

      await updateTeacherProfileImage({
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

  if (query.isPending) {
    return (
      <Screen>
        <Loader message="Loading profile..." />
      </Screen>
    );
  }

  if (query.error) {
    return (
      <Screen>
        <ErrorState
          message={query.error.message}
          onRetry={query.refetch}
          retrying={query.isFetching}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={query.refetch} />}>
        <PortalHeader
          onBack={navigation.goBack}
          subtitle="Account and institute profile information"
          title="My profile"
        />
        <Pressable style={styles.avatarContainer} onPress={pickAndUploadImage} disabled={uploading}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitial}>{profile?.name?.charAt(0).toUpperCase() ?? '?'}</Text>
          </View>
          {uploading && <ActivityIndicator size="small" color="#4CAF50" style={styles.uploadingIndicator} />}
        </Pressable>
        <View style={styles.card}>
          <InfoRow label="Name" value={profile.name} />
          <InfoRow label="Email" value={profile.email} />
          <InfoRow label="Phone" value={profile.phone} />
          {isTeacher ? (
            <>
              <InfoRow label="Employee code" value={profile.employeeCode} />
              <InfoRow label="Qualification" value={profile.qualification} />
              <InfoRow
                label="Experience"
                value={`${profile.experienceYears || 0} years`}
              />
            </>
          ) : (
            <>
              <InfoRow label="Student code" value={profile.studentCode} />
              <InfoRow label="Batch" value={profile.batchId?.name} />
              <InfoRow
                label="Date of birth"
                value={dateValue(profile.dateOfBirth)}
              />
              <InfoRow label="Guardian" value={profile.guardianName} />
              <InfoRow label="Guardian phone" value={profile.guardianPhone} />
            </>
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, paddingBottom: 24 },
  card: { gap: 2 },
  avatarContainer: { alignItems: 'center', paddingVertical: 10, gap: 10 },
  avatarCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontSize: 30, fontWeight: '900', color: '#4CAF50' },
  uploadingIndicator: { position: 'absolute', bottom: 0, right: 0 },
});
