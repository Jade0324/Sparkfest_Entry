import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Music, ShieldCheck, Users, Volume2, Volume1 } from 'lucide-react';
import { api } from '../lib/api';
import useLoro from '../hooks/useLoro';
import { useApp } from '../context/AppContext';
import { Avatar, Button, Card, Loro, Screen, TopBar } from '../components/ui';

function Toggle({ on, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${on ? 'bg-leaf' : 'bg-ink/15'}`}
    >
      <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'left-7' : 'left-1'}`} />
    </button>
  );
}

export default function Settings() {
  const navigate = useNavigate();
  const { child, setChild, settings, updateSettings, t } = useApp();
  const { speak, isSpeaking } = useLoro();
  const [rate, setRate] = useState(child.speechRate);
  const [voice, setVoice] = useState(null);

  useEffect(() => {
    api.tts.status().then(setVoice).catch(() => setVoice({ available: false }));
  }, []);

  const save = async (patch) => setChild(await api.children.settings(child.id, patch));

  const commitRate = () => {
    if (rate !== child.speechRate) save({ speechRate: rate });
  };

  return (
    <Screen>
      <TopBar title={t('settings')} onBack={() => navigate('/home')} />
      <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-5 pb-10">
        <Card className="flex items-center gap-3 p-4">
          <Avatar avatar={child.avatar} size={64} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-2xl font-bold">{child.name}</p>
            <p className="text-sm font-semibold text-ink-soft">
              {child.age ? `${child.age} yrs · ` : ''}
              {child.language === 'TL' ? 'Tagalog' : 'English'}
            </p>
          </div>
          <Button variant="white" size="sm" onClick={() => navigate(`/profiles/${child.id}/edit`)}>
            {t('editProfile')}
          </Button>
        </Card>

        <Card className="p-4">
          <p className="mb-2 font-display font-semibold text-ink-soft">{t('language')}</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { code: 'EN', label: 'English', flag: 'EN' },
              { code: 'TL', label: 'Tagalog', flag: 'TL' },
            ].map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => l.code !== child.language && save({ language: l.code })}
                className={`btn-3d gap-2 py-3 text-lg ${
                  child.language === l.code
                    ? 'bg-loro text-white [--btn-shadow:var(--color-loro-dark)]'
                    : 'border-2 border-ink/10 bg-white text-ink [--btn-shadow:rgba(27,37,80,0.12)]'
                }`}
              >
                <span className="rounded-lg bg-current/15 px-2 py-0.5 text-sm font-bold">{l.flag}</span> {l.label}
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center gap-2">
            <Volume2 size={20} className="text-loro" />
            <p className="flex-1 font-display font-semibold">{t('speechSpeed')}</p>
            <span className="font-display font-bold text-loro">{rate.toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="1.5"
            step="0.05"
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            onPointerUp={commitRate}
            onKeyUp={commitRate}
            className="w-full accent-loro"
            aria-label={t('speechSpeed')}
          />
          <div className="mb-3 flex justify-between text-xs font-semibold text-ink-soft">
            <span>🐢 {t('slower')}</span>
            <span>{t('faster')} 🐇</span>
          </div>
          <Button variant="white" className="w-full" onClick={() => speak(t('testVoiceLine'))} disabled={isSpeaking}>
            <Loro pose="talk" size={30} /> {t('testVoice')}
          </Button>
          {voice && (
            <p className={`mt-3 text-center text-xs font-semibold ${voice.available ? 'text-leaf-dark' : 'text-mango-dark'}`}>
              {t('voiceStatus')}:{' '}
              {!voice.available ? t('voiceBrowser') : voice.provider === 'elevenlabs' ? 'ElevenLabs ✓' : t('voiceGemini')}
            </p>
          )}
        </Card>

        <Card className="divide-y-2 divide-ink/5">
          <div className="flex items-center gap-3 p-4">
            <Volume1 size={22} className="shrink-0 text-mango" />
            <p className="flex-1 font-display font-semibold">{t('soundEffects')}</p>
            <Toggle on={settings.sound} onChange={(v) => updateSettings({ sound: v })} label={t('soundEffects')} />
          </div>
          <div className="flex items-center gap-3 p-4">
            <Music size={22} className="shrink-0 text-grape" />
            <p className="flex-1 font-display font-semibold">{t('music')}</p>
            <Toggle on={settings.music} onChange={(v) => updateSettings({ music: v })} label={t('music')} />
          </div>
        </Card>

        <button type="button" onClick={() => navigate('/parents')} className="sticker flex w-full items-center gap-3 p-4 text-left">
          <ShieldCheck size={24} className="text-grape" />
          <span className="flex-1">
            <span className="block font-display font-semibold">{t('grownUps')}</span>
            <span className="block text-xs font-semibold text-ink-soft">Report · voice diary · daily goal · AI listening</span>
          </span>
          <ChevronRight size={20} className="text-ink-soft" />
        </button>

        <Card className="divide-y-2 divide-ink/5">
          <button type="button" onClick={() => navigate('/profiles')} className="flex w-full items-center gap-3 p-4 text-left">
            <Users size={22} className="text-mango" />
            <span className="flex-1 font-display font-semibold">{t('switchProfile')}</span>
            <ChevronRight size={20} className="text-ink-soft" />
          </button>
          <div className="flex items-center gap-3 p-4">
            <Loro pose="head" size={34} />
            <div className="flex-1">
              <p className="font-display font-semibold">{t('about')}</p>
              <p className="text-xs font-semibold text-ink-soft">v4.0 · SparkFest 2026 · Team 4Ps</p>
            </div>
          </div>
        </Card>
      </div>
    </Screen>
  );
}
