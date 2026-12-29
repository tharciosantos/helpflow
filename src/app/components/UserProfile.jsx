'use client';

import { useSession, signOut } from 'next-auth/react';
import { LuLogOut, LuBuilding2 } from 'react-icons/lu';

export default function UserProfile() {
  const { data: session } = useSession();

  if (!session) return null;

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <img
          src={session.user.image || '/default-avatar.png'}
          alt={session.user.name}
          className="w-10 h-10 rounded-full border border-border-default"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium truncate text-text-primary" title={session.user.name || undefined}>{session.user.name}</p>
          <p className="text-xs truncate text-text-secondary" title={session.user.email || undefined}>{session.user.email}</p>
          {session.user.companyName && (
            <p className="text-[11px] font-medium mt-0.5 flex items-center gap-1 text-text-subtle" title={session.user.companyName}>
              <LuBuilding2 size={13} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{session.user.companyName}</span>
            </p>
          )}
          <div className="mt-1.5 flex items-center">
            {session.user.role === 'AGENT' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium border border-border-strong bg-subtle text-text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-text-primary" aria-hidden="true" />
                Empresa / Suporte
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium border border-border-default bg-surface text-text-secondary">
                <span className="h-1.5 w-1.5 rounded-full bg-text-secondary" aria-hidden="true" />
                Funcionário
              </span>
            )}
          </div>
        </div>
      </div>
      <button
        data-cy="user-logout"
        onClick={() => signOut({ callbackUrl: '/' })}
        className="w-full flex items-center justify-center gap-2 p-2 rounded-lg text-sm font-medium text-error transition-colors hover:bg-error-soft"
      >
        <LuLogOut />
        <span>Sair da Conta</span>
      </button>
    </div>
  );
}
