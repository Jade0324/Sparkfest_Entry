import { useCallback, useEffect, useRef, useState } from 'react';

const SpeechCtor = typeof window !== 'undefined'
  ? window.SpeechRecognition || window.webkitSpeechRecognition
  : null;

/**
 * Browser speech-to-text (Chrome/Edge). One utterance per listen():
 *   const text = await listen()  → final transcript ('' if nothing heard)
 *   stop()                       → end early (resolves listen with what was heard)
 */
export default function useSpeechRecognition(locale = 'en-US') {
  const [interim, setInterim] = useState('');
  const [error, setError] = useState(null);
  const recRef = useRef(null);
  const pendingRef = useRef(null);

  const stop = useCallback(() => {
    try {
      recRef.current?.stop();
    } catch {
      /* already stopped */
    }
  }, []);

  const listen = useCallback(
    () =>
      new Promise((resolve) => {
        if (!SpeechCtor) {
          resolve(null);
          return;
        }
        try {
          recRef.current?.abort();
        } catch {
          /* ignore */
        }
        const rec = new SpeechCtor();
        rec.lang = locale;
        rec.continuous = false;
        rec.interimResults = true;
        rec.maxAlternatives = 1;
        recRef.current = rec;

        let finalText = '';
        let lastInterim = '';
        pendingRef.current = resolve;
        setInterim('');
        setError(null);

        rec.onresult = (event) => {
          let inter = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const t = event.results[i][0].transcript;
            if (event.results[i].isFinal) finalText += `${t} `;
            else inter += t;
          }
          lastInterim = inter;
          setInterim((finalText + inter).trim());
        };
        rec.onerror = (e) => {
          if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setError('mic-blocked');
          else if (e.error !== 'no-speech' && e.error !== 'aborted') setError(e.error);
        };
        rec.onend = () => {
          const text = (finalText || lastInterim).trim();
          if (pendingRef.current === resolve) pendingRef.current = null;
          resolve(text);
        };
        try {
          rec.start();
        } catch {
          resolve('');
        }
      }),
    [locale],
  );

  useEffect(
    () => () => {
      try {
        recRef.current?.abort();
      } catch {
        /* ignore */
      }
    },
    [],
  );

  return { listen, stop, interim, error, supported: Boolean(SpeechCtor) };
}
