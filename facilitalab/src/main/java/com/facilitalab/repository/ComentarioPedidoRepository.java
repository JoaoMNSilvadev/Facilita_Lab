package com.facilitalab.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import com.facilitalab.models.ComentarioPedido;

public interface ComentarioPedidoRepository extends JpaRepository<ComentarioPedido, Long> {

    List<ComentarioPedido> findByPedidoIdOrderByDataHoraAsc(Long pedidoId);

    @Transactional
    void deleteByPedidoId(Long pedidoId);
}