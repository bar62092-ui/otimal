import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ref, onValue, set, push, remove } from 'firebase/database';
import { rtdb } from './firebase'; 
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Estoque from './pages/Estoque';
import Comandas from './pages/Comandas';
import Financeiro from './pages/Financeiro';
import Planner from './pages/Planner';
import Fiado from './pages/Fiado';
import ShoppingList from './pages/ShoppingList';
import { Produto, Comanda, Lancamento, Boleto, FiadoAtivo, FiadoHistorico, Fornecedor } from './types';
import { formatDistanceToNowStrict } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function App() {
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [comandas, setComandas] = useState<Comanda[]>([]);
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [boletos, setBoletos] = useState<Boleto[]>([]);
  const [fiadosAtivos, setFiadosAtivos] = useState<FiadoAtivo[]>([]);
  const [historicoFiado, setHistoricoFiado] = useState<FiadoHistorico[]>([]);
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);

  useEffect(() => {
    const fetchData = (path: string, setter: Function) => {
      onValue(ref(rtdb, path), (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const mappedData = Object.entries(data).map(([key, value]: [string, any]) => ({
            ...value,
            id: key 
          }));
          setter(mappedData);
        } else {
          setter([]);
        }
      });
    };

    fetchData('produtos', setProdutos);
    fetchData('comandas', setComandas);
    fetchData('lancamentos', setLancamentos);
    fetchData('boletos', setBoletos);
    fetchData('fiadosAtivos', setFiadosAtivos);
    fetchData('historicoFiado', setHistoricoFiado);
    fetchData('fornecedores', setFornecedores);
  }, []);

  // FUNÇÃO CORRIGIDA: Agora ela salva no Firebase e retorna o produto para a UI
  const addProduto = (novoProduto: Omit<Produto, 'id'>) => {
    const newProdutoRef = push(ref(rtdb, 'produtos'));
    const produtoCriado = { ...novoProduto, id: newProdutoRef.key! };
    set(newProdutoRef, produtoCriado);
    return produtoCriado;
  };

  const addLancamento = (lancamento: Omit<Lancamento, 'id' | 'data'>) => {
    const newLancamentoRef = push(ref(rtdb, 'lancamentos'));
    set(newLancamentoRef, { ...lancamento, id: newLancamentoRef.key!, data: new Date().toISOString() });
  };

  const excluirLancamento = (id: string) => {
    if (confirm("Deseja excluir este lançamento?")) {
      remove(ref(rtdb, `lancamentos/${id}`));
    }
  };

  const addBoleto = (boleto: Omit<Boleto, 'id'>) => {
    const newBoletoRef = push(ref(rtdb, 'boletos'));
    set(newBoletoRef, { ...boleto, id: newBoletoRef.key! });
  };

  const addFiado = (nome: string, valor: number) => {
    const fiadoExistente = fiadosAtivos.find(f => f.nome.toLowerCase() === nome.toLowerCase());
    const agora = new Date().toISOString();
    if (fiadoExistente) {
        const fiadoRef = ref(rtdb, `fiadosAtivos/${fiadoExistente.id}`);
        const novaEntrada = { id: push(ref(rtdb)).key!, valor, data: agora };
        const updatedEntradas = [...(fiadoExistente.entradas || []), novaEntrada];
        set(fiadoRef, { ...fiadoExistente, entradas: updatedEntradas, valorTotal: (fiadoExistente.valorTotal || 0) + valor });
    } else {
      const newFiadoRef = push(ref(rtdb, 'fiadosAtivos'));
      const novaEntrada = { id: push(ref(rtdb)).key!, valor, data: agora };
      set(newFiadoRef, { id: newFiadoRef.key!, nome, entradas: [novaEntrada], valorTotal: valor, dataInicio: agora });
    }
  };

  const pagarFiado = (id: string) => {
    const fiadoPago = fiadosAtivos.find(f => f.id === id);
    if (!fiadoPago) return;
    const hoje = new Date();
    const novoHistoricoRef = push(ref(rtdb, 'historicoFiado'));
    const novoHistorico: FiadoHistorico = {
      id: fiadoPago.id,
      nome: fiadoPago.nome,
      valor: fiadoPago.valorTotal,
      dataPagamento: hoje.toISOString(),
      duracao: formatDistanceToNowStrict(new Date(fiadoPago.dataInicio), { locale: ptBR, addSuffix: false })
    };
    set(novoHistoricoRef, novoHistorico);
    remove(ref(rtdb, `fiadosAtivos/${id}`));
  };

  const excluirHistoricoFiado = (id: string) => {
    if (confirm("Excluir do histórico?")) {
      remove(ref(rtdb, `historicoFiado/${id}`));
    }
  };

  return (
    <Router>
      <div className="flex h-screen bg-slate-100 font-sans">
        <Sidebar />
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Dashboard 
              lancamentos={lancamentos} 
              fiadosAtivos={fiadosAtivos} 
              comandas={comandas} 
              addLancamento={addLancamento} 
              addFiado={addFiado} 
              addProduto={addProduto} 
            />} />
            <Route path="/estoque" element={<Estoque produtos={produtos} addProduto={addProduto} />} />
            <Route path="/comandas" element={<Comandas produtos={produtos} addProduto={addProduto} comandas={comandas} addLancamento={addLancamento} />} />
            <Route path="/financeiro" element={<Financeiro lancamentos={lancamentos} addLancamento={addLancamento} boletos={boletos} addBoleto={addBoleto} excluirLancamento={excluirLancamento} />} />
            <Route path="/planner" element={<Planner fornecedores={fornecedores} />} />
            <Route path="/fiado" element={<Fiado fiadosAtivos={fiadosAtivos} historico={historicoFiado} addFiado={addFiado} pagarFiado={pagarFiado} excluirHistorico={excluirHistoricoFiado} />} />
            <Route path="/lista-de-compras" element={<ShoppingList produtos={produtos} />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}