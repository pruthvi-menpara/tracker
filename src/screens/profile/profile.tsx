import { useRef, useState } from 'react';
import { SegmentedControl } from '../../components/segmented-control/segmented-control';
import { ConfirmDialog } from '../../components/confirm-dialog/confirm-dialog';
import { useSettings } from '../../hooks/use-settings';
import { exportAll, importAll, resetAll } from '../../db/backup';
import styles from './profile.module.css';

export function ProfileScreen() {
  const { settings, update } = useSettings();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<object | null>(null);
  const [confirmReset, setConfirmReset] = useState<'once' | 'twice' | null>(null);
  const [nameDraft, setNameDraft] = useState(settings.userName ?? '');

  async function handleExport() {
    const blob = await exportAll();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `habitflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function handleImportPick() {
    fileRef.current?.click();
  }

  async function onFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    try {
      setPendingImport(JSON.parse(text));
    } catch {
      alert('Not a valid JSON backup file.');
    }
  }

  async function confirmImport() {
    if (!pendingImport) return;
    try {
      await importAll(pendingImport);
      setPendingImport(null);
      window.location.reload();
    } catch (err) {
      alert((err as Error).message);
    }
  }

  async function confirmFinalReset() {
    await resetAll();
    window.location.reload();
  }

  return (
    <div className={styles.screen}>
      <div className={styles.header}>
        <div className={styles.title}>Profile</div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionTitle}>You</div>
        <div className={styles.avatarRow}>
          <div className={styles.avatar}>
            {(settings.userName?.trim().slice(0, 2).toUpperCase()) || '·'}
          </div>
          <input
            className={styles.nameInput}
            value={nameDraft}
            placeholder="Display name"
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={() => update({ userName: nameDraft.trim() || null })}
          />
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionTitle}>Preferences</div>
        <div className={styles.row}>
          <span className={styles.label}>Theme</span>
          <div style={{ width: 220 }}>
            <SegmentedControl<'system' | 'light' | 'dark'>
              value={settings.theme}
              onChange={(v) => update({ theme: v })}
              options={[
                { value: 'system', label: 'System' },
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
          </div>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Week starts on</span>
          <div style={{ width: 220 }}>
            <SegmentedControl<'mon' | 'sun'>
              value={settings.weekStartsOn}
              onChange={(v) => update({ weekStartsOn: v })}
              options={[
                { value: 'mon', label: 'Monday' },
                { value: 'sun', label: 'Sunday' },
              ]}
            />
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionTitle}>Data</div>
        <div className={styles.btnRow}>
          <button type="button" className={styles.btn} onClick={handleExport}>Export</button>
          <button type="button" className={styles.btn} onClick={handleImportPick}>Import</button>
        </div>
        <div className={styles.btnRow}>
          <button type="button" className={`${styles.btn} ${styles.danger}`} onClick={() => setConfirmReset('once')}>
            Reset all data
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          style={{ display: 'none' }}
          onChange={onFilePicked}
        />
      </div>

      <div className={styles.about}>HabitFlow · local-first · v0.1.0</div>

      <ConfirmDialog
        open={pendingImport !== null}
        title="Replace all data?"
        body="Importing overwrites every habit, completion, and setting. This cannot be undone."
        tone="danger"
        confirmLabel="Replace"
        onConfirm={confirmImport}
        onCancel={() => setPendingImport(null)}
      />

      <ConfirmDialog
        open={confirmReset === 'once'}
        title="Reset all data?"
        body="This deletes every habit and completion. You'll start over."
        tone="danger"
        confirmLabel="Continue"
        onConfirm={() => setConfirmReset('twice')}
        onCancel={() => setConfirmReset(null)}
      />
      <ConfirmDialog
        open={confirmReset === 'twice'}
        title="Really reset?"
        body="Last chance. Export first if you want a backup."
        tone="danger"
        confirmLabel="Delete everything"
        onConfirm={confirmFinalReset}
        onCancel={() => setConfirmReset(null)}
      />
    </div>
  );
}
