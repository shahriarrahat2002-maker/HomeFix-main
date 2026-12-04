import React, { useEffect, useState } from 'react';
import { Camera, CheckCircle2, Trash2 } from 'lucide-react';
import { AREAS } from '../../data/seedData';

export interface ProfileEditorValues {
  name: string;
  phone?: string;
  areaId?: string;
  photoUrl: string;
  specialty?: string;
}

interface ProfileEditorCardProps {
  title: string;
  subtitle?: string;
  initialValues: ProfileEditorValues;
  showPhone?: boolean;
  showArea?: boolean;
  showSpecialty?: boolean;
  onSave: (values: ProfileEditorValues) => Promise<void>;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxSide = 360;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function UserAvatar({
  name,
  photoUrl,
  sizeClass = 'w-10 h-10 text-xs',
}: {
  name: string;
  photoUrl?: string;
  sizeClass?: string;
}) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name}
        className={`${sizeClass} rounded-full object-cover border border-[#E2E8F0] shrink-0 bg-[#EEF2F7]`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} rounded-full bg-[#2563EB] text-white font-bold flex items-center justify-center shrink-0`}
    >
      {initials || 'HF'}
    </span>
  );
}

export function ProfileEditorCard({
  title,
  subtitle,
  initialValues,
  showPhone = true,
  showArea = true,
  showSpecialty = false,
  onSave,
}: ProfileEditorCardProps) {
  const [name, setName] = useState(initialValues.name);
  const [phone, setPhone] = useState(initialValues.phone ?? '');
  const [areaId, setAreaId] = useState(initialValues.areaId ?? 'dhanmondi');
  const [photoUrl, setPhotoUrl] = useState(initialValues.photoUrl ?? '');
  const [specialty, setSpecialty] = useState(initialValues.specialty ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setName(initialValues.name);
    setPhone(initialValues.phone ?? '');
    setAreaId(initialValues.areaId ?? 'dhanmondi');
    setPhotoUrl(initialValues.photoUrl ?? '');
    setSpecialty(initialValues.specialty ?? '');
    setError('');
    setSavedNotice(false);
  }, [
    initialValues.name,
    initialValues.phone,
    initialValues.areaId,
    initialValues.photoUrl,
    initialValues.specialty,
  ]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPhotoUrl(dataUrl);
    } catch (err: any) {
      setError(err?.message || 'Could not process image.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Name cannot be empty.');
      return;
    }
    setError('');
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSave({
        name: name.trim(),
        phone: showPhone ? phone.trim() : undefined,
        areaId: showArea ? areaId : undefined,
        photoUrl: photoUrl.trim(),
        specialty: showSpecialty ? specialty.trim() : undefined,
      });
      setSavedNotice(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5"
    >
      <div>
        <h2 className="text-base font-bold text-[#0F172A]">{title}</h2>
        {subtitle && <p className="text-xs text-[#475569] mt-0.5">{subtitle}</p>}
      </div>

      {/* Avatar Upload & Preview */}
      <div className="flex flex-wrap items-center gap-4 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
        <UserAvatar name={name || 'User'} photoUrl={photoUrl} sizeClass="w-16 h-16 text-lg" />
        <div className="flex-1 min-w-[200px] space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#0F172A] text-white hover:bg-[#2563EB] cursor-pointer transition-colors">
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              Upload Picture
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            {photoUrl && (
              <button
                type="button"
                onClick={() => setPhotoUrl('')}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-full text-xs font-semibold border border-[#E2E8F0] bg-white text-[#DC2626] hover:bg-red-50"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Remove
              </button>
            )}
          </div>
          <input
            type="url"
            value={photoUrl.startsWith('data:') ? '' : photoUrl}
            onChange={(e) => setPhotoUrl(e.target.value)}
            placeholder={
              photoUrl.startsWith('data:')
                ? 'Uploaded image ready (or paste https:// image URL)'
                : 'Or paste image URL (https://...)'
            }
            aria-label="Profile picture URL"
            className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#0F172A]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#0F172A] mb-1">Full Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
          />
        </div>

        {showPhone && (
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1">
              Mobile Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm tabular-nums"
            />
          </div>
        )}

        {showArea && (
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1">Dhaka Area</label>
            <select
              value={areaId}
              onChange={(e) => setAreaId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
            >
              {AREAS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {showSpecialty && (
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1">Specialty</label>
            <input
              type="text"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
            />
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      )}

      {savedNotice && (
        <p className="text-xs font-semibold text-[#047857] flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          Profile saved to database
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="px-5 py-2.5 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white disabled:opacity-60"
      >
        {saving ? 'Saving...' : 'Save Profile'}
      </button>
    </form>
  );
}
