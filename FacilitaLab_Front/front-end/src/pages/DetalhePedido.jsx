import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Check, Loader2, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { obterPedido } from '../services/pedidoService';
import { ApiError } from '../services/api';
import { CAMINHO_FELIZ, ESTADOS, MATERIAIS, TIPOS_PROTESE, labelDe } from '../constants/enums';
import { formatarData, formatarDataHora } from '../utils/formatadores';
import { podeEnviarArquivo } from '../utils/permissoesPedido';
import { Card } from '../components/Card';
import { EstadoBadge } from '../components/EstadoBadge';
import { PrioridadeBadge } from '../components/PrioridadeBadge';
import { IndicadorPrazo } from '../components/IndicadorPrazo';
import { UploadStl } from '../components/UploadStl';
import { Comentarios } from '../components/Comentarios';
import { LinhaDoTempo } from '../components/LinhaDoTempo';
import { AcoesPedido } from '../components/AcoesPedido';

const DESVIOS = {
  AGUARDANDO_INFORMACOES: 'AGUARDANDO_TRIAGEM',
  EM_CORRECAO: 'AGUARDANDO_APROVACAO_DESIGN',
};

function encerrado(pedido) {
  return ESTADOS[pedido.estado]?.grupo === 'encerrados';
}

function LinkVoltar() {
  const { perfil } = useAuth();
  const dentista = perfil === 'DENTISTA';
  return (
    <Link
      to={dentista ? '/app/meus-pedidos' : '/app/pedidos'}
      className="inline-flex items-center gap-1 text-sm text-muted hover:text-accent transition-colors mb-2"
    >
      <ArrowLeft className="w-4 h-4" /> {dentista ? 'Voltar para meus pedidos' : 'Voltar para pedidos'}
    </Link>
  );
}

function Item({ rotulo, children }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase text-muted">{rotulo}</dt>
      <dd className="mt-1 text-sm text-ink">{children}</dd>
    </div>
  );
}

function Aviso({ titulo, texto }) {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
      <p className="text-sm font-semibold text-amber-800">{titulo}</p>
      <p className="mt-1 whitespace-pre-line text-sm text-ink">{texto}</p>
    </div>
  );
}

