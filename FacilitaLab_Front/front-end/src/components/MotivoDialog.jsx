import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { ApiError } from '../services/api';

const MAX_PADRAO = 500;

export function MotivoDialog({
  aberto,
  titulo = 'Confirmar ação',
  descricao,
  max = MAX_PADRAO,
  label = 'Motivo',
  placeholder = 'Descreva o motivo…',
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  carregando = false,
  onConfirmar,
  onCancelar,
}) {
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [abertoAnterior, setAbertoAnterior] = useState(aberto);

  if (aberto !== abertoAnterior) {
    setAbertoAnterior(aberto);
    if (aberto) {
      setTexto('');
      setErro('');
    }
  }

  useEffect(() => {
    if (!aberto) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !carregando) {
        onCancelar?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aberto, carregando, onCancelar]);

  if (!aberto) return null;

  function handleCancelar() {
    if (carregando) return;
    onCancelar?.();
  }

  async function handleConfirmar(e) {
    e.preventDefault();
    if (carregando) return;
    const trimmed = texto.trim();
    if (!trimmed) {
      setErro('O motivo é obrigatório.');
      return;
    }
    setErro('');
    try {
      await onConfirmar?.(trimmed);
    } catch (err) {
      setErro(err instanceof ApiError ? (err.mensagens[0] ?? 'Erro ao confirmar.') : 'Erro ao confirmar.');
    }
  }

  const podeConfirmar = texto.trim().length > 0 && !carregando;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
      onClick={handleCancelar}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-card border border-line rounded-2xl shadow-card w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-amber-500 shrink-0" />
          <div className="flex-1">
            <h3 className="text-ink font-semibold text-base">{titulo}</h3>
            {descricao && <p className="text-muted text-sm mt-2">{descricao}</p>}
          </div>
        </div>

        <form onSubmit={handleConfirmar} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-bold text-muted uppercase mb-2">{label}</label>
            <textarea
              value={texto}
              onChange={(e) => { setTexto(e.target.value); if (erro) setErro(''); }}
              placeholder={placeholder}
              maxLength={max}
              rows={4}
              autoFocus
              disabled={carregando}
              className={`w-full px-3 py-2.5 bg-input border rounded-lg text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent text-sm resize-none ${erro ? 'border-danger' : 'border-line'}`}
            />
            <div className="flex justify-between mt-1">
              <p className="text-xs text-danger">{erro}</p>
              <p className="text-xs text-muted">{texto.length}/{max}</p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleCancelar}
              disabled={carregando}
              className="px-4 py-2 rounded-lg text-ink border border-line hover:bg-canvas disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {textoCancelar}
            </button>
            <button
              type="submit"
              disabled={!podeConfirmar}
              className="px-4 py-2 rounded-lg text-white inline-flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed bg-accent hover:bg-accent-strong"
            >
              {carregando && <Loader2 className="w-4 h-4 animate-spin" />}
              {carregando ? 'Processando…' : textoConfirmar}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}