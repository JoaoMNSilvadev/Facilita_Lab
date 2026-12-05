package com.facilitalab.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.facilitalab.dtos.NotificacaoSaidaDTO;
import com.facilitalab.exception.AcessoNegadoException;
import com.facilitalab.models.Notificacao;
import com.facilitalab.models.Usuario;
import com.facilitalab.repository.NotificacaoRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class NotificacaoService {

    private final NotificacaoRepository notificacaoRepository;

    private Usuario autenticado() {
        return (Usuario) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    }

    public List<NotificacaoSaidaDTO> listarMinhas(boolean apenasNaoLidas) {
        Long usuarioId = autenticado().getId();
        List<Notificacao> lista = apenasNaoLidas
                ? notificacaoRepository.findByDestinatarioIdAndLidaFalseOrderByDataCriacaoDesc(usuarioId)
                : notificacaoRepository.findByDestinatarioIdOrderByDataCriacaoDesc(usuarioId);
        return lista.stream().map(this::converter).collect(Collectors.toList());
    }

    @Transactional
    public NotificacaoSaidaDTO marcarComoLida(Long id) {
        Notificacao notificacao = notificacaoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Notificação não encontrada"));

        if (!notificacao.getDestinatario().getId().equals(autenticado().getId())) {
            throw new AcessoNegadoException();
        }
        notificacao.marcarComoLida();
        return converter(notificacaoRepository.save(notificacao));
    }

    private NotificacaoSaidaDTO converter(Notificacao n) {
        String texto = n.getComentario().getTexto();
        String trecho = texto.length() > 100 ? texto.substring(0, 100) + "..." : texto;
        return new NotificacaoSaidaDTO(n.getId(), n.getPedido().getId(), n.getComentario().getId(),
                n.getComentario().getAutor().getNome(), trecho, n.isLida(), n.getDataCriacao());
    }
}