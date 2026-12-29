import { useRef, useState } from 'react';
import { Alert, Linking, Switch, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { uploadQuestionImage } from '../../questions/services/questionsApi';
import { errorMessage } from '../utils';
import { Message, SecondaryButton, styles } from './AiUi';

export default function AiPhotoPicker({
  onUploaded,
  disabled = false,
  onBusyChange,
}) {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [crop, setCrop] = useState(false);
  const [error, setError] = useState('');
  async function pick(camera) {
    if (lock.current || disabled) return;
    lock.current = true;
    setBusy(true);
    onBusyChange?.(true);
    setError('');
    try {
      if (camera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            'Camera permission needed',
            'Allow camera access to photograph question pages, or choose a photo from your gallery.',
            [
              { text: 'Close', style: 'cancel' },
              ...(!permission.canAskAgain
                ? [
                    {
                      text: 'Open settings',
                      onPress: () => Linking.openSettings(),
                    },
                  ]
                : []),
            ],
          );
          return;
        }
      }
      const options = {
        mediaTypes: ['images'],
        allowsEditing: crop,
        quality: 1,
      };
      const result = camera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      if (asset.width * asset.height > 40000000)
        throw new Error(
          'Use a photo under 40 megapixels or a smaller page section.',
        );
      if (
        asset.mimeType &&
        !['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(
          asset.mimeType,
        )
      )
        throw new Error(
          'Use a JPEG, PNG or WebP image. Convert HEIC photos before uploading.',
        );
      const image = await uploadQuestionImage(asset, 'admin');
      await onUploaded(image);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      lock.current = false;
      setBusy(false);
      onBusyChange?.(false);
    }
  }
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.row}>
        <Switch
          value={crop}
          disabled={busy || disabled}
          onValueChange={setCrop}
        />
        <Text style={styles.text}>Crop in photo picker</Text>
      </View>
      <Text style={styles.hint}>
        Keep cropping off to preserve a whole page. With cropping on, use your
        phone’s crop controls and check that no questions are cut off. Prepared
        images must be 5 MB or smaller.
      </Text>
      <View style={styles.row}>
        <SecondaryButton
          label="Take photo"
          disabled={busy || disabled}
          onPress={() => pick(true)}
        />
        <SecondaryButton
          label="Choose photo"
          disabled={busy || disabled}
          onPress={() => pick(false)}
        />
      </View>
      {busy && (
        <Text accessibilityLiveRegion="polite" style={styles.hint}>
          Preparing / uploading image…
        </Text>
      )}
      <Message error>{error}</Message>
    </View>
  );
}
