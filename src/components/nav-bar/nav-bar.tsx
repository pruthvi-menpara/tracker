import { NavLink } from 'react-router-dom';
import { Calendar, BarChart3, History, User } from 'lucide-react';
import styles from './nav-bar.module.css';

const tabs = [
  { to: '/today', label: 'Today', Icon: Calendar },
  { to: '/stats', label: 'Stats', Icon: BarChart3 },
  { to: '/history', label: 'History', Icon: History },
  { to: '/profile', label: 'Profile', Icon: User },
];

export function NavBar() {
  return (
    <nav className={styles.bar}>
      {tabs.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={styles.item}
          data-active={undefined}
          aria-label={label}
        >
          {({ isActive }) => (
            <span className={styles.item} data-active={isActive}>
              <span className={styles.icon}>
                <Icon size={20} strokeWidth={isActive ? 2 : 1.5} />
              </span>
              <span className={styles.label}>{label}</span>
              <span className={styles.dot} />
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
