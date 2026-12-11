import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PedidoForm } from '../components/PedidoForm';
import { UploadStl } from '../components/UploadStl';
import { useAuth } from '../context/AuthContext';
import { criarPedido } from '../services/pedidoService';
import { tratarErroDeFormulario } from '../utils/errosApi';
import { mapearErroParaCampoPedido } from '../utils/pedidoErros';
import { useToast } from '../components/Toast';

export function NovoPedido() {
  const { id: dentistaId } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const formRef = useRef(null);
  const [enviando, setEnviando] = useState(false);
  const [erroGeral, setErroGeral] = useState('');
  const [arquivoStl, setArquivoStl] = useState(null);
  const [arquivoErro, setArquivoErro] = useState('');

  const valoresIniciais = {
    nomePaciente: '',
    cor: '',
    tipoProtese: '',
    material: '',
    prioridade: 'NORMAL',
    prazoEntrega: '',
    observacoes: '',
    dentistaId,
  };

  async function handleSubmit(body) {
    if (!arquivoStl) {
      setArquivoErro('O arquivo STL é obrigatório.');
      return;
    }
    setArquivoErro('');
    setEnviando(true);
    setErroGeral('');
    formRef.current?.limparErros();
    try {
      await criarPedido(body, arquivoStl);
      toast.sucesso('Pedido criado com sucesso.');
      navigate('/app/meus-pedidos', { replace: true });
    } catch (err) {
      const { errosPorCampo, erroGeral: geral } = tratarErroDeFormulario(err, mapearErroParaCampoPedido);
      if (errosPorCampo) formRef.current?.setErros(errosPorCampo);
      setErroGeral(geral);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <PedidoForm
      ref={formRef}
      modo="criar"
      valoresIniciais={valoresIniciais}
      perfilLogado="DENTISTA"
      enviando={enviando}
      erroGeral={erroGeral}
      arquivoSlot={
        <UploadStl
          modo="criar"
          podeEnviar
          onArquivoEnviado={(f) => {
            setArquivoStl(f);
            setArquivoErro('');
          }}
        />
      }
      arquivoErro={arquivoErro}
      onSubmit={handleSubmit}
      titulo="Novo pedido"
      subtitulo="Preencha os dados e anexe o arquivo STL do scan"
      voltarPara="/app/meus-pedidos"
      textoVoltar="Voltar para meus pedidos"
      textoBotao="Enviar para triagem"
      textoEnviando="Enviando para triagem…"
    />
  );
}