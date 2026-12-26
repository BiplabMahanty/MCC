import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as FileSystem from 'expo-file-system';

import Screen from '../../../components/common/Screen';
import colors from '../../../theme/colors';
import { useSubmitOMR } from '../hooks/useOMR';

export default function OMRPreviewScreen({ navigation, route }) {
  const { examId, examName, imageUri } = route.params;
  const [imageBase64, setImageBase64] = useState(null);
  const [isProcessing, setIsProcessing] = useState(true);
  const submitMutation = useSubmitOMR();

  useEffect(() => {
    async function loadImage() {
      try {
        const base64 = await FileSystem.readAsStringAsync(imageUri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        setImageBase64(base64);
      } catch (error) {
        Alert.alert('Error', 'Failed to load image');
        navigation.goBack();
      } finally {
        setIsProcessing(false);
      }
    }

    loadImage();
  }, [imageUri, navigation]);

  async function handleSubmit() {
    if (!imageBase64) return;

    try {
      await submitMutation.mutateAsync({
        examId,
        imageBase64,
      });

      Alert.alert('Success', 'OMR sheet submitted successfully', [
        {
          text: 'View Result',
          onPress: () => {
            navigation.replace('StudentExamResult', { examId });
          },
        },
      ]);
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to submit OMR sheet');
    }
  }

  if (isProcessing) {
    return (
      <Screen>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading image...</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()}>
            <Text style={styles.backBtn}>← Back</Text>
          </Pressable>
          <Text style={styles.title}>{examName}</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Image preview */}
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: imageUri }}
            style={styles.image}
            resizeMode="contain"
          />
        </View>

        {/* Info */}
        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>Ready to submit?</Text>
          <Text style={styles.infoText}>
            Your OMR sheet will be processed and results will be calculated automatically.
          </Text>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Pressable
            style={styles.retakeBtn}
            onPress={() => navigation.goBack()}
            disabled={submitMutation.isPending}
          >
            <Text style={styles.retakeBtnText}>Retake Photo</Text>
          </Pressable>

          <Pressable
            style={[
              styles.submitBtn,
              submitMutation.isPending && styles.submitBtnDisabled,
            ]}
            onPress={handleSubmit}
            disabled={submitMutation.isPending}
          >
            {submitMutation.isPending ? (
              <ActivityIndicator color={colors.white} size="small" />
            ) : (
              <Text style={styles.submitBtnText}>Submit OMR Sheet</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16, paddingBottom: 32 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
  },
  backBtn: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  title: {
    color: colors.black,
    fontSize: 16,
    fontWeight: '800',
    flex: 1,
    textAlign: 'center',
  },
  imageContainer: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    aspectRatio: 8.5 / 11,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  infoBox: {
    backgroundColor: '#F0F9FF',
    borderColor: '#0EA5E9',
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    padding: 14,
  },
  infoTitle: {
    color: '#0369A1',
    fontSize: 14,
    fontWeight: '800',
  },
  infoText: {
    color: '#0369A1',
    fontSize: 13,
    lineHeight: 18,
  },
  actions: {
    gap: 10,
  },
  retakeBtn: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  retakeBtnText: {
    color: colors.black,
    fontSize: 14,
    fontWeight: '800',
  },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: colors.mutedText,
    fontSize: 14,
  },
});
