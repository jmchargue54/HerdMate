'use client';
import { useState } from 'react';
import { Camera } from 'lucide-react';
import { browserClient } from '@/lib/supabase/client';
import { useWorkspace } from './workspace-provider';
import type { Animal } from '@/lib/types';
async function compress(file: File) {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', 0.8),
  );
  if (!blob || blob.size > 2 * 1024 * 1024)
    throw new Error('Please choose a smaller photo. The compressed limit is 2 MB.');
  return blob;
}
export function PhotoUpload({ animal }: { animal: Animal }) {
  const { save, demo } = useWorkspace();
  const [pending, setPending] = useState(false),
    [error, setError] = useState('');
  return (
    <div>
      <label className={`btn btn-outline ${pending ? 'opacity-50' : ''}`}>
        <Camera size={16} />
        {pending ? 'Uploading…' : 'Add photo'}
        <input
          className="sr-only"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={pending}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setPending(true);
            setError('');
            let path = '';
            try {
              if (
                !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
                file.size > 10 * 1024 * 1024
              )
                throw new Error('Choose a JPEG, PNG, or WebP image under 10 MB.');
              const blob = await compress(file);
              if (demo) {
                const url = await new Promise<string>((resolve, reject) => {
                  const reader = new FileReader();
                  reader.onload = () => resolve(String(reader.result));
                  reader.onerror = reject;
                  reader.readAsDataURL(blob);
                });
                const r = await save('photo', {
                  animal_id: animal.id,
                  storage_path: `demo/${crypto.randomUUID()}`,
                  caption: file.name,
                  url,
                });
                if (!r.ok) throw new Error(r.error);
              } else {
                path = `${animal.organization_id}/${animal.id}/${crypto.randomUUID()}.webp`;
                const db = browserClient();
                const { error } = await db.storage
                  .from('animal-photos')
                  .upload(path, blob, { contentType: 'image/webp', upsert: false });
                if (error)
                  throw new Error('Photo upload failed. Check storage setup and permissions.');
                const r = await save('photo', {
                  animal_id: animal.id,
                  storage_path: path,
                  caption: file.name,
                });
                if (!r.ok) {
                  await db.storage.from('animal-photos').remove([path]);
                  throw new Error(r.error);
                }
              }
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Upload failed.');
            } finally {
              setPending(false);
              e.target.value = '';
            }
          }}
        />
      </label>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
