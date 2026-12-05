package com.facilitalab.models;

import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@Entity
@Table(name = "edicao_pedido")
public class EdicaoPedido {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "pedido_id", updatable = false)
    private Pedido pedido;

    @ManyToOne(optional = false)
    @JoinColumn(name = "usuario_id", updatable = false)
    private Usuario usuario;

    @Enumerated(EnumType.STRING)
    @Column(name = "perfil", nullable = false, updatable = false)
    private PerfilEnum perfil;

    @Column(name = "alteracoes", nullable = false, length = 1000, updatable = false)
    private String alteracoes;

    @Column(name = "data_hora", nullable = false, updatable = false)
    private LocalDateTime dataHora;

    public EdicaoPedido(Pedido pedido, Usuario usuario, String alteracoes) {
        this.pedido = pedido;
        this.usuario = usuario;
        this.perfil = usuario.getPerfil();
        this.alteracoes = alteracoes;
        this.dataHora = LocalDateTime.now();
    }
}