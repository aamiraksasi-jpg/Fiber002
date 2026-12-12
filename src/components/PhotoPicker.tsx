import { useRef, useState, useEffect } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { uid } from '../lib/repo';
import type { Photo } from '../lib/types';

interface PhotoPickerProps {
  photos: Photo[];
  onChange: (photos: Photo[]) => void;
  label?: string;
}

export function PhotoPicker({ photos, onChange, label = 'الصور' }: PhotoPickerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [previews, setPreviews] = useState<string[]>([]);

  useEffect(() => {
    const urls = photos.map((p) => URL.createObjectURL(p.blob));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [photos]);

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const newPhotos: Photo[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      newPhotos.push({ id: uid(), blob: file, type: file.type });
    }
    if (newPhotos.length > 0) onChange([...photos, ...newPhotos]);
  };

  const removePhoto = (id: string) => {
    onChange(photos.filter((p) => p.id !== id));
  };

  return (
    <div>
      <span className="label">{label}</span>
      <div className="grid grid-cols-3 gap-2 mb-2">
        {previews.map((url, i) => (
          <div key={photos[i].id} className="relative aspect-square rounded-xl overflow-hidden bg-navy-900 border border-navy-600">
            <img src={url} alt="" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => removePhoto(photos[i].id)}
              className="absolute top-1 left-1 bg-red-500/90 text-white rounded-lg p-1 shadow-lg"
              aria-label="حذف الصورة"
            >
              <X size={13} />
            </button>
          </div>
        ))}
        {photos.length === 0 && (
          <div className="col-span-3 flex flex-col items-center justify-center gap-1 py-4 border-2 border-dashed border-navy-600 rounded-xl text-gray-500">
            <ImagePlus size={22} />
            <span className="text-xs">لا توجد صور مرفقة</span>
          </div>
        )}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => cameraRef.current?.click()} className="btn-ghost flex-1 !py-2 text-xs">
          <ImagePlus size={15} />
          التقاط بالكاميرا
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className="btn-ghost flex-1 !py-2 text-xs">
          <ImagePlus size={15} />
          من المعرض
        </button>
      </div>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}
