import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom'
import { ProtectedRoute } from './ProtectedRoute'
import { Layout } from '../components/Layout'
import { Login } from '../pages/Login'
import { AcessoNegado } from '../pages/AcessoNegado'
import { NaoEncontrada } from '../pages/NaoEncontrada'
import { useAuth } from '../context/AuthContext'
import { rotaInicialPorPerfil } from '../services/authService'
import { RecuperarSenha } from '../pages/RecuperarSenha'
import { RedefinirSenha } from '../pages/RedefinirSenha'
import { Usuarios } from '../pages/Usuarios'
import { NovoUsuario } from '../pages/NovoUsuario'
import { EditarUsuario } from '../pages/EditarUsuario'
import { NovoPedido } from '../pages/NovoPedido'
import { MeusPedidos } from '../pages/MeusPedidos'
import { DetalhePedido } from '../pages/DetalhePedido'
import { EditarPedido } from '../pages/EditarPedido'
import { DashboardDentista } from '../pages/DashboardDentista'
import { PedidosGeral } from '../pages/PedidosGeral'
import { Triagem } from '../pages/Triagem'
import { DashboardRecepcao } from '../pages/DashboardRecepcao'
import { DashboardGestor } from '../pages/DashboardGestor'
import { Producao } from '../pages/Producao'
import { FilaModelagem } from '../pages/FilaModelagem'
import { DashboardCadista } from '../pages/DashboardCadista'
import { Perfil } from '../pages/Perfil'
import { Relatorios } from '../pages/Relatorios'

function RedirecionarParaHome() {
  const { perfil } = useAuth()
  return <Navigate to={rotaInicialPorPerfil(perfil)} replace />
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/recuperar-senha" element={<RecuperarSenha />} />
        <Route path="/redefinir-senha" element={<RedefinirSenha />} />
        <Route path="/app/403" element={<AcessoNegado />} />
        <Route path="/app" element={<RedirecionarParaHome />} />
        <Route path="*" element={<NaoEncontrada />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route element={<ProtectedRoute perfis={['GESTOR']} />}>
              <Route path="/app/dashboard" element={<DashboardGestor />} />
              <Route path="/app/relatorios" element={<Relatorios />} />
            </Route>

            <Route element={<ProtectedRoute perfis={['DENTISTA']} />}>
              <Route path="/app/dashboard-dentista" element={<DashboardDentista />} />
              <Route path="/app/meus-pedidos" element={<MeusPedidos />} />
              <Route path="/app/pedidos/novo" element={<NovoPedido />} />
            </Route>

            <Route element={<ProtectedRoute perfis={['RECEPCAO']} />}>
              <Route path="/app/dashboard-recepcao" element={<DashboardRecepcao />} />
              <Route path="/app/triagem" element={<Triagem />} />
            </Route>

            <Route element={<ProtectedRoute perfis={['CADISTA']} />}>
              <Route path="/app/dashboard-cadista" element={<DashboardCadista />} />
              <Route path="/app/fila-modelagem" element={<FilaModelagem />} />
            </Route>

            <Route element={<ProtectedRoute perfis={['GESTOR', 'RECEPCAO']} />}>
              <Route path="/app/usuarios" element={<Usuarios />} />
              <Route path="/app/usuarios/novo" element={<NovoUsuario />} />
              <Route path="/app/usuarios/:id/editar" element={<EditarUsuario />} />
              <Route path="/app/producao" element={<Producao />} />
            </Route>

            <Route element={<ProtectedRoute perfis={['GESTOR', 'RECEPCAO', 'CADISTA']} />}>
              <Route path="/app/pedidos" element={<PedidosGeral />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="/app/pedidos/:id" element={<DetalhePedido />} />
              <Route path="/app/pedidos/:id/editar" element={<EditarPedido />} />
              <Route path="/app/perfil" element={<Perfil />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}