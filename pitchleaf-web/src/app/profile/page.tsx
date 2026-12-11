'use client';

import { FormEvent, KeyboardEvent, useEffect, useState } from 'react';
import { ArrowLeft, Check, Plus, X } from 'lucide-react';
import { useRouter } from 'next/navigation';

type Profile = { name: string; email: string; status: string; skills: string; background: string };

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile>({ name: '', email: '', status: '', skills: '', background: '' });
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/api/profile').then(async (response) => {
      if (!response.ok) { router.replace('/'); return; }
      const data = await response.json();
      if (!data.success) { router.replace('/'); return; }
      const next = data.profile as Profile;
      setProfile(next);
      setSkills(next.skills.split(',').map((skill) => skill.trim()).filter(Boolean));
      setLoading(false);
    }).catch(() => router.replace('/'));
  }, [router]);

  const addSkill = () => {
    const next = skillInput.trim().replace(/,$/, '');
    if (next && !skills.some((skill) => skill.toLowerCase() === next.toLowerCase())) setSkills([...skills, next]);
    setSkillInput('');
  };

  const onSkillKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); addSkill(); }
  };

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true); setMessage('');
    try {
      const response = await fetch('/api/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...profile, skills: skills.join(', ') }) });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not save your profile');
      setProfile(data.profile);
      setMessage('Profile saved. Your details will be used for future pitches.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save your profile'); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="min-h-screen bg-slate-950 text-slate-400 grid place-items-center text-sm">Loading your profile…</div>;

  return <main className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100"><div className="mx-auto max-w-2xl">
    <button onClick={() => router.push('/')} className="mb-6 flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white"><ArrowLeft className="h-4 w-4" />Back to PitchLeaf</button>
    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-2xl sm:p-8">
      <div className="mb-7"><p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">Your profile</p><h1 className="mt-1 text-2xl font-bold text-white">Make every pitch sound like you.</h1><p className="mt-2 text-sm text-slate-400">These details are saved securely to your account and are available whenever you use PitchLeaf.</p></div>
      <form onSubmit={saveProfile} className="space-y-7">
        <section><h2 className="text-sm font-bold text-white">Basic details</h2><p className="mt-1 text-xs text-slate-500">Your identity and contact details.</p><div className="mt-4 grid gap-4 sm:grid-cols-2"><Field label="Full name" value={profile.name} onChange={(name) => setProfile({ ...profile, name })} required /><Field label="Email address" value={profile.email} onChange={() => {}} type="email" disabled /></div></section>
        <section className="border-t border-slate-800 pt-6"><h2 className="text-sm font-bold text-white">Education</h2><p className="mt-1 text-xs text-slate-500">Share your college, degree, or current role.</p><div className="mt-4"><Field label="College / education" value={profile.status} onChange={(status) => setProfile({ ...profile, status })} placeholder="e.g. B.Tech CSE, VIT Vellore" /></div></section>
        <section className="border-t border-slate-800 pt-6"><h2 className="text-sm font-bold text-white">Skills</h2><p className="mt-1 text-xs text-slate-500">Add one skill at a time. Press Enter or comma to create a tag.</p><div className="mt-4 rounded-xl border border-slate-700 bg-slate-950 p-3"><div className="mb-2 flex flex-wrap gap-2">{skills.map((skill) => <span key={skill} className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">{skill}<button type="button" onClick={() => setSkills(skills.filter((item) => item !== skill))} aria-label={`Remove ${skill}`}><X className="h-3.5 w-3.5" /></button></span>)}</div><div className="flex gap-2"><input value={skillInput} onChange={(event) => setSkillInput(event.target.value)} onKeyDown={onSkillKeyDown} placeholder="e.g. React" className="min-w-0 flex-1 bg-transparent px-1 py-1 text-sm outline-none placeholder:text-slate-600" /><button type="button" onClick={addSkill} className="rounded-lg bg-slate-800 px-2.5 text-emerald-400 hover:bg-slate-700" aria-label="Add skill"><Plus className="h-4 w-4" /></button></div></div></section>
        <section className="border-t border-slate-800 pt-6"><h2 className="text-sm font-bold text-white">About you</h2><textarea value={profile.background} onChange={(event) => setProfile({ ...profile, background: event.target.value })} rows={4} placeholder="Briefly describe your projects, interests, and achievements." className="mt-4 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm outline-none placeholder:text-slate-600 focus:border-emerald-500" /></section>
        {message && <p className="rounded-lg bg-emerald-500/10 p-3 text-xs text-emerald-300">{message}</p>}
        <button disabled={saving} className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50"><Check className="h-4 w-4" />{saving ? 'Saving…' : 'Save profile'}</button>
      </form>
    </div>
  </div></main>;
}

function Field({ label, value, onChange, type = 'text', placeholder, required, disabled }: { label: string; value: string; onChange: (value: string) => void; type?: string; placeholder?: string; required?: boolean; disabled?: boolean }) {
  return <label className="block text-xs font-semibold text-slate-300">{label}<input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} disabled={disabled} className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-600 focus:border-emerald-500 disabled:cursor-not-allowed disabled:text-slate-500" /></label>;
}
