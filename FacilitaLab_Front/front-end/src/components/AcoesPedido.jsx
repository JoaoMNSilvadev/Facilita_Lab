import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Ban, CheckCircle2, Pencil, Play, RotateCcw, Send, ThumbsDown, Trash2, Undo2 } from 'lucide-react';
import {
  alterarEstadoPedido,
  devolverPedido,
  excluirPedido,
  rejeitarDesign,
} from '../services/pedidoService';
import { ApiError } from '../services/api';
import { acoesDisponiveis } from '../utils/permissoesPedido';
import { ConfirmDialog } from './ConfirmDialog';
import { MotivoDialog } from './MotivoDialog';
import { useToast } from './Toast';

const ICONES = {
  'reenviar-triagem': RotateCcw,
  'iniciar-modelagem': Play,
  'enviar-aprovacao': Send,
  'reenviar-aprovacao': Send,
  'aprovar-design': CheckCircle2,
  finalizar: CheckCircle2,
  'rejeitar-design': ThumbsDown,
  devolver: Undo2,
  editar: Pencil,
  cancelar: Ban,
  excluir: Trash2,
};

const VARIANTES = {
  primario: 'bg-accent text-white hover:bg-accent-strong border border-transparent',
  neutro: 'bg-card text-ink border border-line hover:bg-canvas',
  aviso: 'bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100',
  perigo: 'bg-danger-soft text-danger border border-danger-line hover:brightness-95',
};

const BASE = 'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition';

export function AcoesPedido({ pedido, perfil, onAtualizado }) {
  const toast = useToast();
  const navigate = useNavigate();

  const [dialogo, setDialogo] = useState(null);
  const [executando, setExecutando] = useState(false);

  const acoes = acoesDisponiveis(pedido, perfil);
  if (acoes.length === 0) return null;

  function abrir(acao) {
    setDialogo(acao);
  }

  function fechar() {
    if (executando) return;
    setDialogo(null);
  }

  function mensagemDe(err) {
    return err instanceof ApiError ? err.mensagens[0] : 'Não foi possível concluir a ação.';
  }

  function aposErro(err) {
    if (err instanceof ApiError && err.status !== 0) onAtualizado?.();
  }

  async function confirmarSimples() {
    setExecutando(true);
    try {
      if (dialogo.tipo === 'excluir') {
        await excluirPedido(pedido.id);
        toast.sucesso(dialogo.sucesso);
        navigate('/app/pedidos');
        return;
      }
      await alterarEstadoPedido(pedido.id, dialogo.novoEstado);
      toast.sucesso(dialogo.sucesso);
      setDialogo(null);
      onAtualizado?.();
    } catch (err) {
      toast.erro(mensagemDe(err));
      setDialogo(null);
      aposErro(err);
    } finally {
      setExecutando(false);
    }
  }

  async function confirmarMotivo(texto) {
    setExecutando(true);
    try {
      if (dialogo.chave === 'devolver') await devolverPedido(pedido.id, texto);
      else await rejeitarDesign(pedido.id, texto);
      toast.sucesso(dialogo.sucesso);
      setDialogo(null);
      onAtualizado?.();
    } catch (err) {
      aposErro(err);
      throw err;
    } finally {
      setExecutando(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {acoes.map((acao) => {
          const Icone = ICONES[acao.chave];
          const classes = `${BASE} ${VARIANTES[acao.variante]}`;
          if (acao.tipo === 'link') {
            return (
              <Link key={acao.chave} to={acao.destino} className={classes}>
                <Icone className="w-4 h-4" /> {acao.rotulo}
              </Link>
            );
          }
          return (
            <button key={acao.chave} type="button" onClick={() => abrir(acao)} className={classes}>
              <Icone className="w-4 h-4" /> {acao.rotulo}
            </button>
          );
        })}
      </div>

      {dialogo && dialogo.tipo === 'motivo' && (
        <MotivoDialog
          aberto
          titulo={dialogo.titulo}
          descricao={dialogo.descricao}
          label={dialogo.campo}
          placeholder={dialogo.placeholder}
          max={dialogo.max}
          textoConfirmar={dialogo.textoConfirmar}
          carregando={executando}
          onConfirmar={confirmarMotivo}
          onCancelar={fechar}
        />
      )}

      {dialogo && dialogo.tipo !== 'motivo' && (
        <ConfirmDialog
          aberto
          titulo={dialogo.titulo}
          mensagem={dialogo.mensagem}
          textoConfirmar={dialogo.textoConfirmar ?? 'Confirmar'}
          textoCancelar={dialogo.textoCancelar ?? 'Cancelar'}
          perigo={Boolean(dialogo.perigo)}
          carregando={executando}
          onConfirmar={confirmarSimples}
          onCancelar={fechar}
        />
      )}
    </>
  );
}