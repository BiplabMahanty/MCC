import { useEffect, useRef, useState } from 'react';
import Button from '../ui/Button';
import { uploadAiImage } from '../../api/aiQuestions';

// Cropping is explicit: keep all text unless the admin chooses a section.
export default function AiImageUpload({ onUpload, label = 'Add page / section' }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [rotation, setRotation] = useState(0);
  const [crop, setCrop] = useState({ left: 0, top: 0, width: 100, height: 100 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const canvasRef = useRef(null);
  useEffect(() => {
    if (!file) {
      setPreview('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  async function prepare() {
    const image = new Image();
    image.src = preview;
    await image.decode();
    if (image.width * image.height > 40000000) throw new Error('Use an image under 40 megapixels.');
    const canvas = document.createElement('canvas');
    const sideways = rotation % 180 !== 0;
    canvas.width = sideways ? image.height : image.width;
    canvas.height = sideways ? image.width : image.height;
    const context = canvas.getContext('2d');
    context.translate(canvas.width / 2, canvas.height / 2);
    context.rotate((rotation * Math.PI) / 180);
    context.drawImage(image, -image.width / 2, -image.height / 2);
    const output = document.createElement('canvas');
    output.width = Math.max(1, Math.round((canvas.width * crop.width) / 100));
    output.height = Math.max(1, Math.round((canvas.height * crop.height) / 100));
    output
      .getContext('2d')
      .drawImage(
        canvas,
        (canvas.width * crop.left) / 100,
        (canvas.height * crop.top) / 100,
        output.width,
        output.height,
        0,
        0,
        output.width,
        output.height
      );
    return output;
  }
  async function showCrop() {
    setError('');
    try {
      const output = await prepare();
      const canvas = canvasRef.current;
      canvas.width = output.width;
      canvas.height = output.height;
      canvas.getContext('2d').drawImage(output, 0, 0);
    } catch (err) {
      setError(err.message);
    }
  }
  async function upload() {
    setBusy(true);
    setError('');
    try {
      const output = await prepare();
      const blob = await new Promise((resolve) => output.toBlob(resolve, 'image/jpeg', 0.95));
      if (!blob || blob.size > 5 * 1024 * 1024)
        throw new Error('Prepared image exceeds 5 MB. Crop a smaller section.');
      const uploaded = await uploadAiImage(
        new File([blob], 'question-section.jpg', { type: 'image/jpeg' })
      );
      await onUpload(uploaded);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="border border-border rounded-xl p-3 space-y-3">
      <label className="block text-sm font-medium">
        {label}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          className="block mt-2 text-sm w-full"
          onChange={(e) => {
            const next = e.target.files?.[0];
            if (next && !['image/jpeg', 'image/png', 'image/webp'].includes(next.type)) {
              setError('Choose a JPEG, PNG or WebP image.');
              return;
            }
            if (next?.size > 20 * 1024 * 1024) {
              setError('Choose a source image under 20 MB.');
              return;
            }
            setFile(next || null);
            setRotation(0);
            setCrop({ left: 0, top: 0, width: 100, height: 100 });
            setError('');
          }}
        />
      </label>
      {preview && (
        <>
          <img
            src={preview}
            alt="Original uploaded page"
            className="max-h-72 max-w-full mx-auto object-contain"
          />
          <div className="flex gap-2 flex-wrap items-center">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={() => setRotation((rotation + 90) % 360)}
            >
              Rotate 90°
            </Button>
            <span className="text-xs">Rotation: {rotation}°</span>
          </div>
          <p className="text-xs text-text-muted">
            Crop percentages apply after rotation. For a two-column page, upload each column
            separately. Keep a separate answer-key image if needed.
          </p>
          <div className="grid grid-cols-4 gap-2">
            {Object.keys(crop).map((key) => (
              <label key={key} className="text-xs capitalize">
                {key} %
                <input
                  type="number"
                  min={key === 'width' || key === 'height' ? 1 : 0}
                  max="100"
                  value={crop[key]}
                  disabled={busy}
                  className="border rounded p-1 w-full"
                  onChange={(e) => setCrop({ ...crop, [key]: Number(e.target.value) })}
                />
              </label>
            ))}
          </div>
          <canvas
            ref={canvasRef}
            className="max-h-72 max-w-full mx-auto border border-border"
            style={{ width: 'auto', height: 'auto' }}
          />
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={
                busy ||
                crop.left + crop.width > 100 ||
                crop.top + crop.height > 100 ||
                crop.width <= 0 ||
                crop.height <= 0
              }
              onClick={showCrop}
            >
              Preview crop
            </Button>
            <Button
              type="button"
              loading={busy}
              disabled={
                crop.left < 0 ||
                crop.top < 0 ||
                crop.width <= 0 ||
                crop.height <= 0 ||
                crop.left + crop.width > 100 ||
                crop.top + crop.height > 100
              }
              onClick={upload}
            >
              Upload this section
            </Button>
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
