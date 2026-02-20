import { useState } from 'react';
import { UserPlus, Search, History, Wallet, Trash2, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FiadoAtivo, FiadoHistorico } from '@/types';

interface FiadoProps {
  fiadosAtivos: FiadoAtivo[];
  historico: FiadoHistorico[];
  addFiado: (nome: string, valor: number) => void;
  pagarFiado: (id: string) => void;
  excluirHistorico: (id: string) => void;
}

// Sub-componente para cada linha de fiado para permitir expansão individual
function FiadoItem({ fiado, pagarFiado }: { fiado: FiadoAtivo, pagarFiado: (id: string) => void }) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="border rounded-xl shadow-sm bg-white overflow-hidden mb-3">
      <div 
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-slate-100 rounded-full text-slate-500">
            {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </div>
          <div>
            <h3 className="font-bold text-slate-800">{fiado.nome}</h3>
            <p className="text-xs text-slate-500 flex items-center mt-1">
              <Clock size={12} className="mr-1" />
              Desde: {new Date(fiado.dataInicio).toLocaleDateString('pt-BR')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <span className="text-lg font-bold text-red-500">
            {fiado.valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </span>
          <Button 
            onClick={(e) => {
              e.stopPropagation(); // Impede de expandir/fechar ao clicar no botão
              pagarFiado(fiado.id);
            }}
            className="bg-emerald-500 hover:bg-emerald-600 text-white h-9 px-4"
          >
            Quitar
          </Button>
        </div>
      </div>

      {/* Detalhes dos Lançamentos (Só aparece se estiver expandido) */}
      {isExpanded && (
        <div className="bg-slate-50 border-t p-4 space-y-2 animate-in slide-in-from-top-2 duration-200">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Histórico de compras:</h4>
          {fiado.entradas && fiado.entradas.length > 0 ? (
            fiado.entradas.map((entrada: any, index: number) => (
              <div key={index} className="flex justify-between items-center text-sm py-2 border-b border-slate-200 last:border-0">
                <span className="text-slate-600">
                  {new Date(entrada.data).toLocaleDateString('pt-BR')} - {new Date(entrada.data).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})}
                </span>
                <span className="font-semibold text-slate-700">
                  {entrada.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-400">Nenhum detalhe disponível.</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function Fiado({ fiadosAtivos, historico, addFiado, pagarFiado, excluirHistorico }: FiadoProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [novoNome, setNovoNome] = useState('');
  const [novoValor, setNovoValor] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoNome || !novoValor) return;
    addFiado(novoNome, parseFloat(novoValor));
    setNovoNome('');
    setNovoValor('');
  };

  const filteredAtivos = fiadosAtivos.filter(f => 
    f.nome.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-slate-800">Gestão de Fiados</h1>
        <div className="relative w-64">
          <Input
            id="search-fiado"
            label="Procurar"
            placeholder="Nome do cliente..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
          <Search className="absolute left-3 top-8 w-4 h-4 text-slate-400" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-1 h-fit">
          <CardHeader>
            <CardTitle className="flex items-center text-lg">
              <UserPlus className="mr-2 text-emerald-500" />
              Novo Lançamento
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="space-y-4">
              <Input
                id="cliente"
                label="Cliente"
                value={novoNome}
                onChange={(e) => setNovoNome(e.target.value)}
                placeholder="Nome"
              />
              <Input
                id="valor"
                label="Valor (R$)"
                type="number"
                step="0.01"
                value={novoValor}
                onChange={(e) => setNovoValor(e.target.value)}
                placeholder="0,00"
              />
              <Button type="submit" className="w-full">Lançar Fiado</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center text-lg">
              <Wallet className="mr-2 text-amber-500" />
              Dívidas Ativas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              {filteredAtivos.map((fiado) => (
                <FiadoItem key={fiado.id} fiado={fiado} pagarFiado={pagarFiado} />
              ))}
              {filteredAtivos.length === 0 && (
                <p className="text-center text-slate-400 py-8">Nenhum fiado ativo.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center text-lg">
            <History className="mr-2 text-slate-500" />
            Histórico de Recebimentos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-slate-500 border-b">
                  <th className="pb-4 font-semibold">Cliente</th>
                  <th className="pb-4 font-semibold">Valor Pago</th>
                  <th className="pb-4 font-semibold">Data</th>
                  <th className="pb-4 font-semibold">Duração</th>
                  <th className="pb-4 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {historico.map((h) => (
                  <tr key={h.id} className="group hover:bg-slate-50">
                    <td className="py-4 font-medium">{h.nome}</td>
                    <td className="py-4 text-emerald-600 font-bold">
                      {h.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </td>
                    <td className="py-4 text-slate-500">
                      {new Date(h.dataPagamento).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="py-4 text-slate-400 text-sm">{h.duracao}</td>
                    <td className="py-4 text-right">
                      <button 
                        onClick={() => excluirHistorico(h.id)}
                        className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}