/* global __dirname */
const fs = require('node:fs');
const path = require('node:path');
module.exports = ({ config }) => {
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON || './google-services.json';
  const configured = fs.existsSync(path.resolve(__dirname, googleServicesFile));
  return {
    ...config,
    android: { ...config.android, permissions: [...(config.android?.permissions || []), 'android.permission.POST_NOTIFICATIONS'], ...(configured ? { googleServicesFile } : {}) },
    plugins: [...(config.plugins || []), '@react-native-community/datetimepicker', ...(configured ? ['@react-native-firebase/app', './plugins/withNotificationIcon', '@react-native-firebase/messaging'] : [])],
  };
};
