'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { MediaPreview } from '@/components/ui';
import { Upload, X, Music, FileText, Loader2, AlertCircle } from 'lucide-react';
import { uploadAdminMedia, uploadMemberImage } from '@/lib/admin-media-upload';
import { prepareMemberMediaFile } from '@/lib/member-media-upload';

type UploadKind = 'image' | 'audio' | 'video' | 'file' | 'media';

export interface MediaUploadFieldProps {
  label: string;
  value?: string; // currently-selected media id
  previewUrl?: string; // known preview url for an already-selected media item (e.g. when editing)
  mediaType?: string;
  onChange: (mediaId: string, mediaUrl?: string, mediaType?: string) => void;
  accept?: string; // e.g. 'image/*', 'audio/*'
  kind?: UploadKind;
  helpText?: string;
}

function getUploadKind(mediaType: string | undefined, fallback: UploadKind): UploadKind {
  if (mediaType === 'IMAGE' || mediaType?.startsWith('image/')) return 'image';
  if (mediaType === 'AUDIO' || mediaType?.startsWith('audio/')) return 'audio';
  if (mediaType === 'VIDEO' || mediaType?.startsWith('video/')) return 'video';
  return fallback === 'media' ? 'file' : fallback;
}

/**
 * Uploads a file to /api/media as soon as it's chosen and stores the
 * resulting media id — replacing the previous pattern across every admin
 * "add" form, where these fields were plain text boxes and the admin had to
 * upload separately in the Media Library, find the id, and paste it in by
 * hand. There was no actual upload button anywhere in that flow.
 */
export function MediaUploadField({
  label,
  value,
  previewUrl: initialPreviewUrl,
  mediaType: initialMediaType,
  onChange,
  accept = 'image/*',
  kind = 'image',
  helpText,
}: MediaUploadFieldProps) {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('Uploading...');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(initialPreviewUrl);
  const [previewKind, setPreviewKind] = useState<UploadKind>(getUploadKind(initialMediaType, kind));
  const [fileName, setFileName] = useState<string | null>(null);

  useEffect(() => {
    setPreviewUrl(initialPreviewUrl);
    setPreviewKind(getUploadKind(initialMediaType, kind));
  }, [initialPreviewUrl, initialMediaType, kind]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setNotice(null);
    setIsUploading(true);
    setUploadStatus('Checking for duplicates...');
    setFileName(file.name);
    setPreviewKind(getUploadKind(file.type, kind));

    try {
      if (isAdmin) {
        const media = await uploadAdminMedia(file, {
          altText: file.name,
          isPublic: true,
          onStatus: (status) => {
            setUploadStatus(status === 'checking' ? 'Checking for duplicates...' : 'Uploading...');
          },
        });
        onChange(media.id, media.url, media.mediaType);
        if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
          setPreviewUrl(media.url);
        }
        if (media.reused) setNotice('An identical file already exists; the existing media item was reused.');
      } else {
        const uploadFile = await prepareMemberMediaFile(file, () => {
          setUploadStatus('Compressing image...');
        });
        if (!uploadFile) {
          setNotice('Compression canceled. Choose a smaller image or select a different file.');
          return;
        }

        if (uploadFile.type.startsWith('image/')) {
          const media = await uploadMemberImage(uploadFile, {
            altText: uploadFile.name,
            isPublic: true,
            onStatus: (status) => {
              setUploadStatus(status === 'checking' ? 'Checking for duplicates...' : 'Uploading...');
            },
          });
          onChange(media.id, media.url, media.mediaType);
          setPreviewUrl(media.url);
          if (media.reused) setNotice('An identical file already exists; the existing media item was reused.');
          else if (uploadFile !== file) setNotice('Compressed image uploaded successfully.');
        } else {
          const formData = new FormData();
          formData.append('file', uploadFile);
          formData.append('isPublic', 'true');

          const res = await fetch('/api/media', { method: 'POST', body: formData });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data.success) {
            throw new Error(data?.error || `The upload request failed (${res.status}). Please retry with a smaller file.`);
          }

          const selectedMediaType = data.data.mediaType || uploadFile.type;
          onChange(data.data.id, data.data.url, selectedMediaType);
          if (uploadFile.type.startsWith('video/')) setPreviewUrl(data.data.url);
          if (data.reused) setNotice('Loaded.');
        }
      }
    } catch (err) {
      setError(
        err instanceof TypeError && /fetch/i.test(err.message)
          ? 'Could not reach the upload service. Check your connection and retry.'
          : err instanceof Error
            ? err.message
            : 'Upload failed for an unknown reason. Please retry.'
      );
    } finally {
      setIsUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleClear = () => {
    onChange('', undefined, undefined);
    setPreviewUrl(undefined);
    setPreviewKind(getUploadKind(undefined, kind));
    setFileName(null);
    setError(null);
    setNotice(null);
  };

  const hasValue = Boolean(value);
  const hasVisualPreview = Boolean(previewUrl && (previewKind === 'image' || previewKind === 'video'));

  return (
    <div className="space-y-2">
      <label className="text-ink/70 text-xs font-display uppercase tracking-wider block">{label}</label>

      {hasVisualPreview && previewUrl ? (
        <div className="relative w-32 h-32 border-2 border-ink overflow-hidden group">
          <MediaPreview
            media={{
              url: previewUrl,
              mediaType: previewKind === 'video' ? 'VIDEO' : 'IMAGE',
            }}
            alt={label}
            controls={previewKind === 'video'}
          />
          <button
            type="button"
            onClick={handleClear}
            className="absolute top-1 right-1 w-6 h-6 bg-ink/80 text-paper-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            aria-label={`Remove ${label}`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : hasValue ? (
        <div className="flex items-center gap-3 p-3 border border-ink/25 bg-paper-white">
          {previewKind === 'audio' ? <Music className="w-5 h-5 text-ballpoint shrink-0" /> : <FileText className="w-5 h-5 text-ballpoint shrink-0" />}
          <span className="text-ink text-sm truncate flex-1">{fileName || 'File uploaded'}</span>
          <button type="button" onClick={handleClear} className="text-ink/40 hover:text-stamp transition-colors" aria-label={`Remove ${label}`}>
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
          className="w-full flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-ink/25 hover:border-ballpoint hover:bg-ballpoint-light transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isUploading ? (
            <>
              <Loader2 className="w-6 h-6 text-ballpoint animate-spin" />
              <span className="text-ink/60 text-sm">{uploadStatus}</span>
            </>
          ) : (
            <>
              <Upload className="w-6 h-6 text-ballpoint" />
              <span className="text-ink/70 text-sm font-medium">Click to upload {label.toLowerCase()}</span>
            </>
          )}
        </button>
      )}

      <input ref={inputRef} type="file" accept={accept} onChange={handleFileChange} className="hidden" />

      {error && (
        <p role="alert" className="text-stamp text-xs flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5" /> {error}
        </p>
      )}
      {notice && !error && <p role="status" className="text-ballpoint text-xs">{notice}</p>}
      {helpText && !error && !notice && <p className="text-ink/45 text-xs">{helpText}</p>}
      {!error && !notice && (
        <p className="text-ink/45 text-xs">
          {isAdmin
            ? 'Large administrator uploads go directly to cloud storage; provider limits still apply.'
            : 'Member images can be up to 15 MB. Larger images can be compressed before upload; audio and video are limited to 10 MB.'}
        </p>
      )}
    </div>
  );
}
