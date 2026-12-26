'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface UploadedFile { id: string; filename: string; file_size: number; file_type: string }

async function getFiles(): Promise<UploadedFile[]> {
  const { data, error } = await supabase
    .from('uploads')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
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
      // 1. Файлыг Storage руу
      const path = `${crypto.randomUUID()}.${file.name.split('.').pop()}`;
      const { error: uploadError } = await supabase.storage.from('uploads').upload(path, file);
      if (uploadError) throw uploadError;

      // 2. Мэдээллийг хүснэгт рүү
      const { error: insertError } = await supabase.from('uploads').insert({
        filename: file.name,
        file_size: file.size,
        file_type: file.type,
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
      <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <button
        onClick={handleUpload}
        disabled={!file || uploading}
        className="mt-4 w-full rounded bg-blue-600 p-2 text-white disabled:opacity-50"
      >
        {uploading ? 'Хуулж байна...' : 'Upload'}
      </button>
      {message && <p className="mt-2">{message}</p>}
      <ul className="mt-4">
        {files.map((f) => (
          <li key={f.id}>{f.filename} ({(f.file_size / 1024).toFixed(1)} KB)</li>
        ))}
      </ul>
    </div>
  );
}