'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface UploadedFile {
  id: string;
  filename: string;
  file_size: number;
  file_type: string;
  path: string | null;
}

async function getFiles(): Promise<UploadedFile[]> {
  const { data, error } = await supabase
    .from('uploads')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

function getUrl(path: string) {
  return supabase.storage.from('uploads').getPublicUrl(path).data.publicUrl;
}

export default function UploadForm() {
  const [file, setFile] = useState<File | null>(null);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    getFiles().then(setFiles).catch((e) => setMessage('Алдаа: ' + e.message));
  }, []);

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    setMessage('');
    try {
      const path = `${crypto.randomUUID()}.${file.name.split('.').pop()}`;
      const { error: uploadError } = await supabase.storage.from('uploads').upload(path, file);
      if (uploadError) throw uploadError;

      const { error: insertError } = await supabase.from('uploads').insert({
        filename: file.name,
        file_size: file.size,
        file_type: file.type,
        path,
      });
      if (insertError) throw insertError;

      setMessage('Амжилттай хадгаллаа!');
      setFiles(await getFiles());
    } catch (err) {
      setMessage('Алдаа: ' + (err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="mt-6 rounded border p-4">
      <input
        type="file"
        accept="image/*"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      <button
        onClick={handleUpload}
        disabled={!file || uploading}
        className="mt-4 w-full rounded bg-blue-600 p-2 text-white disabled:opacity-50"
      >
        {uploading ? 'Хуулж байна...' : 'Upload'}
      </button>
      {message && <p className="mt-2">{message}</p>}

      <div className="mt-6 grid grid-cols-2 gap-4">
        {files.map((f) => (
          <div key={f.id} className="overflow-hidden rounded border">
            {f.path && f.file_type.startsWith('image/') && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={getUrl(f.path)} alt={f.filename} className="h-40 w-full object-cover" />
            )}
            <p className="truncate p-2 text-sm">
              {f.filename} ({(f.file_size / 1024).toFixed(1)} KB)
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}