'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { categoryName } from '@/lib/format';
import type { Category, Lang, PublicUser } from '@/lib/types';
import { api } from './api-client';
import { translate, type TKey } from './i18n';

export type CategoryLite = Pick<Category, 'id' | 'name' | 'nameFr' | 'namePidgin'>;

type WorkspaceValue = {
  user: PublicUser;
  setUser: (user: PublicUser) => void;
  t: (key: TKey, vars?: Record<string, string | number>) => string;
  lang: Lang;
  lowData: boolean;
  catNameOf: (category: CategoryLite | undefined) => string;
  catName: (categoryId: string, categories: CategoryLite[]) => string;
  updateMe: (patch: { lang?: Lang; lowData?: boolean; remindersEnabled?: boolean; nickname?: string }) => Promise<PublicUser>;
};

const WorkspaceContext = createContext<WorkspaceValue | null>(null);

export function WorkspaceProvider({ initialUser, children }: { initialUser: PublicUser; children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser>(initialUser);
  const lang = user.lang;

  useEffect(() => {
    document.documentElement.dataset.lowData = user.lowData ? 'true' : 'false';
    document.documentElement.lang = lang === 'fr' ? 'fr' : 'en';
  }, [user.lowData, lang]);

  const updateMe = useCallback<WorkspaceValue['updateMe']>(async (patch) => {
    const res = await api<{ user: PublicUser }>('auth/me', { method: 'PATCH', body: patch });
    setUser(res.user);
    return res.user;
  }, []);

  const value = useMemo<WorkspaceValue>(() => {
    const t: WorkspaceValue['t'] = (key, vars) => translate(lang, key, vars);
    return {
      user,
      setUser,
      t,
      lang,
      lowData: user.lowData,
      catNameOf: (category) => (category ? categoryName(category, lang) : ''),
      catName: (categoryId, categories) => {
        const found = categories.find((c) => c.id === categoryId);
        return found ? categoryName(found, lang) : categoryId;
      },
      updateMe,
    };
  }, [user, lang, updateMe]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
