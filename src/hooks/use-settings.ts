import { useCallback, useEffect, useState } from 'react';
import { getSetting, setSetting } from '../db/queries';
import type { SettingsShape } from '../db/types';

const DEFAULTS: SettingsShape = {
  userName: null,
  onboardedAt: null,
  theme: 'system',
  weekStartsOn: 'mon',
  schemaVersion: 1,
};

export function useSettings() {
  const [settings, setSettings] = useState<SettingsShape>(DEFAULTS);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [userName, onboardedAt, theme, weekStartsOn, schemaVersion] = await Promise.all([
      getSetting('user_name'),
      getSetting('onboarded_at'),
      getSetting('theme'),
      getSetting('week_starts_on'),
      getSetting('schema_version'),
    ]);
    setSettings({
      userName,
      onboardedAt,
      theme: (theme as SettingsShape['theme']) ?? 'system',
      weekStartsOn: (weekStartsOn as SettingsShape['weekStartsOn']) ?? 'mon',
      schemaVersion: schemaVersion ? Number(schemaVersion) : 1,
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const update = useCallback(
    async (patch: Partial<SettingsShape>) => {
      const writes: Promise<void>[] = [];
      if (patch.userName !== undefined) writes.push(setSetting('user_name', patch.userName ?? ''));
      if (patch.onboardedAt !== undefined)
        writes.push(setSetting('onboarded_at', patch.onboardedAt ?? ''));
      if (patch.theme !== undefined) writes.push(setSetting('theme', patch.theme));
      if (patch.weekStartsOn !== undefined)
        writes.push(setSetting('week_starts_on', patch.weekStartsOn));
      await Promise.all(writes);
      await refresh();
    },
    [refresh],
  );

  return { settings, loading, update, refresh };
}
