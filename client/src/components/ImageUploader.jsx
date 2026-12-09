import React, { useRef, useState, useEffect } from 'react';
import { Upload, Image as ImageIcon, Trash2, RefreshCw, Link2, X, Camera, ZoomIn } from 'lucide-react';
import toast from 'react-hot-toast';

/**
 * Resize & compress an uploaded image File into a compact Data URL (~30-80KB)
 * so it stores cleanly in PostgreSQL & localStorage without hitting serverless limits.
 */
export const compressImageFile = (file, maxDimension = 600, quality = 0.8) => {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('File harus berupa gambar (JPG, PNG, WEBP).'));
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      reject(new Error('Ukuran gambar maksimal 15 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        // Fill white background for transparent PNGs converted to JPEG
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Try WebP first if supported, fallback to JPEG
        let dataUrl = canvas.toDataURL('image/webp', quality);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(dataUrl);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
};

const ImageUploader = ({ value, onChange, label = 'Foto / Gambar', maxDimension = 600 }) => {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [imgError, setImgError] = useState(false);

  const handleFileSelect = async (file) => {
    if (!file) return;
    setIsProcessing(true);
    try {
      const compressedDataUrl = await compressImageFile(file, maxDimension);
      setImgError(false);
      onChange(compressedDataUrl);
      toast.success('Gambar berhasil dipilih!');
    } catch (err) {
      toast.error(err.message || 'Gagal memproses gambar.');
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  };

  const handleApplyUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      toast.error('Masukkan URL gambar terlebih dahulu.');
      return;
    }
    setImgError(false);
    onChange(trimmed);
    setUrlDraft('');
    setShowUrlInput(false);
    toast.success('URL gambar diterapkan!');
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-bold text-[#4A2C0A] uppercase tracking-wider">
          {label}
        </label>
        <button
          type="button"
          onClick={() => setShowUrlInput((prev) => !prev)}
          className="text-[11px] font-semibold text-[#E8913A] hover:text-[#D57C26] flex items-center space-x-1"
        >
          <Link2 className="w-3 h-3" />
          <span>{showUrlInput ? 'Tutup Input URL' : 'Pakai URL Gambar'}</span>
        </button>
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={(e) => handleFileSelect(e.target.files?.[0])}
        className="hidden"
      />

      {/* Optional URL Input */}
      {showUrlInput && (
        <div className="flex items-center space-x-2 p-2 bg-amber-50/70 border border-amber-200 rounded-xl">
          <input
            type="url"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="https://contoh.com/gambar.jpg"
            className="flex-1 px-2.5 py-1.5 bg-white border border-amber-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#E8913A]"
          />
          <button
            type="button"
            onClick={handleApplyUrl}
            className="px-3 py-1.5 bg-[#E8913A] hover:bg-[#D57C26] text-white text-xs font-bold rounded-lg transition-colors"
          >
            Pakai
          </button>
        </div>
      )}

      {/* Preview or Dropzone */}
      {value && !imgError ? (
        <div className="relative flex items-center gap-3.5 p-3 bg-amber-50/50 border border-amber-200 rounded-2xl">
          <img
            src={value}
            alt="Preview"
            onError={() => setImgError(true)}
            className="w-20 h-20 rounded-xl object-cover border border-amber-200 bg-white flex-shrink-0 shadow-sm"
          />
          <div className="flex-1 min-w-0 space-y-2">
            <p className="text-xs font-semibold text-[#4A2C0A] truncate">
              {value.startsWith('data:image') ? 'Gambar terunggah (Terkompresi)' : 'Gambar aktif'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 bg-white hover:bg-amber-100 text-[#4A2C0A] border border-amber-300 rounded-xl text-xs font-bold transition-colors inline-flex items-center space-x-1.5 shadow-sm"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
                <span>{isProcessing ? 'Memproses...' : 'Ganti Gambar'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  setImgError(false);
                }}
                className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl text-xs font-bold transition-colors inline-flex items-center space-x-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onClick={() => !isProcessing && fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`cursor-pointer border-2 border-dashed rounded-2xl p-4 text-center transition-all ${
            isDragging
              ? 'border-[#E8913A] bg-amber-100/60'
              : 'border-amber-200 bg-amber-50/30 hover:bg-amber-50/70 hover:border-[#E8913A]'
          }`}
        >
          <div className="flex flex-col items-center justify-center space-y-1.5">
            <div className="p-2.5 rounded-xl bg-amber-100/80 text-[#E8913A]">
              {isProcessing ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <Upload className="w-5 h-5" />
              )}
            </div>
            <p className="text-xs font-bold text-[#4A2C0A]">
              {isProcessing ? 'Mengompresi gambar...' : 'Klik untuk upload atau seret gambar ke sini'}
            </p>
            <p className="text-[11px] text-gray-400">
              Format JPG, PNG, atau WEBP (otomatis dikompresi agar ringan)
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export const ImagePreviewModal = ({ imageUrl, title, onClose, onEdit, editLabel = 'Edit / Ganti Gambar' }) => {
  if (!imageUrl) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-amber-200 overflow-hidden"
      >
        <div className="p-4 bg-[#FFF5E6] border-b border-amber-100 flex items-center justify-between">
          <div className="flex items-center space-x-2 min-w-0">
            <ImageIcon className="w-4 h-4 text-[#E8913A] flex-shrink-0" />
            <h4 className="font-extrabold text-sm text-[#4A2C0A] truncate">{title}</h4>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 bg-amber-50/20 flex items-center justify-center">
          <img
            src={imageUrl}
            alt={title}
            className="w-full max-h-80 object-contain rounded-2xl border border-amber-100 bg-white"
          />
        </div>
        {onEdit && (
          <div className="px-4 pb-4 flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit();
              }}
              className="px-4 py-2 text-xs font-bold text-white bg-[#E8913A] hover:bg-[#D57C26] rounded-xl shadow-sm"
            >
              {editLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const ItemThumbnail = ({ src, alt, fallbackIcon: FallbackIcon = ImageIcon, onPreview, onUploadClick }) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (src && !hasError) {
    return (
      <button
        type="button"
        onClick={onPreview}
        title="Klik untuk lihat / ganti gambar"
        className="group relative w-12 h-12 rounded-xl overflow-hidden border border-amber-200 bg-amber-50 flex-shrink-0 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#E8913A]"
      >
        <img
          src={src}
          alt={alt}
          onError={() => setHasError(true)}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-200"
        />
        <span className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
          <ZoomIn className="w-4 h-4" />
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onUploadClick}
      title="Belum ada gambar — klik untuk upload"
      className="group relative w-12 h-12 rounded-xl border border-dashed border-amber-300 bg-amber-50/70 hover:bg-amber-100/80 hover:border-[#E8913A] flex flex-col items-center justify-center text-amber-500 hover:text-[#E8913A] transition-colors flex-shrink-0"
    >
      <FallbackIcon className="w-4 h-4 group-hover:hidden" />
      <Camera className="w-4 h-4 hidden group-hover:block" />
      <span className="text-[9px] font-bold leading-none mt-0.5">Foto</span>
    </button>
  );
};

export default ImageUploader;
