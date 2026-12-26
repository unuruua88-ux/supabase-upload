import UploadForm from '@/components/UploadForm';

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-100 px-4 py-12 text-slate-900">
      <div className="mx-auto max-w-3xl">
        <h1 className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text pb-1 text-center text-4xl font-bold text-transparent">
          Миний зургийн цомог
        </h1>
        <p className="mt-2 text-center text-slate-600">
          Зургаа оруулаад Supabase дээр хадгалаарай
        </p>
        <UploadForm />
      </div>
    </main>
  );
}