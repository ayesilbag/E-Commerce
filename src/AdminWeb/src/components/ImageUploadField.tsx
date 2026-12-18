import { DragEvent, ReactNode, useRef, useState } from 'react';
import { IconUpload, IconX } from './Icons';

type Props = {
  label: string;
  value: string;
  onChange: (url: string) => void;
  onUpload: (file: File) => Promise<void>;
  hint?: ReactNode;
  placeholder?: string;
  previewMaxHeight?: number;
  accept?: string;
  showUrlInput?: boolean;
  onUploadStateChange?: (uploading: boolean) => void;
};

export default function ImageUploadField({
  label,
  value,
  onChange,
  onUpload,
  hint,
  placeholder = 'veya görsel URL girin',
  previewMaxHeight = 48,
  accept = 'image/*',
  showUrlInput = true,
  onUploadStateChange,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const setBusy = (busy: boolean) => {
    setUploading(busy);
    onUploadStateChange?.(busy);
  };

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    setBusy(true);
    try {
      await onUpload(file);
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) void handleFile(file);
  };

  return (
    <div className="field image-upload-field">
      <label>{label}</label>
      <div
        className={`image-upload-drop${value ? ' has-image' : ''}${dragOver ? ' dragover' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        {value ? (
          <div className="image-upload-preview">
            <img src={value} alt={`${label} önizleme`} style={{ maxHeight: previewMaxHeight }} />
            <div className="image-upload-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
              >
                <IconUpload size={16} />
                {uploading ? 'Yükleniyor…' : 'Değiştir'}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm danger"
                onClick={() => onChange('')}
                aria-label="Görseli kaldır"
              >
                <IconX size={16} />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="image-upload-empty"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            <IconUpload size={24} />
            <span>{uploading ? 'Yükleniyor…' : 'Görsel yükle'}</span>
            <span className="image-upload-empty-hint">Sürükleyip bırakın veya tıklayın · PNG, JPG, WebP</span>
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
            e.target.value = '';
          }}
        />
      </div>
      {showUrlInput && (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="image-upload-url"
        />
      )}
      {hint && <small className="field-hint">{hint}</small>}
    </div>
  );
}
