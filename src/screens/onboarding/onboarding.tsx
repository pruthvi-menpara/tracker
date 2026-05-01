import { useState } from 'react';
import { insertHabit } from '../../db/queries';
import type { Habit } from '../../db/types';
import styles from './onboarding.module.css';

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const SAMPLE_HABITS: Omit<Habit, 'id' | 'createdAt'>[] = [
  { name: 'Outside Food', icon: '🍔', colorKey: 'amber', frequency: { kind: 'daily' }, sortOrder: 0, archivedAt: null },
  { name: 'Gym',          icon: '💪', colorKey: 'green', frequency: { kind: 'weekly_n', n: 4 }, sortOrder: 1, archivedAt: null },
];

interface Props {
  onComplete: () => Promise<void>;
}

export function OnboardingScreen({ onComplete }: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [busy, setBusy] = useState(false);

  async function finish(seed: boolean) {
    if (busy) return;
    setBusy(true);
    if (seed) {
      for (const h of SAMPLE_HABITS) {
        await insertHabit({ ...h, id: uuid(), createdAt: new Date().toISOString() });
      }
    }
    await onComplete();
  }

  if (step === 1) {
    return (
      <div className={styles.screen}>
        <div className={styles.brand}>HabitFlow</div>
        <div style={{ flex: 1 }} />
        <div className={styles.title}>Track the habits that shape your days.</div>
        <div className={styles.sub}>Quick toggles, streak math done for you, everything stays on your phone.</div>
        <div className={styles.actions}>
          <button type="button" className={`${styles.btn} ${styles.primary}`} onClick={() => setStep(2)}>
            Next
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.screen}>
      <div className={styles.brand}>HabitFlow</div>
      <div className={styles.title} style={{ marginTop: 32 }}>Start with examples?</div>
      <div className={styles.sub}>You can change or delete them anytime.</div>
      <div className={styles.seedCards}>
        <button type="button" className={styles.seedCard} onClick={() => finish(true)} disabled={busy}>
          <div className={styles.seedTitle}>Use sample habits</div>
          <div className={styles.seedBody}>Outside Food 🍔 · Daily · Gym 💪 · 4× per week</div>
        </button>
        <button type="button" className={styles.seedCard} onClick={() => finish(false)} disabled={busy}>
          <div className={styles.seedTitle}>Start blank</div>
          <div className={styles.seedBody}>Add your own habits from scratch.</div>
        </button>
      </div>
    </div>
  );
}
