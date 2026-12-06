import * as ImagePicker from 'expo-image-picker';

export async function pickImage() {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      return {
        uri: asset.uri,
        name: asset.fileName || `image_${Date.now()}.jpg`,
        type: asset.type || 'image/jpeg',
        size: asset.fileSize || 0,
      };
    }
    return null;
  } catch (error) {
    console.error('Image picker error:', error);
    throw error;
  }
}

export async function pickDocument(type = 'application/pdf') {
  try {
    // Load lazily so screens that do not use PDF picking can still open when
    // an existing dev client has not yet been rebuilt with this native module.
    const DocumentPicker = await import('expo-document-picker');
    const result = await DocumentPicker.getDocumentAsync({
      type,
      copyToCacheDirectory: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      return {
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType || 'application/octet-stream',
        size: asset.size || 0,
      };
    }
    return null;
  } catch (error) {
    console.error('Document picker error:', error);
    throw error;
  }
}

export async function uploadFile(file, uploadUrl, fields) {
  try {
    const formData = new FormData();

    Object.entries(fields).forEach(([key, value]) => {
      formData.append(key, value);
    });

    formData.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.type,
    });

    const response = await fetch(uploadUrl, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('File upload error:', error);
    throw error;
  }
}
