import { useEffect, useState } from 'react';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { listarUsuariosPorPerfil } from '../services/usuarioService';
import { ApiError } from '../services/api';

export function AprovarTriagemDialog({ aberto, onConfirmar, onCancelar, carregando }) {
  const [cadistaId, setCadistaId] = useState('');
  const [cadistas, setCadistas] = useState([]);
  const [carregandoCadistas, setCarregandoCadistas] = useState(false);
  const [erroCarrega, setErroCarrega] = useState('');

  useEffect(() => {
    if (!aberto) return;
    let cancelado = false;
    (async () => {
      setCadistaId('');
      setCarregandoCadistas(true);
      setErroCarrega('');
      try {
        const lista = await listarUsuariosPorPerfil('CADISTA');
        if (!cancelado) setCadistas(Array.isArray(lista) ? lista : []);
      } catch (err) {
        if (!cancelado) {
          setErroCarrega(err instanceof ApiError ? err.mensagens[0] : 'Erro ao carregar cadistas.');
        }
      } finally {
        if (!cancelado) setCarregandoCadistas(false);
      }
    })();
    return () => { cancelado = true; };
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    const onKey = (e) => { if (e.key === 'Escape') onCancelar?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aberto, onCancelar]);

  if (!aberto) return null;

  function confirmar() {
    onConfirmar(cadistaId || null);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={onCancelar} role="dialog" aria-modal="true">
      <div className="bg-card border border-line rounded-2xl shadow-card w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-success shrink-0" />
          <div className="flex-1">
            <h3 className="text-ink font-semibold text-base">Aprovar triagem</h3>
            <p className="text-muted text-sm mt-2">
              O pedido será enviado para análise. Você pode atribuir um cadista agora (opcional).
            </p>
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-bold text-muted uppercase mb-2">Cadista (opcional)</label>
          {carregandoCadistas ? (
            <div className="flex items-center gap-2 text-sm text-muted py-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Carregando cadistas…
            </div>
          ) : erroCarrega ? (
            <p className="text-xs text-danger">{erroCarrega}</p>
          ) : (
            <select
              value={cadistaId}
              onChange={(e) => setCadistaId(e.target.value)}
              className="w-full px-3 py-2.5 bg-input border border-line rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-accent text-sm"
            >
              <option value="">Sem cadista atribuído</option>
              {cadistas.map((c) => (
                <option key={c.id} value={String(c.id)}>{c.nome}</option>
              ))}
            </select>
          )}
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            type="button"
            onClick={onCancelar}
            disabled={carregando}
            className="px-4 py-2 rounded-lg text-ink border border-line hover:bg-canvas disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={confirmar}
            disabled={carregando || carregandoCadistas}
            className="px-4 py-2 rounded-lg text-white inline-flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed bg-accent hover:bg-accent-strong"
          >
            {carregando && <Loader2 className="w-4 h-4 animate-spin" />}
            {carregando ? 'Aprovando…' : 'Aprovar'}
          </button>
        </div>
      </div>
    </div>
  );
}