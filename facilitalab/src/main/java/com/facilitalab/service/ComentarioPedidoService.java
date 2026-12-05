package com.facilitalab.service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.facilitalab.dtos.ComentarioSaidaDTO;
import com.facilitalab.exception.AcessoNegadoException;
import com.facilitalab.models.ComentarioPedido;
import com.facilitalab.models.Notificacao;
import com.facilitalab.models.Pedido;
import com.facilitalab.models.PerfilEnum;
import com.facilitalab.models.Usuario;
import com.facilitalab.repository.ComentarioPedidoRepository;
import com.facilitalab.repository.NotificacaoRepository;
import com.facilitalab.repository.PedidoRepository;
import com.facilitalab.repository.UsuarioRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ComentarioPedidoService {

    private final ComentarioPedidoRepository comentarioRepository;
    private final NotificacaoRepository notificacaoRepository;
    private final PedidoRepository pedidoRepository;
    private final UsuarioRepository usuarioRepository;

    private Usuario autenticado() {
        return (Usuario) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    }

    private Pedido buscarPedido(Long id) {
        return pedidoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pedido não encontrado"));
    }

    private void verificarAcesso(Pedido pedido, Usuario usuario) {
        if (usuario.getPerfil() == PerfilEnum.DENTISTA
                && !pedido.getDentista().getId().equals(usuario.getId())) {
            throw new AcessoNegadoException();
        }
        if (usuario.getPerfil() == PerfilEnum.CADISTA
                && pedido.getCadista() != null
                && !pedido.getCadista().getId().equals(usuario.getId())) {
            throw new AcessoNegadoException();
        }
    }

    @Transactional
    public ComentarioSaidaDTO comentar(Long pedidoId, String texto) {
        Pedido pedido = buscarPedido(pedidoId);
        Usuario autor = autenticado();
        verificarAcesso(pedido, autor);

        ComentarioPedido comentario = comentarioRepository.save(
                new ComentarioPedido(pedido, autor, texto.trim()));

        // RF-24: dentista dono, cadista atribuído e toda a recepção (menos o autor)
        Map<Long, Usuario> destinatarios = new LinkedHashMap<>();
        destinatarios.put(pedido.getDentista().getId(), pedido.getDentista());
        if (pedido.getCadista() != null) {
            destinatarios.put(pedido.getCadista().getId(), pedido.getCadista());
        }
        usuarioRepository.findByPerfil(PerfilEnum.RECEPCAO)
                .forEach(u -> destinatarios.put(u.getId(), u));
        destinatarios.remove(autor.getId());

        destinatarios.values().forEach(d ->
                notificacaoRepository.save(new Notificacao(d, pedido, comentario)));

        return converter(comentario);
    }

    public List<ComentarioSaidaDTO> listar(Long pedidoId) {
        Pedido pedido = buscarPedido(pedidoId);
        verificarAcesso(pedido, autenticado());
        return comentarioRepository.findByPedidoIdOrderByDataHoraAsc(pedidoId).stream()
                .map(this::converter)
                .collect(Collectors.toList());
    }

    // Usado ao excluir o pedido inteiro (notificações referenciam os comentários)
    @Transactional
    public void removerDoPedido(Long pedidoId) {
        notificacaoRepository.deleteByPedidoId(pedidoId);
        comentarioRepository.deleteByPedidoId(pedidoId);
    }

    private ComentarioSaidaDTO converter(ComentarioPedido c) {
        return new ComentarioSaidaDTO(c.getId(), c.getAutor().getNome(), c.getPerfilAutor(),
                c.getTexto(), c.getDataHora());
    }
}