const { withGradleProperties } = require('@expo/config-plugins');

module.exports = function withAndroidCompatibility(config) {
  return withGradleProperties(config, (modConfig) => {
    const properties = modConfig.modResults;

    const setProperty = (key, value) => {
      const existing = properties.find((item) => item.type === 'property' && item.key === key);

      if (existing) {
        existing.value = value;
      } else {
        properties.push({ type: 'property', key, value });
      }
    };

    // Include 32-bit ARM devices as well as current 64-bit devices.
    setProperty('reactNativeArchitectures', 'armeabi-v7a,arm64-v8a');
    // Keep the traditional window layout on older Android versions.
    setProperty('edgeToEdgeEnabled', 'false');

    return modConfig;
  });
};
