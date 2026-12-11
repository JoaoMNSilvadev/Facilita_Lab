import { ShieldCheck, User, Hash, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { obterSessao } from '../services/sessao';
import { PERFIS, labelDe } from '../constants/enums';
import { Card } from '../components/Card';
import { PerfilBadge } from '../components/PerfilBadge';

export function Perfil() {
  const auth = useAuth();
  const sessao = obterSessao() ?? {};

  const nome = auth?.nome ?? sessao?.nome ?? '—';
  const perfil = auth?.perfil ?? sessao?.perfil ?? '';
  const id = auth?.id ?? sessao?.id ?? '—';
  const email = auth?.email ?? sessao?.email ?? '';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Meu Perfil</h1>
        <p className="text-sm text-muted mt-1">
          Informações da sua sessão ativa no sistema (somente leitura)
        </p>
      </div>

      <Card titulo="Dados da conta">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-lg bg-canvas border border-line flex items-start gap-3">
            <User className="w-5 h-5 text-accent shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-muted">Nome</p>
              <p className="text-sm font-medium text-ink mt-0.5">{nome || '—'}</p>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-line flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-accent shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-muted">Perfil de acesso</p>
              <div className="mt-1">
                {perfil ? (
                  <PerfilBadge perfil={perfil} />
                ) : (
                  <span className="text-sm font-medium text-ink">—</span>
                )}
              </div>
              {perfil && (
                <p className="text-xs text-muted mt-1">{labelDe(PERFIS, perfil)}</p>
              )}
            </div>
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-line flex items-start gap-3">
            <Hash className="w-5 h-5 text-accent shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-muted">Identificador (ID)</p>
              <p className="text-sm font-medium text-ink mt-0.5">{id !== '' && id != null ? id : '—'}</p>
            </div>
          </div>

          {email && (
            <div className="p-4 rounded-lg bg-canvas border border-line flex items-start gap-3">
              <Mail className="w-5 h-5 text-accent shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-muted">E-mail</p>
                <p className="text-sm font-medium text-ink mt-0.5 break-all">{email}</p>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}