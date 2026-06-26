import React, { useRef } from 'react';
import { Camera, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function PhotoCapture({ onPhotoSelected, disabled }) {
  const cameraInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (file) onPhotoSelected(file);
    e.target.value = '';
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <Button
        onClick={() => cameraInputRef.current?.click()}
        disabled={disabled}
        size="lg"
        className="w-full h-16 text-base gap-2"
      >
        <Camera className="w-5 h-5" />
        Tomar foto
      </Button>
      <Button
        onClick={() => fileInputRef.current?.click()}
        disabled={disabled}
        variant="outline"
        size="lg"
        className="w-full h-14 gap-2"
      >
        <Upload className="w-5 h-5" />
        Subir imagen
      </Button>
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFile}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFile}
      />
    </div>
  );
}