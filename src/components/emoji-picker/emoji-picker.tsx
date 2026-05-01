import styles from './emoji-picker.module.css';

const EMOJIS = [
  '💪', '🏃', '🧘', '🚴', '🏊', '⚽', '🥗', '🍔', '💧', '☕',
  '📚', '✍️', '🧠', '🎧', '🎸', '🎨', '🧹', '🛏️', '🪥', '🧴',
  '💼', '💻', '📞', '🌱', '🌳', '🐕', '🚭', '🍷', '💊', '😴',
];

interface Props {
  value: string;
  onChange: (emoji: string) => void;
}

export function EmojiPicker({ value, onChange }: Props) {
  return (
    <div className={styles.row} role="radiogroup" aria-label="Icon">
      {EMOJIS.map((e) => (
        <button
          key={e}
          type="button"
          className={styles.item}
          aria-pressed={value === e}
          onClick={() => onChange(e)}
        >
          {e}
        </button>
      ))}
    </div>
  );
}
