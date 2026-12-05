package com.facilitalab.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import com.facilitalab.models.Notificacao;

public interface NotificacaoRepository extends JpaRepository<Notificacao, Long> {

    List<Notificacao> findByDestinatarioIdOrderByDataCriacaoDesc(Long destinatarioId);

    List<Notificacao> findByDestinatarioIdAndLidaFalseOrderByDataCriacaoDesc(Long destinatarioId);

    @Transactional
    void deleteByPedidoId(Long pedidoId);
}