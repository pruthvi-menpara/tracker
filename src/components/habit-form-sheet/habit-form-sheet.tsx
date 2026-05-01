import { useEffect, useState } from 'react';
import { BottomSheet } from '../bottom-sheet/bottom-sheet';
import { EmojiPicker } from '../emoji-picker/emoji-picker';
import { ColorPicker } from '../color-picker/color-picker';
import { FrequencyPicker } from '../frequency-picker/frequency-picker';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import type { Habit } from '../../db/types';
import type { HabitFrequency } from '../../domain/frequency';
import type { ColorKey } from '../../domain/colors';
import styles from './habit-form-sheet.module.css';

export interface HabitDraft {
  name: string;
  icon: string;
  colorKey: ColorKey;
  frequency: HabitFrequency;
}

interface Props {
  open: boolean;
  mode: 'create' | 'edit';
  initial?: Habit;
  onClose: () => void;
  onSave: (draft: HabitDraft) => Promise<void> | void;
  onArchive?: () => Promise<void> | void;
  onDeleteHard?: () => Promise<void> | void;
}

export function HabitFormSheet({ open, mode, initial, onClose, onSave, onArchive, onDeleteHard: _onDeleteHard }: Props) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('💪');
  const [color, setColor] = useState<ColorKey>('green');
  const [freq, setFreq] = useState<HabitFrequency>({ kind: 'daily' });
  const [confirmDelete, setConfirmDelete] = useState<null | 'archive' | 'hard'>(null);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setName(initial.name);
      setIcon(initial.icon);
      setColor(initial.colorKey);
      setFreq(initial.frequency);
    } else {
      setName('');
      setIcon('💪');
      setColor('green');
      setFreq({ kind: 'daily' });
    }
  }, [open, initial]);

  const canSave = name.trim().length > 0 && name.trim().length <= 40;

  async function save() {
    if (!canSave) return;
    await onSave({ name: name.trim(), icon, colorKey: color, frequency: freq });
    onClose();
  }

  return (
    <>
      <BottomSheet open={open} onClose={onClose} title={mode === 'create' ? 'New habit' : 'Edit habit'}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="habit-name">Name</label>
          <input
            id="habit-name"
            className={styles.input}
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Gym"
          />
        </div>

        <div className={styles.field}>
          <div className={styles.label}>Icon</div>
          <EmojiPicker value={icon} onChange={setIcon} />
        </div>

        <div className={styles.field}>
          <div className={styles.label}>Color</div>
          <ColorPicker value={color} onChange={setColor} />
        </div>

        <div className={styles.field}>
          <div className={styles.label}>Frequency</div>
          <FrequencyPicker value={freq} onChange={setFreq} />
        </div>

        <div className={styles.actions}>
          <button type="button" className={`${styles.btn} ${styles.ghost}`} onClick={onClose}>Cancel</button>
          <button type="button" className={`${styles.btn} ${styles.primary}`} onClick={save} disabled={!canSave}>
            Save
          </button>
        </div>

        {mode === 'edit' && onArchive && (
          <button type="button" className={styles.deleteLink} onClick={() => setConfirmDelete('archive')}>
            Delete habit
          </button>
        )}
      </BottomSheet>

      <ConfirmDialog
        open={confirmDelete === 'archive'}
        title="Delete habit?"
        body="This hides the habit but keeps its history. You can reopen the sheet to delete permanently."
        tone="danger"
        confirmLabel="Archive"
        onConfirm={async () => {
          if (onArchive) await onArchive();
          setConfirmDelete(null);
          onClose();
        }}
        onCancel={() => setConfirmDelete(null)}
      />
    </>
  );
}
