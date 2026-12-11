import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { PedidoForm } from '../components/PedidoForm';
import { UploadStl } from '../components/UploadStl';
import { useAuth } from '../context/AuthContext';
import { obterPedido, atualizarPedido } from '../services/pedidoService';
import { listarUsuariosPorPerfil } from '../services/usuarioService';
import { ApiError } from '../services/api';
import { tratarErroDeFormulario } from '../utils/errosApi';
import { mapearErroParaCampoPedido } from '../utils/pedidoErros';
import { podeEnviarArquivo } from '../utils/permissoesPedido';
import { Card } from '../components/Card';
import { useToast } from '../components/Toast';

const VALORES_VAZIOS = {
  nomePaciente: '',
  cor: '',
  tipoProtese: '',
  material: '',
  prioridade: 'NORMAL',
  prazoEntrega: '',
  observacoes: '',
  dentistaId: '',
  estado: '',
};

export function EditarPedido() {
  const { id } = useParams();
  const { perfil: perfilLogado } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const formRef = useRef(null);

  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState('');
  const [valores, setValores] = useState(VALORES_VAZIOS);
  const [dentistas, setDentistas] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erroGeral, setErroGeral] = useState('');

  const precisaDentistas = perfilLogado === 'RECEPCAO' || perfilLogado === 'GESTOR';
  const rotaVoltarLista = perfilLogado === 'DENTISTA' ? '/app/meus-pedidos' : '/app/pedidos';

  useEffect(() => {
    if (!id) return;
    let cancelado = false;
    (async () => {
      try {
        const pedido = await obterPedido(id);
        if (cancelado) return;
        setValores({
          nomePaciente: pedido.nomePaciente ?? '',
          cor: pedido.cor ?? '',
          tipoProtese: pedido.tipoProtese ?? '',
          material: pedido.material ?? '',
          prioridade: pedido.prioridade ?? 'NORMAL',
          prazoEntrega: pedido.prazoEntrega ?? '',
          observacoes: pedido.observacoes ?? '',
          dentistaId: pedido.dentistaId ?? '',
          estado: pedido.estado ?? '',
        });
        if (precisaDentistas) {
          try {
            const lista = await listarUsuariosPorPerfil('DENTISTA');
            if (!cancelado) setDentistas(Array.isArray(lista) ? lista : []);
          } catch (err) {
            void err;
          }
        }
      } catch (err) {
        if (cancelado) return;
        setErroCarregamento(
          err instanceof ApiError
            ? (err.mensagens[0] ?? 'Erro ao carregar pedido.')
            : 'Não foi possível conectar ao servidor. Tente novamente.'
        );
      } finally {
        if (!cancelado) setCarregando(false);
      }
    })();
    return () => { cancelado = true; };
  }, [id, precisaDentistas]);

  async function handleSubmit(body) {
    setEnviando(true);
    setErroGeral('');
    formRef.current?.limparErros();
    try {
      await atualizarPedido(id, body);
      toast.sucesso('Pedido atualizado com sucesso.');
      navigate(`/app/pedidos/${id}`, { replace: true });
    } catch (err) {
      const { errosPorCampo, erroGeral: geral } = tratarErroDeFormulario(err, mapearErroParaCampoPedido);
      if (errosPorCampo) formRef.current?.setErros(errosPorCampo);
      setErroGeral(geral);
    } finally {
      setEnviando(false);
    }
  }

  if (carregando) {
    return (
      <div className="space-y-6">
        <div>
          <Link to={`/app/pedidos/${id}`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-accent transition-colors mb-2">
            <ArrowLeft className="w-4 h-4" /> Voltar para o pedido
          </Link>
          <h1 className="text-2xl font-bold text-ink">Editar pedido</h1>
        </div>
        <Card>
          <div className="flex items-center justify-center gap-2 py-12 text-muted">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Carregando pedido…</span>
          </div>
        </Card>
      </div>
    );
  }

  if (erroCarregamento) {
    return (
      <div className="space-y-6">
        <div>
          <Link to={rotaVoltarLista} className="inline-flex items-center gap-1 text-sm text-muted hover:text-accent transition-colors mb-2">
            <ArrowLeft className="w-4 h-4" /> Voltar para pedidos
          </Link>
          <h1 className="text-2xl font-bold text-ink">Editar pedido</h1>
        </div>
        <Card>
          <div className="py-8 text-center text-danger text-sm">
            {erroCarregamento}
          </div>
          <div className="flex justify-center pb-4">
            <Link to={rotaVoltarLista} className="px-4 py-2.5 rounded-lg text-ink border border-line hover:bg-canvas text-sm font-medium">
              Voltar para pedidos
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const podeEnviar = podeEnviarArquivo(perfilLogado, valores.estado);

  return (
    <PedidoForm
      ref={formRef}
      modo="editar"
      valoresIniciais={valores}
      perfilLogado={perfilLogado}
      dentistas={dentistas}
      enviando={enviando}
      erroGeral={erroGeral}
      arquivoSlot={<UploadStl modo="ver" pedidoId={id} podeEnviar={podeEnviar} />}
      onSubmit={handleSubmit}
      titulo="Editar pedido"
      subtitulo="Atualize os dados do pedido. A edição não altera o estado."
      voltarPara={`/app/pedidos/${id}`}
      textoVoltar="Voltar para o pedido"
      textoBotao="Salvar alterações"
      textoEnviando="Salvando…"
    />
  );
}