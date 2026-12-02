// Parent-facing guidance (English). Keyed by an exercise's phonemeFocus.
export const SOUND_TIPS = {
  '/b/': 'Press lips together, then pop them open with the voice on — like a tiny balloon pop.',
  '/p/': 'Lips together, then a puff of air with no voice. Hold a tissue in front: it should flutter.',
  '/m/': 'Close the lips and hum — feel the buzz on the lips together.',
  '/d/': 'Tongue tip taps the bump just behind the top teeth, voice on.',
  '/k/': 'Back of the tongue lifts to the roof of the mouth — play "k-k-k" like a ticking clock.',
  '/f/': 'Top teeth rest gently on the bottom lip, then blow air out like a soft wind.',
  '/fr/': 'Start with /f/ (teeth on lip), then slide into a growly /r/: "ffff-rog".',
  '/gr/': 'A /g/ from the back of the throat sliding into /r/ — like a friendly growl.',
  '/r/': 'Pull the tongue back, lips a little round, and growl like a lion: "rrr".',
  '/l/': 'Tongue tip up behind the top teeth and sing "la-la-la".',
  '/w/': 'Round the lips like blowing a kiss, then open them: "woo".',
  '/h/': 'Breathe out like fogging up a mirror: "hhh".',
  '/dʒ/': 'Like the "j" in "jump": lips slightly forward, the tongue taps then slides.',
};
export const DEFAULT_TIP = 'Say the word slowly together three times, then let your child try alone. Praise every try.';

export const HOME_IDEAS = [
  'Keep practice short and happy: 5–10 minutes a day beats one long session.',
  'Repeat words in daily life — point at the dog, the ball, the water — and wait for your child to say them.',
  'Model, don’t correct: if a word comes out wrong, say it back clearly and cheerfully ("Yes, a rabbit!").',
  'Celebrate effort as much as accuracy. Confidence helps speech grow.',
];

export const SOUND_STATUS = {
  STRONG: { label: 'Strong', cls: 'bg-leaf-light text-leaf-dark' },
  WORKING: { label: 'Getting there', cls: 'bg-sun-light text-sun-dark' },
  PRACTICE: { label: 'Needs practice', cls: 'bg-coral-light text-coral-dark' },
  NEW: { label: 'Not tried yet', cls: 'bg-cloud text-ink-soft' },
};
