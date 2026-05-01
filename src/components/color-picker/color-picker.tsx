import { COLOR_KEYS, type ColorKey } from '../../domain/colors';
import styles from './color-picker.module.css';

interface Props {
  value: ColorKey;
  onChange: (value: ColorKey) => void;
}

export function ColorPicker({ value, onChange }: Props) {
  return (
    <div className={styles.row} role="radiogroup" aria-label="Color">
      {COLOR_KEYS.map((key) => (
        <button
          key={key}
          type="button"
          className={styles.swatch}
          data-color={key}
          aria-pressed={value === key}
          aria-label={key}
          onClick={() => onChange(key)}
        />
      ))}
    </div>
  );
}
