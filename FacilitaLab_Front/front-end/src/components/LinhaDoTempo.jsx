import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { buscarLinhaDoTempo } from '../services/pedidoService';
import { ApiError } from '../services/api';
import { TIPOS_EVENTO, badgeDe, labelDe, traduzirEstados } from '../constants/enums';
import { formatarDataHora } from '../utils/formatadores';
import { PerfilBadge } from './PerfilBadge';

function ordenarEventos(lista) {
  return lista
    .map((evento, posicao) => ({ evento, posicao }))
    .sort((a, b) => {
      const porData = (b.evento.dataHora ?? '').localeCompare(a.evento.dataHora ?? '');
      if (porData !== 0) return porData;
      const criacaoA = a.evento.tipo === 'CRIACAO';
      const criacaoB = b.evento.tipo === 'CRIACAO';
      if (criacaoA !== criacaoB) return criacaoA ? 1 : -1;
      return b.posicao - a.posicao;
    })
    .map((item) => item.evento);
}

export function LinhaDoTempo({ pedidoId, versao = 0 }) {
  const [eventos, setEventos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;

    async function buscar() {
      try {
        const lista = await buscarLinhaDoTempo(pedidoId);
        if (!ativo) return;
        setEventos(Array.isArray(lista) ? lista : []);
        setErro('');
      } catch (err) {
        if (!ativo) return;
        setErro(err instanceof ApiError ? err.mensagens[0] : 'Erro ao carregar a linha do tempo.');
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    buscar();
    return () => {
      ativo = false;
    };
  }, [pedidoId, versao, tentativa]);

  function tentarNovamente() {
    setErro('');
    setCarregando(true);
    setTentativa((t) => t + 1);
  }

  if (carregando) {
    return (
      <div className="flex items-center gap-2 py-4 text-sm text-muted">
        <Loader2 className="w-4 h-4 animate-spin" /> Carregando…
      </div>
    );
  }

  if (erro && eventos.length === 0) {
    return (
      <div className="space-y-2 py-2">
        <p className="text-sm text-danger">{erro}</p>
        <button type="button" onClick={tentarNovamente} className="text-sm font-medium text-accent hover:underline">
          Tentar novamente
        </button>
      </div>
    );
  }

  if (eventos.length === 0) {
    return <p className="py-4 text-sm text-muted">Nenhum evento registrado ainda.</p>;
  }

  const ordenados = ordenarEventos(eventos);

  return (
    <div>
      {erro && (
        <p className="mb-3 text-xs text-danger">
          Não foi possível atualizar a linha do tempo.{' '}
          <button type="button" onClick={tentarNovamente} className="font-medium underline">
            Tentar novamente
          </button>
        </p>
      )}
      <ol>
        {ordenados.map((e, i) => (
          <li key={`${e.dataHora}-${i}`} className="relative flex gap-3 pb-6 last:pb-0">
            {i < ordenados.length - 1 && (
              <span aria-hidden="true" className="absolute left-[6px] top-4 bottom-0 w-px bg-line" />
            )}
            <span
              aria-hidden="true"
              className="relative z-10 mt-1 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-accent bg-card"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${badgeDe(TIPOS_EVENTO, e.tipo)}`}
                >
                  {labelDe(TIPOS_EVENTO, e.tipo)}
                </span>
                <time className="text-xs text-muted">{formatarDataHora(e.dataHora)}</time>
              </div>
              <p className="mt-1 break-words text-sm text-ink">{traduzirEstados(e.descricao)}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                <span>{e.nomeAutor}</span>
                {e.perfilAutor && <PerfilBadge perfil={e.perfilAutor} />}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}