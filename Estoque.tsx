import { useState, useMemo } from 'react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { PackagePlus, DollarSign, Percent } from 'lucide-react';
import { Produto } from '@/types';

interface EstoqueProps {
  produtos: Produto[];
  addProduto: (novoProduto: Omit<Produto, 'id'>) => Produto;
}

export default function Estoque({ produtos, addProduto }: EstoqueProps) {
  const [nome, setNome] = useState('');
  const [custo, setCusto] = useState('');
  const [venda, setVenda] = useState('');

  const { lucro, porcentagem } = useMemo(() => {
    const custoNum = parseFloat(custo);
    const vendaNum = parseFloat(venda);
    if (isNaN(custoNum) || isNaN(vendaNum) || custoNum <= 0 || vendaNum <= 0) {
      return { lucro: 0, porcentagem: 0 };
    }
    const lucroCalc = vendaNum - custoNum;
    const porcentagemCalc = (lucroCalc / custoNum) * 100;
    return { lucro: lucroCalc, porcentagem: porcentagemCalc };
  }, [custo, venda]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addProduto({
      nome,
      custo: parseFloat(custo),
      venda: parseFloat(venda),
    });
    setNome('');
    setCusto('');
    setVenda('');
  };

  return (
    <div className="p-8 space-y-8">
      <h1 className="text-3xl font-bold text-slate-800">Gestão de Estoque</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center">
              <PackagePlus className="w-6 h-6 mr-3 text-emerald-500" />
              Adicionar Novo Produto
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <Input
                id="nome-produto"
                label="Nome do Produto"
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
              <Input
                id="valor-custo"
                label="Valor de Custo (R$)"
                type="number"
                step="0.01"
                value={custo}
                onChange={(e) => setCusto(e.target.value)}
                required
              />
              <Input
                id="valor-venda"
                label="Valor de Venda (R$)"
                type="number"
                step="0.01"
                value={venda}
                onChange={(e) => setVenda(e.target.value)}
                required
              />
              <div className="pt-4">
                <Button type="submit">Adicionar ao Estoque</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-slate-600">
                  <DollarSign className="w-5 h-5 mr-2" />
                  Lucro (R$)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className={`text-4xl font-bold ${lucro >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {lucro.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-slate-600">
                  <Percent className="w-5 h-5 mr-2" />
                  Lucro (%)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className={`text-4xl font-bold ${lucro >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {porcentagem.toFixed(2)}%
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Produtos em Estoque</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b bg-slate-50">
                      <th className="p-4 text-sm font-semibold text-slate-600">Produto</th>
                      <th className="p-4 text-sm font-semibold text-slate-600">Custo</th>
                      <th className="p-4 text-sm font-semibold text-slate-600">Venda</th>
                      <th className="p-4 text-sm font-semibold text-slate-600">Lucro</th>
                    </tr>
                  </thead>
                  <tbody>
                    {produtos.map((p) => (
                      <tr key={p.id} className="border-b hover:bg-slate-50">
                        <td className="p-4 font-medium">{p.nome}</td>
                        <td className="p-4">{p.custo.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                        <td className="p-4">{p.venda.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                        <td className="p-4 text-green-600 font-medium">
                          {(p.venda - p.custo).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </td>
                      </tr>
                    ))}
                    {produtos.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-slate-500">
                          Nenhum produto cadastrado ainda.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

