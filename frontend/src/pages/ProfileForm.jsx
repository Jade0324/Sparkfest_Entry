import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { AVATAR_KEYS, avatarFor } from '../lib/avatars';
import { translate } from '../lib/i18n';
import { useApp } from '../context/AppContext';
import { Avatar, Button, LoadingLoro, Modal, Screen, TopBar } from '../components/ui';

export default function ProfileForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { childId, setChildId, setChild } = useApp();

  const [form, setForm] = useState({ name: '', age: 6, avatar: 'parrot', language: 'EN', speechRate: 0.85 });
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // The form speaks the language being chosen
  const t = (k, v) => translate(form.language, k, v);

  useEffect(() => {
    if (!editing) return;
    api.children
      .get(id)
      .then((c) =>
        setForm({ name: c.name, age: c.age ?? 6, avatar: c.avatar ?? 'parrot', language: c.language, speechRate: c.speechRate }),
      )
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [editing, id]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const save = async () => {
    if (!form.name.trim()) {
      setError(`${t('name')}?`);
      return;
    }
    setSaving(true);
    setError('');
    try {
      const saved = editing ? await api.children.update(id, form) : await api.children.create(form);
      if (!editing || Number(id) === childId) {
        setChildId(saved.id);
        setChild(saved);
        navigate('/home');
      } else {
        navigate('/profiles');
      }
    } catch (e) {
      setError(e.message);
      setSaving(false);
    }
  };

  const remove = async () => {
    await api.children.remove(id);
    if (Number(id) === childId) setChildId(null);
    navigate('/profiles');
  };

  const a = avatarFor(form.avatar);

  return (
    <Screen>
      <TopBar title={editing ? t('editProfile') : t('newProfile')} onBack={() => navigate('/profiles')} />
      {loading ? (
        <LoadingLoro />
      ) : (
        <div className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-5 pb-10">
          <div className="flex flex-col items-center pt-2">
            <div className={`rounded-[42%] p-2 ring-4 ${a.ring}`}>
              <Avatar avatar={form.avatar} size={104} className="animate-pop" key={form.avatar} />
            </div>
          </div>

          <label className="block">
            <span className="mb-1.5 block font-display text-sm font-semibold text-ink-soft">{t('name')}</span>
            <input
              value={form.name}
              onChange={(e) => set({ name: e.target.value })}
              maxLength={60}
              autoFocus={!editing}
              placeholder="Juan"
              className="w-full rounded-2xl border-2 border-ink/10 bg-white px-4 py-3.5 font-display text-xl font-semibold outline-none transition-colors focus:border-loro"
            />
          </label>

          <div>
            <span className="mb-1.5 block font-display text-sm font-semibold text-ink-soft">{t('age')}</span>
            <div className="flex items-center justify-between rounded-2xl border-2 border-ink/10 bg-white p-2">
              <Button variant="white" size="sm" aria-label="-" onClick={() => set({ age: Math.max(2, form.age - 1) })}>
                <Minus size={18} strokeWidth={3} />
              </Button>
              <span className="font-display text-3xl font-bold text-loro">{form.age}</span>
              <Button variant="white" size="sm" aria-label="+" onClick={() => set({ age: Math.min(12, form.age + 1) })}>
                <Plus size={18} strokeWidth={3} />
              </Button>
            </div>
          </div>

          <div>
            <span className="mb-1.5 block font-display text-sm font-semibold text-ink-soft">{t('pickAvatar')}</span>
            <div className="grid grid-cols-6 gap-2">
              {AVATAR_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-label={key}
                  onClick={() => set({ avatar: key })}
                  className={`rounded-[38%] p-0.5 transition-transform ${form.avatar === key ? `scale-110 ring-4 ${avatarFor(key).ring}` : 'opacity-80 hover:scale-105'}`}
                >
                  <Avatar avatar={key} size={46} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block font-display text-sm font-semibold text-ink-soft">{t('language')}</span>
            <div className="grid grid-cols-2 gap-3">
              {[
                { code: 'EN', label: 'English', flag: 'EN' },
                { code: 'TL', label: 'Tagalog', flag: 'TL' },
              ].map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => set({ language: l.code })}
                  className={`btn-3d flex-col gap-1 py-3 text-lg ${
                    form.language === l.code
                      ? 'bg-loro text-white [--btn-shadow:var(--color-loro-dark)]'
                      : 'border-2 border-ink/10 bg-white text-ink [--btn-shadow:rgba(27,37,80,0.12)]'
                  }`}
                >
                  <span className="rounded-lg bg-current/15 px-2 py-0.5 text-sm font-bold">{l.flag}</span>
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-center font-semibold text-coral">{error}</p>}

          <Button variant="leaf" size="lg" className="w-full" onClick={save} disabled={saving}>
            {saving ? t('saving') : t('save')}
          </Button>

          {editing && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="mx-auto flex items-center gap-2 font-display font-semibold text-coral"
            >
              <Trash2 size={18} /> {t('deleteProfile')}
            </button>
          )}
        </div>
      )}

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)}>
        <p className="mb-5 text-center font-display text-xl font-semibold">
          {t('deleteProfile')} — {form.name}?
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="white" onClick={() => setConfirmDelete(false)}>
            {t('cancel')}
          </Button>
          <Button variant="coral" onClick={remove}>
            {t('deleteProfile')}
          </Button>
        </div>
      </Modal>
    </Screen>
  );
}
