import React, { useRef, useState, useEffect } from 'react';
import { Camera, Upload, X, CheckCircle, Loader2, MapPin, Plus } from 'lucide-react';
import { PhotoRequirement, InspectionPhoto } from '../types';
import { compressImage } from '../lib/utils';

interface PhotoUploadProps {
  requirement: PhotoRequirement;
  onPhotosChange: (photos: InspectionPhoto[]) => void;
  currentPhotos?: InspectionPhoto[];
  readOnly?: boolean;
}

export const PhotoUpload: React.FC<PhotoUploadProps> = ({ requirement, onPhotosChange, currentPhotos = [], readOnly = false }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // We don't need local preview state as much if we rely on currentPhotos, 
  // but for processing new uploads we might need it. 
  // Actually, let's just use currentPhotos.

  const getLocation = (): Promise<{ lat: number; lng: number } | null> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    });
  };

  const drawTextOnImage = async (dataUrl: string, lat?: number, lng?: number): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = dataUrl;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }

        // Draw original image
        ctx.drawImage(img, 0, 0);

        if (lat && lng) {
          // Add overlay background
          ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
          ctx.fillRect(0, img.height - 60, img.width, 60);

          // Add text
          ctx.font = '24px Arial';
          ctx.fillStyle = 'white';
          ctx.fillText(`Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}`, 20, img.height - 20);
          
          // Add timestamp
          const date = new Date().toLocaleString();
          ctx.font = '16px Arial';
          ctx.fillText(date, img.width - 250, img.height - 20);
        }

        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => resolve(dataUrl);
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsProcessing(true);
      try {
        // Get location first
        const loc = await getLocation();

        // Compress image
        let processedDataUrl = await compressImage(file, 1200, 0.7);
        
        // Overlay location if available
        if (loc) {
          processedDataUrl = await drawTextOnImage(processedDataUrl, loc.lat, loc.lng);
        }
        
        const newPhoto: InspectionPhoto = {
          type: requirement.id,
          url: processedDataUrl,
          timestamp: new Date().toISOString(),
          location: loc || undefined,
        };

        onPhotosChange([...currentPhotos, newPhoto]);
      } catch (error) {
        console.error("Error processing image:", error);
        alert("Failed to process image. Please try again.");
      } finally {
        setIsProcessing(false);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
      }
    }
  };

  const handleRemove = (index: number) => {
    if (readOnly) return;
    const newPhotos = [...currentPhotos];
    newPhotos.splice(index, 1);
    onPhotosChange(newPhotos);
  };

  const hasRejected = currentPhotos.some(p => p.status === 'rejected');
  const allApproved = currentPhotos.length > 0 && currentPhotos.every(p => p.status === 'approved');

  return (
    <div className={`border rounded-lg p-4 transition-colors ${
      hasRejected ? 'bg-red-50 border-red-200' : 
      allApproved ? 'bg-green-50 border-green-200' : 
      'bg-gray-50 hover:bg-gray-100'
    }`}>
      <div className="flex justify-between items-start mb-2">
        <div>
          <h4 className="font-medium text-gray-900 flex items-center gap-2">
            {requirement.label}
            {allApproved && <CheckCircle className="w-4 h-4 text-green-600" />}
            {hasRejected && <X className="w-4 h-4 text-red-600" />}
          </h4>
          <p className="text-sm text-gray-500">{requirement.description}</p>
        </div>
        {requirement.required && currentPhotos.length === 0 && !readOnly && (
          <span className="text-xs font-semibold text-red-500 bg-red-50 px-2 py-1 rounded">จำเป็น</span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {currentPhotos.map((photo, index) => (
          <div key={index} className="space-y-2">
            <div className="relative aspect-video w-full overflow-hidden rounded-md border border-gray-200 group shadow-sm">
              <img 
                src={photo.url} 
                alt={`${requirement.label} ${index + 1}`} 
                className="object-cover w-full h-full cursor-pointer hover:scale-105 transition-transform duration-300" 
                onClick={() => window.open(photo.url, '_blank')}
              />
              {!readOnly && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(index);
                  }}
                  className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shadow-sm opacity-0 group-hover:opacity-100"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              {photo.location && (
                <div className="absolute bottom-2 left-2 bg-black/60 text-white text-[10px] px-2 py-1 rounded flex items-center gap-1 pointer-events-none">
                  <MapPin className="w-3 h-3" />
                  {photo.location.lat.toFixed(6)}, {photo.location.lng.toFixed(6)}
                </div>
              )}
            </div>
            {photo.feedback && (
              <div className="text-sm text-red-600 bg-red-50 p-2 rounded border border-red-100">
                <strong>ข้อเสนอแนะ:</strong> {photo.feedback}
              </div>
            )}
          </div>
        ))}

        {/* Add Button / Loading State */}
        {isProcessing ? (
          <div className="border-2 border-dashed border-gray-300 rounded-md p-6 flex flex-col items-center justify-center bg-gray-50 h-[200px]">
            <Loader2 className="w-8 h-8 text-purple-600 animate-spin mb-2" />
            <span className="text-sm text-gray-600">กำลังประมวลผล...</span>
          </div>
        ) : (
          !readOnly && (
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-gray-300 rounded-md p-6 flex flex-col items-center justify-center cursor-pointer hover:border-purple-500 hover:bg-purple-50 transition-all min-h-[200px]"
            >
              <Camera className="w-8 h-8 text-gray-400 mb-2" />
              <span className="text-sm text-gray-600 font-medium">
                {currentPhotos.length > 0 ? 'เพิ่มรูปภาพ' : 'แตะเพื่อถ่ายภาพ'}
              </span>
              <span className="text-xs text-gray-400 mt-1">ระบบจะบันทึกตำแหน่งอัตโนมัติ</span>
            </div>
          )
        )}
      </div>

      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
        disabled={readOnly}
      />
    </div>
  );
}
