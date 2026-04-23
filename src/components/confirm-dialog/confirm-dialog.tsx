import styles from './confirm-dialog.module.css';

interface Props {
  open: boolean;
  title: string;
  body?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  onConfirm,
  onCancel,
}: Props) {
  if (!open) return null;
  return (
    <div className={styles.scrim} onClick={onCancel}>
      <div className={styles.dialog} role="alertdialog" onClick={(e) => e.stopPropagation()}>
        <div className={styles.title}>{title}</div>
        {body && <div className={styles.body}>{body}</div>}
        <div className={styles.row}>
          <button type="button" className={`${styles.btn} ${styles.cancel}`} onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`${styles.btn} ${tone === 'danger' ? styles.danger : styles.primary}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
