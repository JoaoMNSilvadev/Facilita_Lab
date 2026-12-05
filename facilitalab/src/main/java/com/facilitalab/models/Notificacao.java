package com.facilitalab.models;

import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@Entity
@Table(name = "notificacao")
public class Notificacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "destinatario_id", updatable = false)
    private Usuario destinatario;

    @ManyToOne(optional = false)
    @JoinColumn(name = "pedido_id", updatable = false)
    private Pedido pedido;

    @ManyToOne(optional = false)
    @JoinColumn(name = "comentario_id", updatable = false)
    private ComentarioPedido comentario;

    @Column(name = "lida", nullable = false)
    private boolean lida;

    @Column(name = "data_criacao", nullable = false, updatable = false)
    private LocalDateTime dataCriacao;

    public Notificacao(Usuario destinatario, Pedido pedido, ComentarioPedido comentario) {
        this.destinatario = destinatario;
        this.pedido = pedido;
        this.comentario = comentario;
        this.lida = false;
        this.dataCriacao = LocalDateTime.now();
    }

    public void marcarComoLida() {
        this.lida = true;
    }
}