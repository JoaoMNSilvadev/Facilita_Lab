import { useEffect, useRef, useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { listarComentariosPedido, comentarPedido } from '../services/pedidoService';
import { ApiError } from '../services/api';
import { formatarDataHora } from '../utils/formatadores';
import { Campo } from './Campo';
import { PerfilBadge } from './PerfilBadge';
import { useToast } from './Toast';

const MAX = 1000;

export function Comentarios({ pedidoId, aoComentar }) {
  const toast = useToast();
  const listaRef = useRef(null);

  const [comentarios, setComentarios] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState('');
  const [versao, setVersao] = useState(0);

  const [texto, setTexto] = useState('');
  const [erroEnvio, setErroEnvio] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let ativo = true;

    async function buscar() {
      try {
        const lista = await listarComentariosPedido(pedidoId);
        if (!ativo) return;
        setComentarios(Array.isArray(lista) ? lista : []);
        setErroLista('');
      } catch (err) {
        if (!ativo) return;
        setErroLista(err instanceof ApiError ? err.mensagens[0] : 'Erro ao carregar comentários.');
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    buscar();
    return () => {
      ativo = false;
    };
  }, [pedidoId, versao]);

  useEffect(() => {
    if (listaRef.current) listaRef.current.scrollTop = listaRef.current.scrollHeight;
  }, [comentarios]);

  function tentarNovamente() {
    setErroLista('');
    setCarregando(true);
    setVersao((v) => v + 1);
  }

  async function enviar(e) {
    e.preventDefault();
    const limpo = texto.trim();
    if (!limpo) {
      setErroEnvio('Escreva um comentário antes de enviar.');
      return;
    }
    if (limpo.length > MAX) {
      setErroEnvio(`O comentário deve ter no máximo ${MAX} caracteres.`);
      return;
    }
    setErroEnvio('');
    setEnviando(true);
    try {
      await comentarPedido(pedidoId, limpo);
      setTexto('');
      toast.sucesso('Comentário enviado.');
      setVersao((v) => v + 1);
      aoComentar?.();
    } catch (err) {
      setErroEnvio(err instanceof ApiError ? err.mensagens[0] : 'Erro ao enviar comentário.');
    } finally {
      setEnviando(false);
    }
  }

  const ordenados = [...comentarios].sort((a, b) => (a.dataHora ?? '').localeCompare(b.dataHora ?? ''));

  let lista;
  if (carregando) {
    lista = (
      <div className="flex items-center gap-2 py-4 text-sm text-muted">
        <Loader2 className="w-4 h-4 animate-spin" /> Carregando…
      </div>
    );
  } else if (erroLista && comentarios.length === 0) {
    lista = (
      <div className="space-y-2 py-2">
        <p className="text-sm text-danger">{erroLista}</p>
        <button type="button" onClick={tentarNovamente} className="text-sm font-medium text-accent hover:underline">
          Tentar novamente
        </button>
      </div>
    );
  } else if (comentarios.length === 0) {
    lista = <p className="py-4 text-sm text-muted">Nenhum comentário ainda. Seja o primeiro a comentar.</p>;
  } else {
    lista = (
      <ul ref={listaRef} className="max-h-96 space-y-3 overflow-y-auto pr-1">
        {ordenados.map((c) => (
          <li key={c.id} className="rounded-xl border border-line bg-input px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-ink">{c.nomeAutor}</span>
              {c.perfilAutor && <PerfilBadge perfil={c.perfilAutor} />}
              <time className="text-xs text-muted">{formatarDataHora(c.dataHora)}</time>
            </div>
            <p className="mt-1 whitespace-pre-line break-words text-sm text-ink">{c.texto}</p>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="space-y-4">
      {lista}

      {erroLista && comentarios.length > 0 && (
        <p className="text-xs text-danger">
          Não foi possível atualizar os comentários.{' '}
          <button type="button" onClick={tentarNovamente} className="font-medium underline">
            Tentar novamente
          </button>
        </p>
      )}

      <form onSubmit={enviar} noValidate className="space-y-2">
        <Campo
          label="Novo comentário"
          tipo="textarea"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            if (erroEnvio) setErroEnvio('');
          }}
          erro={erroEnvio}
          placeholder="Escreva uma mensagem para a equipe do pedido"
          maxLength={MAX}
          linhas={3}
          disabled={enviando}
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted">
            {texto.length}/{MAX}
          </span>
          <button
            type="submit"
            disabled={enviando || !texto.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white shadow-card transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-60"
          >
            {enviando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {enviando ? 'Enviando…' : 'Comentar'}
          </button>
        </div>
      </form>
    </div>
  );
}