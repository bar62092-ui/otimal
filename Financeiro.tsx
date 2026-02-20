import { useState, useEffect, useRef } from 'react';
import { Trash2, ArrowUpCircle, ArrowDownCircle, FileText } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Lancamento, Boleto } from '@/types';

interface FinanceiroProps {
  lancamentos: Lancamento[];
  addLancamento: (l: Omit<Lancamento, 'id' | 'data'>) => void;
  boletos: Boleto[];
  addBoleto: (b: Omit<Boleto, 'id'>) => void;
  excluirLancamento: (id: string) => void;
}

export default function Financeiro({ lancamentos, addLancamento, boletos, addBoleto, excluirLancamento }: FinanceiroProps) {
  const [valEntrada, setValEntrada] = useState('');
  const [valSaida, setValSaida] = useState('');
  
  // Referências para focar os inputs via teclado
  const inputEntradaRef = useRef<HTMLInputElement>(null);
  const inputSaidaRef = useRef<HTMLInputElement>(null);

  // Lógica dos atalhos de teclado (Home e End)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Home') {
        e.preventDefault();
        inputEntradaRef.current?.focus();
      }
      if (e.key === 'End') {
        e.preventDefault();
        inputSaidaRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const saldo = lancamentos.reduce((acc, l) => l.tipo === 'entrada' ? acc + l.valor : acc - l.valor, 0);
  const entradas = lancamentos.filter(l => l.tipo === 'entrada').reduce((acc, l) => acc + l.valor, 0);
  const saidas = lancamentos.filter(l => l.tipo === 'saida').reduce((acc, l) => acc + l.valor, 0);

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto font-sans">
      <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Controle Financeiro</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-sm"><CardContent className="pt-6"><p className="text-slate-500 font-bold mb-1 text-xs uppercase tracking-wider">Total Entradas</p><h2 className="text-3xl font-black text-emerald-600">R$ {entradas.toFixed(2)}</h2></CardContent></Card>
        <Card className="border-none shadow-sm"><CardContent className="pt-6"><p className="text-slate-500 font-bold mb-1 text-xs uppercase tracking-wider">Total Saídas</p><h2 className="text-3xl font-black text-red-600">R$ {saidas.toFixed(2)}</h2></CardContent></Card>
        <Card className="border-none shadow-sm bg-blue-50"><CardContent className="pt-6"><p className="text-blue-500 font-bold mb-1 text-xs uppercase tracking-wider">Saldo Atual</p><h2 className="text-3xl font-black text-blue-700">R$ {saldo.toFixed(2)}</h2></CardContent></Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card className="border-none shadow-sm">
            <CardHeader><CardTitle className="flex items-center text-slate-700 font-bold"><FileText className="mr-2 text-slate-400"/>Boletos a Pagar</CardTitle></CardHeader>
            <CardContent>
               <div className="grid grid-cols-3 gap-4 mb-4">
                 <Input id="nb" label="Nome" placeholder="Ambev, Luz..." />
                 <Input id="vb" label="Valor" placeholder="0,00" />
                 <Input id="dt" label="Vencimento" type="date" />
               </div>
               <div className="flex justify-end"><Button className="bg-slate-800 text-xs">Adicionar Boleto</Button></div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm overflow-hidden">
            <CardHeader><CardTitle className="text-slate-700 font-bold">Histórico Recente</CardTitle></CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                {lancamentos.sort((a,b) => new Date(b.data).getTime() - new Date(a.data).getTime()).slice(0, 10).map(l => (
                  <div key={l.id} className="flex justify-between items-center p-4 hover:bg-slate-50 group transition-all">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-full ${l.tipo === 'entrada' ? 'bg-emerald-50 text-emerald-500' : 'bg-red-50 text-red-500'}`}>
                        {l.tipo === 'entrada' ? <ArrowUpCircle size={18}/> : <ArrowDownCircle size={18}/>}
                      </div>
                      <div>
                        <p className="font-bold text-slate-700 text-sm">{l.descricao}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">{new Date(l.data).toLocaleString('pt-BR')}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={`font-black ${l.tipo === 'entrada' ? 'text-emerald-600' : 'text-red-600'}`}>
                        {l.tipo === 'entrada' ? '+' : '-'} R$ {l.valor.toFixed(2)}
                      </span>
                      <button onClick={() => excluirLancamento(l.id)} className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500 transition-all">
                        <Trash2 size={18}/>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-none shadow-sm border-l-4 border-l-emerald-500">
            <CardHeader><CardTitle className="text-xs font-black uppercase text-emerald-600 flex items-center tracking-widest"><ArrowUpCircle className="mr-2" size={16}/>Entrada Rápida [HOME]</CardTitle></CardHeader>
            <CardContent className="space-y-4">
               <input 
                 ref={inputEntradaRef}
                 type="number"
                 placeholder="R$ 0,00"
                 className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none font-bold"
                 value={valEntrada}
                 onChange={e => setValEntrada(e.target.value)}
                 onKeyDown={(e) => {
                   if(e.key === 'Enter') {
                     addLancamento({descricao: 'Entrada rápida', valor: parseFloat(valEntrada), tipo: 'entrada'});
                     setValEntrada('');
                   }
                 }}
               />
               <p className="text-[9px] text-slate-400 font-bold uppercase">Aperte ENTER para confirmar</p>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm border-l-4 border-l-red-500">
            <CardHeader><CardTitle className="text-xs font-black uppercase text-red-600 flex items-center tracking-widest"><ArrowDownCircle className="mr-2" size={16}/>Saída Rápida [END]</CardTitle></CardHeader>
            <CardContent className="space-y-4">
               <input 
                 ref={inputSaidaRef}
                 type="number"
                 placeholder="R$ 0,00"
                 className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-red-500 outline-none font-bold"
                 value={valSaida}
                 onChange={e => setValSaida(e.target.value)}
                 onKeyDown={(e) => {
                   if(e.key === 'Enter') {
                     addLancamento({descricao: 'Saída rápida', valor: parseFloat(valSaida), tipo: 'saida'});
                     setValSaida('');
                   }
                 }}
               />
               <p className="text-[9px] text-slate-400 font-bold uppercase">Aperte ENTER para confirmar</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}