import { useState, useEffect, useMemo, useRef } from 'react';
import { Plus, Search, Trash2, MinusCircle, PlusCircle, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Produto, Comanda, Lancamento } from '@/types';
import Modal from '@/components/ui/Modal';
import { ref, set, push, remove } from 'firebase/database';
import { rtdb } from '@/firebase';

interface ComandasProps {
  produtos: Produto[];
  addProduto: (novoProduto: Omit<Produto, 'id'>) => Produto;
  comandas: Comanda[];
  addLancamento: (lancamento: Omit<Lancamento, 'id' | 'data'>) => void;
}

export default function Comandas({ produtos, addProduto, comandas, addLancamento }: ComandasProps) {
  const [activeComandaId, setActiveComandaId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [novoProdutoInfo, setNovoProdutoInfo] = useState<{ nome: string; venda: string } | null>(null);
  const [novoProdutoCusto, setNovoProdutoCusto] = useState('');
  const [pendingComandaId, setPendingComandaId] = useState<string | null>(null);
  
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Garante que existam comandas e define a ativa
  useEffect(() => {
    if (comandas.length === 0) {
      const initialComandas: Record<string, Comanda> = {};
      for (let i = 1; i <= 10; i++) {
        const newId = `comanda-init-${i}`;
        initialComandas[newId] = { id: newId, nome: `Comanda ${i}`, items: [] };
      }
      set(ref(rtdb, 'comandas'), initialComandas);
    } else if (!activeComandaId) {
      setActiveComandaId(comandas[0].id);
    }
  }, [comandas.length, activeComandaId]);

  // Navegação pelos atalhos * e -
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Se estiver digitando em um input, não troca de comanda
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        if (e.key !== 'Enter') return;
      }

      if (e.key === '*' || e.key === '-') {
        e.preventDefault();
        const currentIndex = comandas.findIndex(c => c.id === activeComandaId);
        if (currentIndex === -1) return;

        let nextIndex;
        if (e.key === '*') { // Próxima
          nextIndex = (currentIndex + 1) % comandas.length;
        } else { // Anterior
          nextIndex = (currentIndex - 1 + comandas.length) % comandas.length;
        }
        setActiveComandaId(comandas[nextIndex].id);
        setSearchTerm('');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [comandas, activeComandaId]);

  const activeComanda = useMemo(() => {
    return comandas.find(c => c.id === activeComandaId) || null;
  }, [comandas, activeComandaId]);

  const filteredProdutos = useMemo(() => {
    if (!searchTerm) return [];
    return produtos.filter(p => p.nome.toLowerCase().includes(searchTerm.toLowerCase())).slice(0, 5);
  }, [searchTerm, produtos]);

  const addItemToComanda = (produto: Produto) => {
    if (!activeComanda) return;
    const updatedItems = [...(activeComanda.items || [])];
    const itemExists = updatedItems.find(item => item.produtoId === produto.id);

    if (itemExists) {
      itemExists.quantidade += 1;
    } else {
      updatedItems.push({ produtoId: produto.id, nome: produto.nome, venda: produto.venda, quantidade: 1 });
    }
    
    set(ref(rtdb, `comandas/${activeComanda.id}/items`), updatedItems);
    setSearchTerm('');
    searchInputRef.current?.focus();
  };

  const updateQuantity = (produtoId: string, change: number) => {
    if (!activeComanda) return;
    let updatedItems = [...(activeComanda.items || [])];
    const item = updatedItems.find(i => i.produtoId === produtoId);

    if (item) {
      item.quantidade += change;
      if (item.quantidade <= 0) {
        updatedItems = updatedItems.filter(i => i.produtoId !== produtoId);
      }
      set(ref(rtdb, `comandas/${activeComanda.id}/items`), updatedItems);
    }
  };

  const fecharComanda = () => {
    if (!activeComanda) return;
    const total = (activeComanda.items || []).reduce((acc, item) => acc + item.venda * item.quantidade, 0);
    
    if (total === 0) return alert("Comanda vazia!");

    if (confirm(`Fechar ${activeComanda.nome} - Total: R$ ${total.toFixed(2)}?`)) {
      addLancamento({ tipo: 'entrada', descricao: `Venda - ${activeComanda.nome}`, valor: total });
      set(ref(rtdb, `comandas/${activeComanda.id}/items`), []);
      alert("Comanda paga e limpa!");
    }
  };

  const totalComanda = (activeComanda?.items || []).reduce((acc, item) => acc + item.venda * item.quantidade, 0);

  return (
    <div className="p-4 h-screen bg-slate-900 flex flex-col items-center justify-center">
      {/* Indicador de Navegação Superior */}
      <div className="flex gap-2 mb-4 overflow-x-auto max-w-full p-2 no-scrollbar">
        {comandas.map((c) => (
          <div 
            key={c.id} 
            className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
              c.id === activeComandaId ? 'bg-emerald-500 text-white scale-110' : 'bg-slate-700 text-slate-400'
            }`}
          >
            {c.nome}
          </div>
        ))}
      </div>

      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[85vh]">
        {/* Cabeçalho da Comanda Focada */}
        <div className="bg-emerald-600 p-6 text-white flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-black uppercase tracking-tighter">{activeComanda?.nome}</h2>
            <p className="text-emerald-100 text-xs font-bold">Use [ * ] e [ - ] para trocar de comanda</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase font-bold opacity-80">Total Geral</p>
            <p className="text-4xl font-black">R$ {totalComanda.toFixed(2)}</p>
          </div>
        </div>

        {/* Busca de Produtos - Focada */}
        <div className="p-4 border-b bg-slate-50 relative">
          <div className="relative">
            <input 
              ref={searchInputRef}
              autoFocus
              type="text"
              placeholder="Digite o nome do produto..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full text-xl border-2 border-slate-200 rounded-2xl px-5 py-4 focus:border-emerald-500 outline-none transition-all shadow-inner"
            />
            <Search className="absolute right-5 top-5 text-slate-400" size={24} />
          </div>

          {filteredProdutos.length > 0 && (
            <div className="absolute z-50 left-4 right-4 bg-white border-2 border-emerald-500 rounded-2xl mt-1 shadow-2xl overflow-hidden">
              {filteredProdutos.map(p => (
                <div 
                  key={p.id}
                  className="p-4 flex justify-between items-center hover:bg-emerald-50 cursor-pointer border-b last:border-0 transition-colors"
                  onClick={() => addItemToComanda(p)}
                >
                  <span className="font-bold text-slate-700">{p.nome}</span>
                  <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-lg font-black text-sm">
                    R$ {p.venda.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Lista de Itens Grande */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white">
          {(activeComanda?.items || []).length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-300 opacity-50">
              <PlusCircle size={64} />
              <p className="font-bold mt-2 text-xl italic">Comanda Vazia</p>
            </div>
          ) : (
            activeComanda?.items?.map(item => (
              <div key={item.produtoId} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-4">
                  <div className="flex flex-col items-center bg-white rounded-xl border shadow-sm p-1">
                    <button onClick={() => updateQuantity(item.produtoId, 1)} className="text-emerald-500 hover:scale-125 transition-transform"><PlusCircle size={24}/></button>
                    <span className="font-black text-lg py-1">{item.quantidade}</span>
                    <button onClick={() => updateQuantity(item.produtoId, -1)} className="text-red-500 hover:scale-125 transition-transform"><MinusCircle size={24}/></button>
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 text-lg">{item.nome}</p>
                    <p className="text-xs text-slate-400 font-bold tracking-widest uppercase">Unitário: R$ {item.venda.toFixed(2)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-black text-xl text-slate-800">R$ {(item.venda * item.quantidade).toFixed(2)}</p>
                  <button onClick={() => updateQuantity(item.produtoId, -item.quantidade)} className="text-slate-300 hover:text-red-500 transition-colors mt-1"><Trash2 size={18}/></button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Ações Inferiores */}
        <div className="p-6 bg-slate-100 border-t grid grid-cols-2 gap-4">
          <Button 
            onClick={() => set(ref(rtdb, `comandas/${activeComanda?.id}/items`), [])}
            className="bg-white text-slate-500 border-2 border-slate-200 h-16 rounded-2xl font-bold hover:bg-red-50 hover:text-red-500 hover:border-red-200"
          >
            LIMPAR TUDO
          </Button>
          <Button 
            onClick={fecharComanda}
            className="bg-emerald-600 text-white h-16 rounded-2xl font-black text-xl shadow-lg shadow-emerald-200 hover:bg-emerald-700 active:scale-95 transition-all"
          >
            FECHAR CONTA
          </Button>
        </div>
      </div>
    </div>
  );
}