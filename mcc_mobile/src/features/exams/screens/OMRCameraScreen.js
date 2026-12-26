import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import Screen from '../../../components/common/Screen';
import colors from '../../../theme/colors';

export default function OMRCameraScreen({ navigation, route }) {
  const { examId, examName } = route.params;
  const [isPicking, setIsPicking] = useState(false);

  async function selectImage(source) {
    if (isPicking) return;

    setIsPicking(true);
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            'Camera permission required',
            'Allow camera access to photograph your OMR sheet.',
          );
          return;
        }
      }

      const options = {
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
      };
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options);

      const imageUri = result.assets?.[0]?.uri;
      if (!result.canceled && imageUri) {
        navigation.navigate('OMRPreview', { examId, examName, imageUri });
      }
    } catch (error) {
      Alert.alert(
        'Error',
        source === 'camera'
          ? 'Failed to capture image'
          : 'Failed to pick image',
      );
    } finally {
      setIsPicking(false);
    }
  }

  return (
    <Screen>
      <View style={styles.content}>
        <Text style={styles.title}>Scan OMR sheet</Text>
        <Text style={styles.examName}>{examName}</Text>
        <Text style={styles.instructions}>
          Place the entire sheet on a flat surface with good lighting. Keep all
          four corners visible and avoid shadows.
        </Text>
        <Pressable
          style={[styles.button, isPicking && styles.disabled]}
          onPress={() => selectImage('camera')}
          disabled={isPicking}
        >
          <Text style={styles.buttonText}>Take photo</Text>
        </Pressable>
        <Pressable
          style={[styles.galleryButton, isPicking && styles.disabled]}
          onPress={() => selectImage('gallery')}
          disabled={isPicking}
        >
          <Text style={styles.galleryButtonText}>Choose from gallery</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: 'center', gap: 16 },
  title: {
    color: colors.black,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  examName: { color: colors.mutedText, fontSize: 15, textAlign: 'center' },
  instructions: {
    color: colors.mutedText,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginVertical: 12,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
  },
  buttonText: { color: colors.white, fontSize: 15, fontWeight: '800' },
  galleryButton: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 15,
    alignItems: 'center',
  },
  galleryButtonText: { color: colors.black, fontSize: 15, fontWeight: '800' },
  disabled: { opacity: 0.5 },
});
