package com.facilitalab.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import com.facilitalab.models.EdicaoPedido;

public interface EdicaoPedidoRepository extends JpaRepository<EdicaoPedido, Long> {

    List<EdicaoPedido> findByPedidoIdOrderByDataHoraAsc(Long pedidoId);

    @Transactional
    void deleteByPedidoId(Long pedidoId);
}