function Progresso({ estado }) {
  const cancelado = estado === 'CANCELADO';
  const finalizado = estado === 'FINALIZADO';
  const desvio = Boolean(DESVIOS[estado]);
  const indice = cancelado ? -1 : CAMINHO_FELIZ.indexOf(DESVIOS[estado] ?? estado);

  return (
    <div className="space-y-4">
      {cancelado && (
        <p className="rounded-lg border border-danger-line bg-danger-soft px-4 py-2.5 text-sm text-danger">
          Este pedido foi cancelado.
        </p>
      )}
      <div className="overflow-x-auto">
        <ol className="flex min-w-[34rem]">
          {CAMINHO_FELIZ.map((etapa, i) => {
            const corrente = i === indice;
            const feito = i < indice || (finalizado && corrente);
            const atual = corrente && !finalizado;
            let circulo = 'bg-canvas border border-line text-muted';
            if (feito) circulo = 'bg-success text-white';
            if (atual) {
              circulo = desvio
                ? 'bg-amber-500 text-white ring-4 ring-amber-100'
                : 'bg-accent text-white ring-4 ring-accent-soft';
            }
            return (
              <li
                key={etapa}
                aria-current={corrente ? 'step' : undefined}
                className="relative flex flex-1 flex-col items-center px-1 text-center"
              >
                {i < CAMINHO_FELIZ.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`absolute left-1/2 top-4 h-0.5 w-full ${i < indice ? 'bg-success' : 'bg-line'}`}
                  />
                )}
                <span
                  className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${circulo}`}
                >
                  {feito ? <Check className="w-4 h-4" /> : i + 1}
                </span>
                <span className={`mt-2 text-xs ${feito || atual ? 'font-medium text-ink' : 'text-muted'}`}>
                  {labelDe(ESTADOS, etapa)}
                </span>
                {atual && desvio && (
                  <span className="mt-0.5 text-[11px] font-medium text-amber-700">{labelDe(ESTADOS, estado)}</span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

function ErroPedido({ status, mensagem, aoTentarNovamente }) {
  const semAcesso = status === 403;
  const naoEncontrado = status === 404;
  const Icone = semAcesso ? Lock : AlertCircle;
  let titulo = 'Não foi possível carregar o pedido';
  if (semAcesso) titulo = 'Você não tem acesso a este pedido';
  if (naoEncontrado) titulo = 'Pedido não encontrado';

  return (
    <div className="space-y-6">
      <LinkVoltar />
      <Card>
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <Icone className="w-8 h-8 text-danger" />
          <h1 className="text-lg font-semibold text-ink">{titulo}</h1>
          {mensagem && <p className="text-sm text-muted">{mensagem}</p>}
          {aoTentarNovamente && !semAcesso && !naoEncontrado && (
            <button
              type="button"
              onClick={aoTentarNovamente}
              className="text-sm font-medium text-accent hover:underline"
            >
              Tentar novamente
            </button>
          )}
        </div>
      </Card>
    </div>
  );
}

function DetalheConteudo({ id }) {
  const { perfil } = useAuth();
  const carregouRef = useRef(false);
  const [pedido, setPedido] = useState(null);
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [tentativa, setTentativa] = useState(0);
  const [versaoTempo, setVersaoTempo] = useState(0);
  const [versaoArquivos, setVersaoArquivos] = useState(0);
  const [falhaAtualizacao, setFalhaAtualizacao] = useState(false);

  useEffect(() => {
    let ativo = true;

    async function buscar() {
      try {
        const dados = await obterPedido(id);
        if (!ativo) return;
        setPedido(dados);
        setErro(null);
        setFalhaAtualizacao(false);
        carregouRef.current = true;
      } catch (err) {
        if (!ativo) return;
        if (carregouRef.current) {
          setFalhaAtualizacao(true);
          return;
        }
        setErro(
          err instanceof ApiError
            ? { status: err.status, mensagem: err.mensagens[0] }
            : { status: 0, mensagem: 'Erro ao carregar o pedido.' }
        );
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    buscar();
    return () => {
      ativo = false;
    };
  }, [id, tentativa]);

  function tentarNovamente() {
    setErro(null);
    setCarregando(true);
    setTentativa((t) => t + 1);
  }

  function atualizar() {
    setTentativa((t) => t + 1);
    setVersaoTempo((v) => v + 1);
    setVersaoArquivos((v) => v + 1);
  }

  function aoEnviarArquivo() {
    setTentativa((t) => t + 1);
    setVersaoTempo((v) => v + 1);
  }

  if (carregando) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-muted">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">Carregando…</span>
      </div>
    );
  }

  if (erro || !pedido) {
    return (
      <ErroPedido
        status={erro?.status}
        mensagem={erro?.mensagem}
        aoTentarNovamente={tentarNovamente}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <LinkVoltar />
          <h1 className="text-2xl font-bold text-ink">Pedido #{pedido.id}</h1>
          <p className="text-sm text-muted mt-1">Criado em {formatarDataHora(pedido.dataCriacao)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <EstadoBadge estado={pedido.estado} />
          <PrioridadeBadge prioridade={pedido.prioridade} />
        </div>
      </div>

      <AcoesPedido pedido={pedido} perfil={perfil} onAtualizado={atualizar} />

      {falhaAtualizacao && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-ink">
          Não foi possível atualizar os dados do pedido.{' '}
          <button type="button" onClick={atualizar} className="font-medium text-accent hover:underline">
            Tentar novamente
          </button>
        </p>
      )}

      {pedido.estado === 'AGUARDANDO_INFORMACOES' && pedido.motivoDevolucao && (
        <Aviso titulo="Pedido devolvido pela triagem" texto={pedido.motivoDevolucao} />
      )}
      {pedido.estado === 'EM_CORRECAO' && pedido.motivoRejeicao && (
        <Aviso titulo="Correção solicitada pelo dentista" texto={pedido.motivoRejeicao} />
      )}

      <Card titulo="Andamento">
        <Progresso estado={pedido.estado} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card titulo="Dados do pedido">
          <dl className="grid gap-5 sm:grid-cols-2">
            <Item rotulo="Paciente">{pedido.nomePaciente ?? '—'}</Item>
            <Item rotulo="Tipo de prótese">{labelDe(TIPOS_PROTESE, pedido.tipoProtese)}</Item>
            <Item rotulo="Material">{labelDe(MATERIAIS, pedido.material)}</Item>
            <Item rotulo="Cor / Shade">{pedido.cor}</Item>
            <Item rotulo="Prazo de entrega">
              {encerrado(pedido) ? formatarData(pedido.prazoEntrega) : <IndicadorPrazo prazo={pedido.prazoEntrega} />}
            </Item>
            <div className="sm:col-span-2">
              <Item rotulo="Observações">
                {pedido.observacoes ? <span className="whitespace-pre-line">{pedido.observacoes}</span> : '—'}
              </Item>
            </div>
          </dl>
        </Card>

        <Card titulo="Responsáveis e datas">
          <dl className="grid gap-5 sm:grid-cols-2">
            <Item rotulo="Dentista">{pedido.nomeDentista ?? '—'}</Item>
            <Item rotulo="Cadista">{pedido.nomeCadista ?? 'Não atribuído'}</Item>
            <Item rotulo="Criado em">{formatarDataHora(pedido.dataCriacao)}</Item>
            <Item rotulo="Última atualização">
              {pedido.dataAtualizacao ? formatarDataHora(pedido.dataAtualizacao) : '—'}
            </Item>
          </dl>
        </Card>
      </div>

      <Card titulo="Arquivos">
        {podeEnviarArquivo(perfil, pedido.estado) && (
          <p className="mb-4 text-sm text-muted">
            {perfil === 'DENTISTA'
              ? 'Envie uma nova versão do arquivo com as informações solicitadas e depois reenvie o pedido para a triagem.'
              : 'Envie aqui a nova versão do design (.stl) deste pedido.'}
          </p>
        )}
        <UploadStl
          key={versaoArquivos}
          modo="detalhe"
          pedidoId={pedido.id}
          podeEnviar={podeEnviarArquivo(perfil, pedido.estado)}
          onArquivoEnviado={aoEnviarArquivo}
        />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card titulo="Comentários">
          <Comentarios pedidoId={pedido.id} aoComentar={() => setVersaoTempo((v) => v + 1)} />
        </Card>
        <Card titulo="Linha do tempo">
          <LinhaDoTempo pedidoId={pedido.id} versao={versaoTempo} />
        </Card>
      </div>
    </div>
  );
}

export function DetalhePedido() {
  const { id } = useParams();

  if (!/^\d+$/.test(id ?? '')) {
    return <ErroPedido status={404} mensagem="Verifique o número do pedido no endereço." />;
  }

  return <DetalheConteudo key={id} id={id} />;
}