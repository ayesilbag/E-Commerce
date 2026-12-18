import { DragEvent, useRef, useState } from 'react';
import { IconPlus, IconUpload } from './Icons';

type Props = {
  label?: string;
  onFiles: (files: File[]) => Promise<void>;
  disabled?: boolean;
  onUploadStateChange?: (uploading: boolean) => void;
  hint?: string;
};

export default function GalleryUploadField({
  label = 'Galeri',
  onFiles,
  disabled = false,
  onUploadStateChange,
  hint = 'Birden fazla görsel seçebilir veya sürükleyip bırakabilirsiniz',
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const setBusy = (busy: boolean) => {
    setUploading(busy);
    onUploadStateChange?.(busy);
  };

  const handleFiles = async (fileList: FileList | File[]) => {
    const imageFiles = Array.from(fileList).filter((file) => file.type.startsWith('image/'));
    if (!imageFiles.length) return;

    setBusy(true);
    try {
      await onFiles(imageFiles);
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled || uploading) return;
    void handleFiles(e.dataTransfer.files);
  };

  const isDisabled = disabled || uploading;

  return (
    <div className="field gallery-upload-field">
      {label && <label>{label}</label>}
      <div
        className={`image-upload-drop gallery-upload-drop${dragOver ? ' dragover' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isDisabled) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <button
          type="button"
          className="image-upload-empty"
          disabled={isDisabled}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? <IconUpload size={24} /> : <IconPlus size={24} />}
          <span>{uploading ? 'Yükleniyor…' : 'Galeriye görsel ekle'}</span>
          <span className="image-upload-empty-hint">{hint}</span>
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          disabled={isDisabled}
          onChange={(e) => {
            if (e.target.files) void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
}
