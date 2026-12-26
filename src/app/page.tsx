import UploadForm from '@/components/UploadForm';

export default function Home() {
  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="text-2xl font-bold">File Upload with Supabase</h1>
      <UploadForm />
    </main>
  );
}