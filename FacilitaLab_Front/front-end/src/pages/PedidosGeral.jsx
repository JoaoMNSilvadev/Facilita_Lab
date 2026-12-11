import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Trash2, Ban, Search, RefreshCw, Eye } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { listarPedidos, excluirPedido, alterarEstadoPedido } from '../services/pedidoService';
import { ApiError } from '../services/api';
import { ESTADOS, PRIORIDADES, GRUPOS_ESTADO, TIPOS_PROTESE, MATERIAIS, labelDe, listaDe } from '../constants/enums';
import { formatarData } from '../utils/formatadores';
import { Card } from '../components/Card';
import { Tabela } from '../components/Tabela';
import { EstadoBadge } from '../components/EstadoBadge';
import { PrioridadeBadge } from '../components/PrioridadeBadge';
import { IndicadorPrazo } from '../components/IndicadorPrazo';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../components/Toast';

export function PedidosGeral() {
  const { perfil } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [pedidos, setPedidos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const [busca, setBusca] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroGrupo, setFiltroGrupo] = useState('');
  const [filtroPrioridade, setFiltroPrioridade] = useState('');
  const [filtroDentista, setFiltroDentista] = useState('');
  const [ordenacao, setOrdenacao] = useState('recentes');

  const [alvoExcluir, setAlvoExcluir] = useState(null);
  const [excluindo, setExcluindo] = useState(false);
  const [alvoCancelar, setAlvoCancelar] = useState(null);
  const [cancelando, setCancelando] = useState(false);

  const podeExcluir = perfil === 'GESTOR' || perfil === 'RECEPCAO';
  const podeCancelar = perfil === 'GESTOR' || perfil === 'RECEPCAO';
  const podeEditar = true;

  async function carregar() {
    setCarregando(true);
    setErro('');
    try {
      const lista = await listarPedidos();
      setPedidos(Array.isArray(lista) ? lista : []);
    } catch (e) {
      if (e instanceof ApiError) {
        setErro(e.mensagens[0] ?? 'Erro ao carregar pedidos.');
      } else {
        setErro('Não foi possível conectar ao servidor. Tente novamente.');
      }
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        const lista = await listarPedidos();
        if (!cancelado) setPedidos(Array.isArray(lista) ? lista : []);
      } catch (e) {
        if (!cancelado) {
          setErro(
            e instanceof ApiError
              ? (e.mensagens[0] ?? 'Erro ao carregar pedidos.')
              : 'Não foi possível conectar ao servidor. Tente novamente.'
          );
        }
      } finally {
        if (!cancelado) setCarregando(false);
      }
    })();
    return () => { cancelado = true; };
  }, []);

  const dentistas = useMemo(() => {
    const map = new Map();
    pedidos.forEach((p) => {
      if (p.dentistaId && p.nomeDentista && !map.has(p.dentistaId)) {
        map.set(p.dentistaId, p.nomeDentista);
      }
    });
    return Array.from(map.entries()).map(([id, nome]) => ({ id, nome }));
  }, [pedidos]);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const lista = pedidos.filter((p) => {
      const matchBusca = !termo
        || String(p.id).includes(termo)
        || (p.nomePaciente ?? '').toLowerCase().includes(termo)
        || (p.nomeDentista ?? '').toLowerCase().includes(termo)
        || (p.observacoes ?? '').toLowerCase().includes(termo);
      const matchEstado = !filtroEstado || p.estado === filtroEstado;
      const matchGrupo = !filtroGrupo || ESTADOS[p.estado]?.grupo === filtroGrupo;
      const matchPrioridade = !filtroPrioridade || p.prioridade === filtroPrioridade;
      const matchDentista = !filtroDentista || String(p.dentistaId) === filtroDentista;
      return matchBusca && matchEstado && matchGrupo && matchPrioridade && matchDentista;
    });

    const encerrado = (p) => p.estado === 'FINALIZADO' || p.estado === 'CANCELADO';

    return lista.sort((a, b) => {
      switch (ordenacao) {
        case 'antigos':
          return new Date(a.dataCriacao) - new Date(b.dataCriacao);
        case 'prazo': {
          if (encerrado(a) && !encerrado(b)) return 1;
          if (!encerrado(a) && encerrado(b)) return -1;
          return new Date(a.prazoEntrega + 'T00:00:00') - new Date(b.prazoEntrega + 'T00:00:00');
        }
        case 'urgentes': {
          if (encerrado(a) && !encerrado(b)) return 1;
          if (!encerrado(a) && encerrado(b)) return -1;
          if (a.prioridade === 'URGENTE' && b.prioridade !== 'URGENTE') return -1;
          if (a.prioridade !== 'URGENTE' && b.prioridade === 'URGENTE') return 1;
          return new Date(a.prazoEntrega + 'T00:00:00') - new Date(b.prazoEntrega + 'T00:00:00');
        }
        case 'recentes':
        default:
          return new Date(b.dataCriacao) - new Date(a.dataCriacao);
      }
    });
  }, [pedidos, busca, filtroEstado, filtroGrupo, filtroPrioridade, filtroDentista, ordenacao]);

  const colunas = [
    { chave: 'id', rotulo: 'Nº', render: (v) => <span className="font-medium">#{v}</span> },
    { chave: 'nomeDentista', rotulo: 'Dentista', render: (v) => v || '—' },
    { chave: 'nomePaciente', rotulo: 'Paciente', render: (v) => v || '—' },
    { chave: 'tipoProtese', rotulo: 'Tipo', render: (v) => labelDe(TIPOS_PROTESE, v) },
    { chave: 'material', rotulo: 'Material', render: (v) => labelDe(MATERIAIS, v) },
    { chave: 'estado', rotulo: 'Estado', render: (v) => <EstadoBadge estado={v} /> },
    { chave: 'prioridade', rotulo: 'Prioridade', render: (v) => <PrioridadeBadge prioridade={v} /> },
    { chave: 'nomeCadista', rotulo: 'Cadista', render: (v) => v || '—' },
    { chave: 'prazoEntrega', rotulo: 'Prazo', render: (v) => <IndicadorPrazo prazo={v} /> },
    { chave: 'dataCriacao', rotulo: 'Criado em', render: (v) => <span className="text-muted whitespace-nowrap">{formatarData(v)}</span> },
  ];

  function ver(p) { navigate(`/app/pedidos/${p.id}`); }
  function editar(p) { navigate(`/app/pedidos/${p.id}/editar`); }

  function podeCancelarPedido(p) {
    return p.estado !== 'FINALIZADO' && p.estado !== 'CANCELADO';
  }

  async function confirmarExclusao() {
    if (!alvoExcluir) return;
    setExcluindo(true);
    try {
      await excluirPedido(alvoExcluir.id);
      setPedidos((lista) => lista.filter((p) => p.id !== alvoExcluir.id));
      toast.sucesso(`Pedido #${alvoExcluir.id} excluído.`);
      setAlvoExcluir(null);
    } catch (e) {
      toast.erro(e instanceof ApiError ? e.mensagens[0] : 'Erro ao excluir pedido.');
    } finally {
      setExcluindo(false);
    }
  }

  async function confirmarCancelamento() {
    if (!alvoCancelar) return;
    setCancelando(true);
    try {
      await alterarEstadoPedido(alvoCancelar.id, 'CANCELADO');
      setPedidos((lista) => lista.map((p) => p.id === alvoCancelar.id ? { ...p, estado: 'CANCELADO' } : p));
      toast.sucesso(`Pedido #${alvoCancelar.id} cancelado.`);
      setAlvoCancelar(null);
    } catch (e) {
      toast.erro(e instanceof ApiError ? e.mensagens[0] : 'Erro ao cancelar pedido.');
    } finally {
      setCancelando(false);
    }
  }

  function acoes(linha) {
    return (
      <div className="flex justify-end gap-1">
        <button
          type="button"
          onClick={() => ver(linha)}
          className="rounded-lg p-2 text-muted hover:bg-accent-soft hover:text-accent transition-colors"
          aria-label={`Ver pedido ${linha.id}`}
          title="Ver"
        >
          <Eye className="w-4 h-4" />
        </button>
        {podeEditar && linha.estado !== 'FINALIZADO' && linha.estado !== 'CANCELADO' && (
          <button
            type="button"
            onClick={() => editar(linha)}
            className="rounded-lg p-2 text-muted hover:bg-accent-soft hover:text-accent transition-colors"
            aria-label={`Editar pedido ${linha.id}`}
            title="Editar"
          >
            <Pencil className="w-4 h-4" />
          </button>
        )}
        {podeCancelar && podeCancelarPedido(linha) && (
          <button
            type="button"
            onClick={() => setAlvoCancelar(linha)}
            className="rounded-lg p-2 text-muted hover:bg-amber-50 hover:text-amber-700 transition-colors"
            aria-label={`Cancelar pedido ${linha.id}`}
            title="Cancelar"
          >
            <Ban className="w-4 h-4" />
          </button>
        )}
        {podeExcluir && (
          <button
            type="button"
            onClick={() => setAlvoExcluir(linha)}
            className="rounded-lg p-2 text-muted hover:bg-danger-soft hover:text-danger transition-colors"
            aria-label={`Excluir pedido ${linha.id}`}
            title="Excluir"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  }

  function limparFiltros() {
    setBusca('');
    setFiltroEstado('');
    setFiltroGrupo('');
    setFiltroPrioridade('');
    setFiltroDentista('');
    setOrdenacao('recentes');
  }

  const temFiltros = busca || filtroEstado || filtroGrupo || filtroPrioridade || filtroDentista || ordenacao !== 'recentes';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Pedidos</h1>
          <p className="text-sm text-muted mt-1">Todos os pedidos do laboratório</p>
        </div>
        <button
          type="button"
          onClick={carregar}
          disabled={carregando}
          className="inline-flex items-center justify-center gap-2 px-3 py-2.5 border border-line rounded-lg text-ink hover:bg-canvas text-sm transition disabled:opacity-60"
          title="Recarregar"
        >
          <RefreshCw className={`w-4 h-4 ${carregando ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Atualizar</span>
        </button>
      </div>

      <Card>
        <div className="flex flex-col gap-3 mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por número, paciente, dentista ou observações…"
              className="w-full pl-9 pr-3 py-2.5 bg-input border border-line rounded-lg text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={filtroGrupo}
              onChange={(e) => { setFiltroGrupo(e.target.value); setFiltroEstado(''); }}
              className="px-3 py-2.5 bg-input border border-line rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-accent text-sm"
            >
              <option value="">Todos os grupos</option>
              {GRUPOS_ESTADO.map((g) => (
                <option key={g.id} value={g.id}>{g.label}</option>
              ))}
            </select>

            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              className="px-3 py-2.5 bg-input border border-line rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-accent text-sm"
            >
              <option value="">Todos os estados</option>
              {listaDe(ESTADOS)
                .filter((e) => !filtroGrupo || e.grupo === filtroGrupo)
                .map((e) => (
                  <option key={e.valor} value={e.valor}>{e.label}</option>
                ))}
            </select>

            <select
              value={filtroPrioridade}
              onChange={(e) => setFiltroPrioridade(e.target.value)}
              className="px-3 py-2.5 bg-input border border-line rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-accent text-sm"
            >
              <option value="">Todas as prioridades</option>
              {listaDe(PRIORIDADES).map((p) => (
                <option key={p.valor} value={p.valor}>{p.label}</option>
              ))}
            </select>

            <select
              value={filtroDentista}
              onChange={(e) => setFiltroDentista(e.target.value)}
              className="px-3 py-2.5 bg-input border border-line rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-accent text-sm"
            >
              <option value="">Todos os dentistas</option>
              {dentistas.map((d) => (
                <option key={d.id} value={String(d.id)}>{d.nome}</option>
              ))}
            </select>

            <select
              value={ordenacao}
              onChange={(e) => setOrdenacao(e.target.value)}
              className="px-3 py-2.5 bg-input border border-line rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-accent text-sm"
            >
              <option value="recentes">Mais recentes</option>
              <option value="antigos">Mais antigos</option>
              <option value="prazo">Por prazo</option>
              <option value="urgentes">Urgentes primeiro</option>
            </select>
          </div>

          {temFiltros && (
            <div>
              <button
                type="button"
                onClick={limparFiltros}
                className="text-xs text-accent font-medium hover:underline"
              >
                Limpar filtros
              </button>
            </div>
          )}
        </div>

        <Tabela
          colunas={colunas}
          dados={filtrados}
          carregando={carregando}
          erro={erro || undefined}
          vazioTexto={temFiltros ? 'Nenhum pedido encontrado com os filtros atuais.' : 'Nenhum pedido cadastrado.'}
          onTentarNovamente={carregar}
          acoes={acoes}
        />

        {!carregando && !erro && filtrados.length > 0 && (
          <p className="mt-3 text-xs text-muted">
            {filtrados.length} {filtrados.length === 1 ? 'pedido encontrado' : 'pedidos encontrados'}
            {pedidos.length !== filtrados.length && ` de ${pedidos.length} total`}
          </p>
        )}
      </Card>

      <ConfirmDialog
        aberto={!!alvoExcluir}
        perigo
        carregando={excluindo}
        titulo="Excluir pedido"
        mensagem={alvoExcluir ? `Tem certeza que deseja excluir o pedido #${alvoExcluir.id}? Esta ação não pode ser desfeita.` : ''}
        textoConfirmar="Excluir"
        textoCancelar="Cancelar"
        onConfirmar={confirmarExclusao}
        onCancelar={() => setAlvoExcluir(null)}
      />

      <ConfirmDialog
        aberto={!!alvoCancelar}
        perigo
        carregando={cancelando}
        titulo="Cancelar pedido"
        mensagem={alvoCancelar ? `Tem certeza que deseja cancelar o pedido #${alvoCancelar.id}? O pedido não poderá ser reativado.` : ''}
        textoConfirmar="Cancelar pedido"
        textoCancelar="Manter"
        onConfirmar={confirmarCancelamento}
        onCancelar={() => setAlvoCancelar(null)}
      />
    </div>
  );
}