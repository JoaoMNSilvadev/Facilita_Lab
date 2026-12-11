import { ESTADOS } from '../constants/enums';

export function estaEncerrado(estado) {
  return ESTADOS[estado]?.grupo === 'encerrados';
}

export function podeEnviarArquivo(perfil, estado) {
  if (perfil === 'DENTISTA') return estado === 'AGUARDANDO_INFORMACOES';
  if (perfil === 'CADISTA') return estado === 'EM_MODELAGEM' || estado === 'EM_CORRECAO';
  return false;
}

export function acoesDisponiveis(pedido, perfil) {
  const { id, estado } = pedido;
  const dentista = perfil === 'DENTISTA';
  const recepcao = perfil === 'RECEPCAO';
  const cadista = perfil === 'CADISTA';
  const gestor = perfil === 'GESTOR';
  const acoes = [];

  function mudarEstado(chave, rotulo, novoEstado, titulo, mensagem, sucesso) {
    acoes.push({ chave, tipo: 'estado', variante: 'primario', rotulo, novoEstado, titulo, mensagem, sucesso });
  }

  if (estado === 'AGUARDANDO_INFORMACOES' && (dentista || gestor)) {
    mudarEstado(
      'reenviar-triagem',
      'Reenviar para triagem',
      'AGUARDANDO_TRIAGEM',
      'Reenviar para triagem',
      'O pedido voltará para a fila de triagem da recepção. Confirme que você já enviou o que foi solicitado.',
      'Pedido reenviado para a triagem.'
    );
  }
  if (estado === 'EM_ANALISE' && (cadista || gestor)) {
    mudarEstado(
      'iniciar-modelagem',
      'Iniciar modelagem',
      'EM_MODELAGEM',
      'Iniciar modelagem',
      'O pedido passará para o estado Em Modelagem.',
      'Modelagem iniciada.'
    );
  }
  if (estado === 'EM_MODELAGEM' && (cadista || gestor)) {
    mudarEstado(
      'enviar-aprovacao',
      'Enviar para aprovação',
      'AGUARDANDO_APROVACAO_DESIGN',
      'Enviar para aprovação',
      'O design será enviado ao dentista para aprovação.',
      'Design enviado para aprovação.'
    );
  }
  if (estado === 'EM_CORRECAO' && (cadista || gestor)) {
    mudarEstado(
      'reenviar-aprovacao',
      'Reenviar para aprovação',
      'AGUARDANDO_APROVACAO_DESIGN',
      'Reenviar para aprovação',
      'O design corrigido será enviado novamente ao dentista.',
      'Design reenviado para aprovação.'
    );
  }
  if (estado === 'AGUARDANDO_APROVACAO_DESIGN' && (dentista || gestor)) {
    mudarEstado(
      'aprovar-design',
      'Aprovar design',
      'USINAGEM',
      'Aprovar design',
      'O pedido seguirá para a usinagem. Esta ação não pode ser desfeita.',
      'Design aprovado. O pedido segue para a usinagem.'
    );
  }
  if (estado === 'USINAGEM' && (recepcao || cadista || gestor)) {
    mudarEstado(
      'finalizar',
      'Finalizar pedido',
      'FINALIZADO',
      'Finalizar pedido',
      'O pedido será marcado como finalizado. Esta ação não pode ser desfeita.',
      'Pedido finalizado.'
    );
  }

  if (estado === 'AGUARDANDO_APROVACAO_DESIGN' && dentista) {
    acoes.push({
      chave: 'rejeitar-design',
      tipo: 'motivo',
      variante: 'aviso',
      rotulo: 'Rejeitar design',
      titulo: 'Rejeitar design',
      descricao: 'O pedido voltará para o cadista com a sua observação.',
      campo: 'O que precisa ser corrigido?',
      placeholder: 'Descreva os ajustes necessários no design',
      max: 450,
      textoConfirmar: 'Rejeitar design',
      sucesso: 'Correção solicitada ao cadista.',
    });
  }
  if (estado === 'AGUARDANDO_TRIAGEM' && (recepcao || gestor)) {
    acoes.push({
      chave: 'devolver',
      tipo: 'motivo',
      variante: 'aviso',
      rotulo: 'Devolver ao dentista',
      titulo: 'Devolver ao dentista',
      descricao: 'O dentista verá o motivo no pedido e poderá enviar as informações que faltam.',
      campo: 'Motivo da devolução',
      placeholder: 'Explique o que está faltando ou precisa ser corrigido',
      max: 500,
      textoConfirmar: 'Devolver pedido',
      sucesso: 'Pedido devolvido ao dentista.',
    });
  }

  if (!estaEncerrado(estado)) {
    acoes.push({
      chave: 'editar',
      tipo: 'link',
      variante: 'neutro',
      rotulo: 'Editar',
      destino: `/app/pedidos/${id}/editar`,
    });
  }
  if (!estaEncerrado(estado) && (recepcao || gestor)) {
    acoes.push({
      chave: 'cancelar',
      tipo: 'estado',
      variante: 'perigo',
      rotulo: 'Cancelar pedido',
      novoEstado: 'CANCELADO',
      titulo: 'Cancelar pedido',
      mensagem: `Tem certeza que deseja cancelar o pedido #${id}? Esta ação não pode ser desfeita.`,
      textoConfirmar: 'Cancelar pedido',
      textoCancelar: 'Voltar',
      perigo: true,
      sucesso: 'Pedido cancelado.',
    });
  }
  if (recepcao || gestor) {
    acoes.push({
      chave: 'excluir',
      tipo: 'excluir',
      variante: 'perigo',
      rotulo: 'Excluir',
      titulo: 'Excluir pedido',
      mensagem: `O pedido #${id} será excluído. Esta ação não pode ser desfeita.`,
      textoConfirmar: 'Excluir',
      perigo: true,
      sucesso: 'Pedido excluído.',
    });
  }

  return acoes;
}