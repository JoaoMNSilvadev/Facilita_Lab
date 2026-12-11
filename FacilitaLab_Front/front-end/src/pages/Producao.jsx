import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, Loader2, AlertCircle, Clock, Factory, CheckCircle2, XCircle } from 'lucide-react';
import { listarPedidosPorEstado, alterarEstadoPedido } from '../services/pedidoService';
import { ApiError } from '../services/api';
import { formatarDataHora } from '../utils/formatadores';
import { Card } from '../components/Card';
import { EstadoBadge } from '../components/EstadoBadge';
import { PrioridadeBadge } from '../components/PrioridadeBadge';
import { IndicadorPrazo } from '../components/IndicadorPrazo';
import { Tabela } from '../components/Tabela';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../components/Toast';
import { usePolling } from '../hooks/usePolling';

export function Producao() {
  const navigate = useNavigate();
  const { sucesso, erro: toastErro } = useToast();

  const [emUsinagem, setEmUsinagem] = useState([]);
  const [finalizados, setFinalizados] = useState([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [confirmacao, setConfirmacao] = useState(null);
  const [executandoAcao, setExecutandoAcao] = useState(false);

  async function buscar() {
    try {
      const [listaUsinagem, listaFinalizados] = await Promise.all([
        listarPedidosPorEstado('USINAGEM'),
        listarPedidosPorEstado('FINALIZADO'),
      ]);
      setEmUsinagem(Array.isArray(listaUsinagem) ? listaUsinagem : []);
      setFinalizados(Array.isArray(listaFinalizados) ? listaFinalizados : []);
      setErro('');
    } catch (e) {
      if (emUsinagem.length === 0 && finalizados.length === 0) {
        if (e instanceof ApiError) {
          setErro(e.mensagens[0] ?? 'Erro ao carregar pedidos da produção.');
        } else {
          setErro('Não foi possível conectar ao servidor. Tente novamente.');
        }
      }
    } finally {
      setCarregando(false);
    }
  }

  const { ultimaAtualizacao, atualizando, atualizarAgora } = usePolling(buscar, 30000);

  function pedirFinalizar(pedido) {
    setConfirmacao({
      tipo: 'FINALIZADO',
      pedido,
      titulo: 'Finalizar pedido',
      mensagem: `Deseja marcar o pedido #${pedido.id} como Finalizado? Esta ação encerra o fluxo de produção.`,
      textoConfirmar: 'Finalizar',
      perigo: false,
    });
  }

  function pedirCancelar(pedido) {
    setConfirmacao({
      tipo: 'CANCELADO',
      pedido,
      titulo: 'Cancelar pedido',
      mensagem: `Deseja cancelar o pedido #${pedido.id}? Esta ação não pode ser desfeita.`,
      textoConfirmar: 'Cancelar pedido',
      perigo: true,
    });
  }

  async function confirmarAcao() {
    if (!confirmacao) return;
    setExecutandoAcao(true);
    try {
      await alterarEstadoPedido(confirmacao.pedido.id, confirmacao.tipo);
      sucesso(
        confirmacao.tipo === 'FINALIZADO'
          ? `Pedido #${confirmacao.pedido.id} finalizado.`
          : `Pedido #${confirmacao.pedido.id} cancelado.`
      );
      setConfirmacao(null);
      await atualizarAgora();
    } catch (e) {
      if (e instanceof ApiError) {
        toastErro(e.mensagens[0] ?? 'Não foi possível atualizar o estado do pedido.');
      } else {
        toastErro('Erro de conexão ao atualizar o pedido.');
      }
    } finally {
      setExecutandoAcao(false);
    }
  }

  const colunasUsinagem = [
    { chave: 'id', rotulo: 'Nº', render: (v) => <span className="font-medium">#{v}</span> },
    { chave: 'nomePaciente', rotulo: 'Paciente', render: (v) => v || '—' },
    { chave: 'nomeDentista', rotulo: 'Dentista', render: (v) => v || '—' },
    { chave: 'prioridade', rotulo: 'Prioridade', render: (v) => <PrioridadeBadge prioridade={v} /> },
    { chave: 'prazoEntrega', rotulo: 'Prazo', render: (v) => <IndicadorPrazo prazo={v} /> },
  ];

  const colunasFinalizados = [
    { chave: 'id', rotulo: 'Nº', render: (v) => <span className="font-medium">#{v}</span> },
    { chave: 'nomePaciente', rotulo: 'Paciente', render: (v) => v || '—' },
    { chave: 'nomeDentista', rotulo: 'Dentista', render: (v) => v || '—' },
    { chave: 'estado', rotulo: 'Estado', render: (v) => <EstadoBadge estado={v} /> },
    { chave: 'prazoEntrega', rotulo: 'Prazo', render: (v) => <IndicadorPrazo prazo={v} /> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Controle de Produção</h1>
          <p className="text-sm text-muted mt-1">Acompanhe pedidos em usinagem e finalize entregas</p>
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

      {carregando ? (
        <Card>
          <div className="flex items-center justify-center gap-2 py-12 text-muted">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Carregando produção…</span>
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
        <div className="grid gap-6 lg:grid-cols-2">
          <Card
            titulo={`Em usinagem (${emUsinagem.length})`}
            acoes={<Factory className="w-4 h-4 text-muted" />}
          >
            <Tabela
              colunas={colunasUsinagem}
              dados={emUsinagem}
              carregando={false}
              vazioTexto="Nenhum pedido em usinagem no momento."
              acoes={(linha) => (
                <div className="flex items-center gap-3 justify-end flex-wrap">
                  <button
                    type="button"
                    onClick={() => navigate(`/app/pedidos/${linha.id}`)}
                    className="text-accent text-sm font-medium hover:underline"
                  >
                    Ver
                  </button>
                  <button
                    type="button"
                    onClick={() => pedirFinalizar(linha)}
                    className="inline-flex items-center gap-1 text-success text-sm font-medium hover:underline"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Finalizar
                  </button>
                  <button
                    type="button"
                    onClick={() => pedirCancelar(linha)}
                    className="inline-flex items-center gap-1 text-danger text-sm font-medium hover:underline"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Cancelar
                  </button>
                </div>
              )}
            />
          </Card>

          <Card
            titulo={`Finalizados (${finalizados.length})`}
            acoes={<CheckCircle2 className="w-4 h-4 text-success" />}
          >
            <Tabela
              colunas={colunasFinalizados}
              dados={finalizados}
              carregando={false}
              vazioTexto="Nenhum pedido finalizado ainda."
              acoes={(linha) => (
                <button
                  type="button"
                  onClick={() => navigate(`/app/pedidos/${linha.id}`)}
                  className="text-accent text-sm font-medium hover:underline"
                >
                  Ver
                </button>
              )}
            />
          </Card>
        </div>
      )}

      <ConfirmDialog
        aberto={Boolean(confirmacao)}
        titulo={confirmacao?.titulo ?? ''}
        mensagem={confirmacao?.mensagem ?? ''}
        textoConfirmar={confirmacao?.textoConfirmar ?? 'Confirmar'}
        textoCancelar="Voltar"
        perigo={Boolean(confirmacao?.perigo)}
        carregando={executandoAcao}
        onConfirmar={confirmarAcao}
        onCancelar={() => {
          if (!executandoAcao) setConfirmacao(null);
        }}
      />
    </div>
  );
}