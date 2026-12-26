'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';
import LoginForm from '@/components/LoginForm';

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

interface UploadedFile {
  id: string;
  filename: string;
  file_size: number;
  file_type: string;
  path: string | null;
}

interface Message { text: string; ok: boolean }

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
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    getFiles()
      .then(setFiles)
      .catch((e) => setMessage({ text: 'Алдаа: ' + e.message, ok: false }));
  }, []);

  function chooseFile(chosen: File | undefined) {
    if (!chosen) return;
    setFile(null);
    if (!chosen.type.startsWith('image/')) {
      setMessage({ text: 'Зөвхөн зураг оруулна уу', ok: false });
      return;
    }
    if (chosen.size > MAX_SIZE) {
      setMessage({ text: 'Зураг 5 MB-аас бага байх ёстой', ok: false });
      return;
    }
    setMessage(null);
    setFile(chosen);
  }

  async function handleDelete(f: UploadedFile) {
    if (!confirm(`"${f.filename}" зургийг устгах уу?`)) return;
    setMessage(null);
    try {
      // 1. Файлыг Storage-оос
      if (f.path) {
        const { data, error } = await supabase.storage.from('uploads').remove([f.path]);
        if (error) throw error;
        if (data.length === 0) throw new Error('Файл олдсонгүй эсвэл устгах эрх алга');
      }

      // 2. Мөрийг хүснэгтээс
      const { data: rows, error: deleteError } = await supabase
        .from('uploads')
        .delete()
        .eq('id', f.id)
        .select();
      if (deleteError) throw deleteError;
      if (rows.length === 0) throw new Error('Хүснэгтээс устгах эрх алга');

      setMessage({ text: 'Зургийг устгалаа', ok: true });
      setFiles(await getFiles());
    } catch (err) {
      setMessage({ text: 'Алдаа: ' + (err as Error).message, ok: false });
    }
  }

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    setMessage(null);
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

      setFile(null);
      setMessage({ text: 'Амжилттай хадгаллаа!', ok: true });
      setFiles(await getFiles());
    } catch (err) {
      setMessage({ text: 'Алдаа: ' + (err as Error).message, ok: false });
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      {!user ? (
        <LoginForm />
      ) : (
        <section className="mt-8 rounded-2xl bg-white p-6 shadow-xl">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              if (!uploading) chooseFile(e.dataTransfer.files[0]);
            }}
            className={`flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed p-10 text-center transition focus-within:ring-2 focus-within:ring-blue-500 ${
              dragging
                ? 'border-blue-500 bg-blue-50'
                : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'
            }`}
          >
            <span className="text-4xl">🖼️</span>
            <span className="mt-3 max-w-full break-words font-semibold">
              {file ? file.name : 'Зургаа энд чирж тавина уу'}
            </span>
            <span className="mt-1 text-sm text-slate-500">
              {file
                ? `${(file.size / 1024).toFixed(1)} KB`
                : 'эсвэл дарж сонгоно уу (5 MB хүртэл)'}
            </span>
            <input
              type="file"
              accept="image/*"
              disabled={uploading}
              className="sr-only"
              onChange={(e) => {
                chooseFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>

          <button
            onClick={handleUpload}
            disabled={!file || uploading}
            className="mt-4 w-full cursor-pointer rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 p-3 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {uploading ? 'Хуулж байна...' : 'Зураг оруулах'}
          </button>

          {message && (
            <p
              className={`mt-4 rounded-lg p-3 text-sm ${
                message.ok ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}
            >
              {message.text}
            </p>
          )}

          <button
            onClick={() => supabase.auth.signOut()}
            className="mt-4 cursor-pointer text-sm text-slate-500 underline"
          >
            Гарах
          </button>
        </section>
      )}

      <h2 className="mt-10 text-xl font-bold">Зургууд ({files.length})</h2>
      {files.length === 0 && <p className="mt-2 text-slate-500">Одоогоор зураг алга.</p>}

      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {files.map((f) => (
          <div key={f.id} className="group overflow-hidden rounded-xl bg-white shadow">
            {f.path && f.file_type.startsWith('image/') && (
              <a
                href={getUrl(f.path)}
                target="_blank"
                rel="noreferrer"
                className="block overflow-hidden"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getUrl(f.path)}
                  alt={f.filename}
                  className="h-56 w-full object-cover object-top transition duration-300 group-hover:scale-105"
                />
              </a>
            )}
            <div className="p-3">
              <p className="truncate text-sm font-medium">{f.filename}</p>
              <p className="text-xs text-slate-500">{(f.file_size / 1024).toFixed(1)} KB</p>
              {user && (
                <button
                  onClick={() => handleDelete(f)}
                  className="mt-2 cursor-pointer text-sm text-red-600 hover:underline"
                >
                  Устгах
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}