import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, Loader2, AlertCircle, Clock, Layers, Send, Play, RotateCcw } from 'lucide-react';
import { listarPedidosPorEstado, listarPedidosPorCadista, alterarEstadoPedido } from '../services/pedidoService';
import { ApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatarDataHora } from '../utils/formatadores';
import { Card } from '../components/Card';
import { EstadoBadge } from '../components/EstadoBadge';
import { PrioridadeBadge } from '../components/PrioridadeBadge';
import { IndicadorPrazo } from '../components/IndicadorPrazo';
import { Tabela } from '../components/Tabela';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../components/Toast';
import { usePolling } from '../hooks/usePolling';

export function FilaModelagem() {
  const navigate = useNavigate();
  const { id: cadistaId } = useAuth();
  const { sucesso, erro: toastErro } = useToast();

  const [abaAtiva, setAbaAtiva] = useState('DISPONIVEIS');
  const [disponiveis, setDisponiveis] = useState([]);
  const [meusPedidos, setMeusPedidos] = useState([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [confirmacao, setConfirmacao] = useState(null);
  const [executandoAcao, setExecutandoAcao] = useState(false);
  const ultimoCadistaRef = useRef(cadistaId);

  async function buscar() {
    if (ultimoCadistaRef.current !== cadistaId) {
      ultimoCadistaRef.current = cadistaId;
      setCarregando(true);
    }
    try {
      const promessas = [listarPedidosPorEstado('EM_ANALISE')];
      if (cadistaId) {
        promessas.push(listarPedidosPorCadista(cadistaId));
      } else {
        promessas.push(Promise.resolve([]));
      }
      const [listaDisponiveis, listaMeus] = await Promise.all(promessas);
      setDisponiveis(Array.isArray(listaDisponiveis) ? listaDisponiveis : []);
      setMeusPedidos(Array.isArray(listaMeus) ? listaMeus : []);
      setErro('');
    } catch (e) {
      if (disponiveis.length === 0 && meusPedidos.length === 0) {
        if (e instanceof ApiError) {
          setErro(e.mensagens[0] ?? 'Erro ao carregar fila de modelagem.');
        } else {
          setErro('Não foi possível conectar ao servidor. Tente novamente.');
        }
      }
    } finally {
      setCarregando(false);
    }
  }

  const { ultimaAtualizacao, atualizando, atualizarAgora } = usePolling(buscar, 30000);

  function pedirTransicao(pedido, proximoEstado, titulo, mensagem, textoConfirmar) {
    setConfirmacao({
      pedido,
      proximoEstado,
      titulo,
      mensagem,
      textoConfirmar,
    });
  }

  async function confirmarTransicao() {
    if (!confirmacao) return;
    setExecutandoAcao(true);
    try {
      await alterarEstadoPedido(confirmacao.pedido.id, confirmacao.proximoEstado);
      sucesso(`Pedido #${confirmacao.pedido.id} atualizado com sucesso.`);
      setConfirmacao(null);
      await atualizarAgora();
    } catch (e) {
      if (e instanceof ApiError) {
        toastErro(e.mensagens[0] ?? 'Não foi possível alterar o estado do pedido.');
      } else {
        toastErro('Erro de conexão ao alterar o estado do pedido.');
      }
    } finally {
      setExecutandoAcao(false);
    }
  }

  const dadosExibidos = abaAtiva === 'DISPONIVEIS' ? disponiveis : meusPedidos;

  const colunas = [
    { chave: 'id', rotulo: 'Nº', render: (v) => <span className="font-medium">#{v}</span> },
    { chave: 'nomePaciente', rotulo: 'Paciente', render: (v) => v || '—' },
    { chave: 'nomeDentista', rotulo: 'Dentista', render: (v) => v || '—' },
    { chave: 'tipoProtese', rotulo: 'Tipo', render: (v) => v || '—' },
    { chave: 'material', rotulo: 'Material', render: (v) => v || '—' },
    { chave: 'cor', rotulo: 'Cor', render: (v) => v || '—' },
    { chave: 'prioridade', rotulo: 'Prioridade', render: (v) => <PrioridadeBadge prioridade={v} /> },
    { chave: 'estado', rotulo: 'Estado', render: (v) => <EstadoBadge estado={v} /> },
    { chave: 'prazoEntrega', rotulo: 'Prazo', render: (v) => <IndicadorPrazo prazo={v} /> },
  ];

  function renderAcoes(linha) {
    return (
      <div className="flex items-center gap-3 justify-end flex-wrap">
        <button
          type="button"
          onClick={() => navigate(`/app/pedidos/${linha.id}`)}
          className="text-accent text-sm font-medium hover:underline"
        >
          Ver
        </button>

        {linha.estado === 'EM_ANALISE' && (
          <button
            type="button"
            onClick={() =>
              pedirTransicao(
                linha,
                'EM_MODELAGEM',
                'Iniciar modelagem',
                `Deseja iniciar a modelagem do pedido #${linha.id}?`,
                'Iniciar modelagem'
              )
            }
            className="inline-flex items-center gap-1 text-accent-strong text-sm font-medium hover:underline"
          >
            <Play className="w-3.5 h-3.5" /> Iniciar modelagem
          </button>
        )}

        {linha.estado === 'EM_MODELAGEM' && (
          <button
            type="button"
            onClick={() =>
              pedirTransicao(
                linha,
                'AGUARDANDO_APROVACAO_DESIGN',
                'Enviar para aprovação',
                `Enviar o design do pedido #${linha.id} para aprovação do dentista?`,
                'Enviar para aprovação'
              )
            }
            className="inline-flex items-center gap-1 text-success text-sm font-medium hover:underline"
          >
            <Send className="w-3.5 h-3.5" /> Enviar para aprovação
          </button>
        )}

        {linha.estado === 'EM_CORRECAO' && (
          <button
            type="button"
            onClick={() =>
              pedirTransicao(
                linha,
                'AGUARDANDO_APROVACAO_DESIGN',
                'Reenviar após correção',
                `Reenviar o design corrigido do pedido #${linha.id} para aprovação?`,
                'Reenviar design'
              )
            }
            className="inline-flex items-center gap-1 text-accent-strong text-sm font-medium hover:underline"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reenviar após correção
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Fila de Modelagem</h1>
          <p className="text-sm text-muted mt-1">Gerencie pedidos disponíveis e casos atribuídos à modelagem</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {ultimaAtualizacao && (
            <span className="text-xs text-muted flex items-center gap-1 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5" />
              Atualizado às {formatarDataHora(ultimaAtualizacao)}
            </span>
          )}
          <button
            type="button"
            onClick={atualizarAgora}
            disabled={atualizando || carregando}
            className="inline-flex items-center justify-center gap-2 px-3 py-2 border border-line rounded-lg text-ink hover:bg-canvas text-sm transition disabled:opacity-60"
            title="Atualizar agora"
          >
            <RefreshCw className={`w-4 h-4 ${atualizando ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Atualizar</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setAbaAtiva('DISPONIVEIS')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition ${
            abaAtiva === 'DISPONIVEIS'
              ? 'bg-accent text-white border-accent shadow-card'
              : 'bg-card text-ink border-line hover:bg-canvas'
          }`}
        >
          <Layers className="w-4 h-4" />
          Disponíveis ({disponiveis.length})
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva('MEUS_PEDIDOS')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition ${
            abaAtiva === 'MEUS_PEDIDOS'
              ? 'bg-accent text-white border-accent shadow-card'
              : 'bg-card text-ink border-line hover:bg-canvas'
          }`}
        >
          Meus pedidos ({meusPedidos.length})
        </button>
      </div>

      {carregando ? (
        <Card>
          <div className="flex items-center justify-center gap-2 py-12 text-muted">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Carregando fila de modelagem…</span>
          </div>
        </Card>
      ) : erro ? (
        <Card>
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-danger">
            <AlertCircle className="w-6 h-6" />
            <p className="text-sm text-center">{erro}</p>
            <button
              type="button"
              onClick={atualizarAgora}
              disabled={atualizando}
              className="inline-flex items-center gap-2 text-accent-strong text-sm font-medium hover:underline disabled:opacity-60"
            >
              {atualizando && <Loader2 className="w-4 h-4 animate-spin" />}
              {atualizando ? 'Tentando novamente…' : 'Tentar novamente'}
            </button>
          </div>
        </Card>
      ) : (
        <Card
          titulo={
            abaAtiva === 'DISPONIVEIS'
              ? `Pedidos disponíveis em análise (${disponiveis.length})`
              : `Meus pedidos (${meusPedidos.length})`
          }
        >
          <Tabela
            colunas={colunas}
            dados={dadosExibidos}
            carregando={false}
            vazioTexto={
              abaAtiva === 'DISPONIVEIS'
                ? 'Nenhum pedido disponível em análise no momento.'
                : 'Nenhum pedido atribuído a você no momento.'
            }
            acoes={renderAcoes}
          />
        </Card>
      )}

      <ConfirmDialog
        aberto={Boolean(confirmacao)}
        titulo={confirmacao?.titulo ?? ''}
        mensagem={confirmacao?.mensagem ?? ''}
        textoConfirmar={confirmacao?.textoConfirmar ?? 'Confirmar'}
        textoCancelar="Cancelar"
        perigo={false}
        carregando={executandoAcao}
        onConfirmar={confirmarTransicao}
        onCancelar={() => {
          if (!executandoAcao) setConfirmacao(null);
        }}
      />
    </div>
  );
}