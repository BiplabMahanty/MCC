import { messaging } from './src/features/notifications/messaging';
import { registerRootComponent } from 'expo';

import App from './App';
const notificationMessaging = messaging();
if (notificationMessaging) require('@react-native-firebase/messaging').setBackgroundMessageHandler(notificationMessaging, async () => {});

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
