'use client';

import { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button, LoadingScreen } from '@/components/ui';
import { ImagePositionPicker } from '@/components/forms/ImagePositionPicker';
import { formatFileSize, getInitials } from '@/lib/utils';
import { MEDIA_CONFIG } from '@/lib/constants';
import { Upload, Camera, Trash2, X, AlertCircle, User, Image as ImageIcon } from 'lucide-react';

export default function MemberPhotosPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [member, setMember] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSavingPhotoPosition, setIsSavingPhotoPosition] = useState(false);
  const [profilePhotoPositionX, setProfilePhotoPositionX] = useState(50);
  const [profilePhotoPositionY, setProfilePhotoPositionY] = useState(50);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/member/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'MEMBER') {
      router.push('/admin/dashboard');
    } else if (status === 'authenticated' && session?.user) {
      fetchMemberData();
    }
  }, [status, session, router]);

  const fetchMemberData = async () => {
    try {
      const response = await fetch('/api/members/me');
      if (response.ok) {
        const data = await response.json();
        setMember(data.data);
        setProfilePhotoPositionX(data.data.profilePhotoPositionX ?? 50);
        setProfilePhotoPositionY(data.data.profilePhotoPositionY ?? 50);
      }
    } catch (error) {
      console.error('Error fetching member data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setError(null);
    setSuccess(null);
    setIsUploading(true);

    let uploadedCount = 0;
    const uploadErrors: string[] = [];
    try {
      for (const file of Array.from(files)) {
        if (file.size > MEDIA_CONFIG.maxFileSize) {
          uploadErrors.push(`${file.name}: member uploads are limited to 10 MB per file.`);
          continue;
        }

        if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
          uploadErrors.push(`${file.name}: use a JPEG, PNG, WebP, or GIF image.`);
          continue;
        }

        try {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('relatedTo', 'MemberProfile');
          formData.append('relatedId', member?.id || '');
          formData.append('altText', `Photo of ${member?.displayName || session?.user?.username}`);
          formData.append('isPublic', member?.isPublic?.toString() || 'true');

          const response = await fetch('/api/media', {
            method: 'POST',
            body: formData,
          });
          const data = await response.json().catch(() => null);
          if (!response.ok || !data.success) {
            throw new Error(data?.error || `The upload request failed (${response.status}). Please retry with a smaller file.`);
          }
          uploadedCount += 1;
        } catch (uploadError) {
          const message = uploadError instanceof TypeError && /fetch/i.test(uploadError.message)
            ? 'Could not reach the upload service. Check your connection and retry.'
            : uploadError instanceof Error
              ? uploadError.message
              : 'Upload failed for an unknown reason.';
          uploadErrors.push(
            `${file.name}: ${message}`
          );
        }
      }

      if (uploadedCount > 0) {
        await fetchMemberData();
        setSuccess(`${uploadedCount} photo(s) uploaded successfully.`);
      }
      if (uploadErrors.length > 0) {
        setError(uploadErrors.join(' '));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed for an unknown reason. Please retry.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeletePhoto = async (mediaId: string) => {
    if (!confirm('Are you sure you want to delete this photo?')) return;

    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/media/${mediaId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete photo');
      }

      setMember((currentMember: any) => {
        if (!currentMember) return currentMember;
        return {
          ...currentMember,
          profilePhoto: currentMember.profilePhoto?.id === mediaId
            ? null
            : currentMember.profilePhoto,
          additionalPhotos: (currentMember.additionalPhotos || []).filter(
            (photo: any) => photo.id !== mediaId
          ),
        };
      });
      setSuccess('Photo deleted successfully!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred during deletion');
    }
  };

  const handleSetProfilePhoto = async (mediaId: string) => {
    try {
      const response = await fetch('/api/members/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profilePhotoId: mediaId,
          profilePhotoPositionX: 50,
          profilePhotoPositionY: 50,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to set profile photo');
      }

      // Refresh member data
      await fetchMemberData();
      setSuccess('Profile photo updated successfully!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    }
  };

  const handleSaveProfilePhotoPosition = async () => {
    setError(null);
    setSuccess(null);
    setIsSavingPhotoPosition(true);

    try {
      const response = await fetch('/api/members/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profilePhotoPositionX, profilePhotoPositionY }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save profile photo framing');
      }

      setMember((currentMember: any) => currentMember
        ? { ...currentMember, profilePhotoPositionX, profilePhotoPositionY }
        : currentMember);
      setSuccess('Profile photo framing saved successfully!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsSavingPhotoPosition(false);
    }
  };

  if (status === 'loading' || isLoading) {
    return <LoadingScreen message="Loading Photos..." />;
  }

  if (!session?.user) {
    return null;
  }

  // Current profile photo
  const profilePhoto = member?.profilePhoto;
  // Additional photos
  const additionalPhotos = member?.additionalPhotos || [];

  return (
    <main className="px-4 py-8 md:px-8 md:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="hand mb-1 text-xl text-ballpoint">your member workspace</p>
            <h1 className="text-3xl text-ink md:text-4xl">Manage photos</h1>
            <p className="mt-2 text-sm text-ink/55">
              Organize your profile photo and the images shown in your gallery.
            </p>
          </div>
          <div>
            <Button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading || !member}
            >
              <Upload className="mr-2 h-4 w-4" />
              {isUploading ? 'Uploading...' : 'Upload photos'}
            </Button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              className="hidden"
            />
          </div>
        </header>

        {!member && (
          <Card className="mb-6 border border-stamp/30 bg-stamp/5 p-5">
            <div className="flex items-start gap-3">
              <User className="mt-0.5 h-5 w-5 shrink-0 text-stamp" />
              <div>
                <h2 className="font-medium text-ink">No member profile linked yet</h2>
                <p className="mt-1 text-sm text-ink/60">
                  Contact the site team to link your account before uploading photos.
                </p>
              </div>
            </div>
          </Card>
        )}

        {error && (
          <p role="alert" className="mb-6 flex items-center gap-2 border border-stamp/25 bg-stamp/5 p-4 text-sm text-stamp">
            <AlertCircle className="h-5 w-5 shrink-0" />
            {error}
          </p>
        )}
        {success && (
          <p role="status" className="mb-6 border border-uniform/25 bg-uniform/5 p-4 text-sm text-uniform">
            {success}
          </p>
        )}

        <div className="mb-6 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.6fr)]">
          <Card className="p-5 md:p-6">
            <h2 className="mb-4 text-lg text-ink">Profile photo</h2>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative h-24 w-24 shrink-0 overflow-hidden border-2 border-ink bg-paper-white">
                {profilePhoto?.url ? (
                  <Image
                    src={profilePhoto.url}
                    alt={profilePhoto.altText || 'Profile photo'}
                    fill
                    sizes="96px"
                    className="object-cover"
                    style={{ objectPosition: `${profilePhotoPositionX}% ${profilePhotoPositionY}%` }}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-uniform-light">
                    <span className="font-display text-2xl text-uniform">
                      {getInitials(member?.displayName || session.user.username)}
                    </span>
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                {profilePhoto ? (
                  <>
                    <p className="truncate font-medium text-ink">{profilePhoto.filename}</p>
                    <p className="mt-1 text-sm text-ink/55">
                      {profilePhoto.width && profilePhoto.height
                        ? `${profilePhoto.width} × ${profilePhoto.height} · `
                        : ''}
                      {formatFileSize(profilePhoto.size)}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-ink/55">No profile photo selected.</p>
                )}
                {profilePhoto && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => handleSetProfilePhoto('')}
                  >
                    <X className="mr-2 h-4 w-4" />
                    Remove profile photo
                  </Button>
                )}
              </div>
            </div>
            {profilePhoto?.url && (
              <div className="mt-6 border-t border-ink/15 pt-5">
                <ImagePositionPicker
                  src={profilePhoto.url}
                  alt="Profile photo framing preview"
                  x={profilePhotoPositionX}
                  y={profilePhotoPositionY}
                  onChange={(x, y) => {
                    setProfilePhotoPositionX(x);
                    setProfilePhotoPositionY(y);
                  }}
                  aspectRatio={1}
                  previewCaption="Profile photo"
                />
                <Button
                  type="button"
                  className="mt-4"
                  onClick={handleSaveProfilePhotoPosition}
                  disabled={isSavingPhotoPosition}
                >
                  {isSavingPhotoPosition ? 'Saving framing...' : 'Save framing'}
                </Button>
              </div>
            )}
          </Card>

          <Card className="p-5 md:p-6">
            <h2 className="mb-4 text-lg text-ink">Photo summary</h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4 border-b border-ink/10 pb-3">
                <dt className="text-ink/55">Profile photo</dt>
                <dd className="font-medium text-ink">{profilePhoto ? '1' : '0'}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-ink/10 pb-3">
                <dt className="text-ink/55">Additional photos</dt>
                <dd className="font-medium text-ink">{additionalPhotos.length}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink/55">Total</dt>
                <dd className="font-medium text-ink">{additionalPhotos.length + (profilePhoto ? 1 : 0)}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-ink/45">Additional photos keep their original proportions.</p>
          </Card>
        </div>

        <Card className="p-5 md:p-6">
          <div className="mb-5 flex flex-col gap-2 border-b border-ink/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl text-ink">Additional photos</h2>
              <p className="mt-1 text-sm text-ink/55">These appear in the Photos section of your public profile.</p>
            </div>
            <span className="text-sm text-ink/50">{additionalPhotos.length} photos</span>
          </div>

          {additionalPhotos.length === 0 ? (
            <div className="border border-dashed border-ink/25 bg-paper p-8 text-center">
              <ImageIcon className="mx-auto mb-3 h-8 w-8 text-ballpoint" />
              <p className="font-medium text-ink">Your gallery is empty</p>
              <p className="mt-1 text-sm text-ink/55">Upload a few photos to share your journey.</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {additionalPhotos.map((photo: any) => (
                <div
                  key={photo.id}
                  className="group relative overflow-hidden border border-ink/15 bg-paper-white"
                  style={{
                    aspectRatio: photo.width > 0 && photo.height > 0
                      ? `${photo.width} / ${photo.height}`
                      : '4 / 3',
                  }}
                >
                  <Image
                    src={photo.url}
                    alt={photo.altText || 'Additional photo'}
                    fill
                    sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-contain"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-ink/55 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                    <div className="flex flex-wrap justify-center gap-2 p-3">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleSetProfilePhoto(photo.id)}
                      >
                        <Camera className="mr-2 h-4 w-4" />
                        Set as profile
                      </Button>
                      <Button
                        type="button"
                        variant="glass"
                        size="sm"
                        onClick={() => handleDeletePhoto(photo.id)}
                        aria-label={`Delete ${photo.filename}`}
                        title={`Delete ${photo.filename}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 to-transparent p-3 pt-8">
                    <p className="truncate text-sm text-paper-white">{photo.filename}</p>
                    <p className="text-xs text-paper-white/75">{formatFileSize(photo.size)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </main>
  );
}
