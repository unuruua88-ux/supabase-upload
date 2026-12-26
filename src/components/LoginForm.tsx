'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(e: { preventDefault: () => void }) {
    e.preventDefault();
    setLoading(true);
    setError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError('Нэвтэрч чадсангүй: ' + error.message);
    setLoading(false);
  }

  return (
    <form onSubmit={handleLogin} className="mt-8 flex flex-col gap-3 rounded-2xl bg-white p-6 shadow-xl">
      <h2 className="text-lg font-bold">Зураг оруулахын тулд нэвтэрнэ үү</h2>
      <input
        type="email"
        placeholder="И-мэйл"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="rounded-lg border border-slate-300 p-3"
      />
      <input
        type="password"
        placeholder="Нууц үг"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="rounded-lg border border-slate-300 p-3"
      />
      <button
        disabled={loading}
        className="cursor-pointer rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 p-3 font-semibold text-white hover:opacity-90 disabled:opacity-40"
      >
        {loading ? 'Түр хүлээнэ үү...' : 'Нэвтрэх'}
      </button>
      {error && <p className="rounded-lg bg-red-100 p-3 text-sm text-red-800">{error}</p>}
    </form>
  );
}