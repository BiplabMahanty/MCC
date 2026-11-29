import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

import AppButton from '../../../components/common/AppButton';
import Screen from '../../../components/common/Screen';
import colors from '../../../theme/colors';

export default function SessionRestoreErrorScreen({ onRetry, message }) {
  return (
    <Screen>
      <StatusBar style="dark" />
      <View style={styles.container}>
        <Text style={styles.title}>Could not restore your session</Text>
        <Text style={styles.message}>{message}</Text>
        <AppButton label="Try again" onPress={onRetry} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 18, justifyContent: 'center' },
  title: { color: colors.black, fontSize: 25, fontWeight: '900' },
  message: { color: colors.mutedText, fontSize: 15, lineHeight: 22 },
});
