import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { DollarSign, FileText, UserX, Bot, Send } from 'lucide-react';
import { Lancamento, FiadoAtivo, Comanda, Produto } from '@/types';
import OpenAI from 'openai';

interface DashboardProps {
  lancamentos: Lancamento[];
  fiadosAtivos: FiadoAtivo[];
  comandas: Comanda[];
  addLancamento: (lancamento: Omit<Lancamento, 'id' | 'data'>) => void;
  addFiado: (nome: string, valor: number) => void;
  addProduto: (novoProduto: Omit<Produto, 'id'>) => Produto;
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'criarLancamentoFinanceiro',
      description: 'Cria um novo lançamento financeiro de entrada (lucro) ou saída (despesa).',
      parameters: {
        type: 'object',
        properties: {
          tipo: { type: 'string', enum: ['entrada', 'saida'], description: 'O tipo de lançamento.' },
          descricao: { type: 'string', description: 'Uma breve descrição do lançamento.' },
          valor: { type: 'number', description: 'O valor monetário do lançamento.' },
        },
        required: ['tipo', 'descricao', 'valor'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'adicionarFiado',
      description: 'Adiciona uma nova conta de fiado para um cliente ou atualiza uma existente.',
      parameters: {
        type: 'object',
        properties: {
          nome: { type: 'string', description: 'O nome do cliente.' },
          valor: { type: 'number', description: 'O valor a ser adicionado à conta do cliente.' },
        },
        required: ['nome', 'valor'],
      },
    },
  },
    {
    type: 'function',
    function: {
      name: 'adicionarProdutoAoEstoque',
      description: 'Adiciona um novo produto ao estoque. Requer o nome, o custo unitário e o preço de venda.',
      parameters: {
        type: 'object',
        properties: {
          nome: { type: 'string', description: 'O nome do produto.' },
          custo: { type: 'number', description: 'O valor de custo por unidade do produto.' },
          venda: { type: 'number', description: 'O valor de venda por unidade do produto.' },
        },
        required: ['nome', 'custo', 'venda'],
      },
    },
  },
];

export default function Dashboard({ lancamentos, fiadosAtivos, comandas, addLancamento, addFiado, addProduto }: DashboardProps) {
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const saldo = lancamentos.reduce((acc, l) => acc + (l.tipo === 'entrada' ? l.valor : -l.valor), 0);
  const totalFiado = fiadosAtivos.reduce((acc, f) => acc + f.valorTotal, 0);
  const comandasAbertas = comandas.filter(c => c.items.length > 0).length;

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput || isLoading) return;

    const userMessage: ChatMessage = { role: 'user', text: chatInput };
    setChatHistory(prev => [...prev, userMessage]);
    setIsLoading(true);
    setChatInput('');

    try {
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, dangerouslyAllowBrowser: true });
      const systemMessage = `Você é um assistente de gestão empresarial para um pequeno comércio. 
      Seja conciso, amigável e profissional. 
      Use as ferramentas disponíveis para executar ações. 
      REGRAS CRÍTICAS PARA CHAMADA DE FUNÇÕES:
      1. Forneça APENAS o JSON puro nos argumentos.
      2. NUNCA use comentários dentro do JSON.
      3. NUNCA adicione vírgulas extras ao final de listas ou objetos.
      4. Certifique-se de que strings com aspas estejam devidamente escapadas.
      Hoje é ${new Date().toLocaleDateString('pt-BR')}. Não use markdown como ** ou #.`;
      
      const context = { saldoAtual: saldo, totalEmFiado: totalFiado, clientesDevendo: fiadosAtivos.length, comandasAbertas };

      const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
        { role: 'system', content: systemMessage },
        ...chatHistory.map(msg => ({ 
          role: (msg.role === 'model' ? 'assistant' : msg.role) as 'user' | 'assistant', 
          content: msg.text 
        })),
        { role: 'user', content: `Contexto do Sistema: ${JSON.stringify(context)}\n\nPergunta do Usuário: ${chatInput}` }
      ];

      const response = await openai.chat.completions.create({
        model: 'gpt-4', // Você pode considerar gpt-4o se disponível para melhor performance
        messages: messages,
        tools: tools,
        tool_choice: 'auto',
      });

      const responseMessage = response.choices[0].message;
      const toolCalls = responseMessage.tool_calls;

      if (toolCalls) {
        messages.push(responseMessage);
        for (const toolCall of toolCalls) {
          const functionName = (toolCall as any).function.name;
          let functionArgs;
          
          try {
            const rawArgs = (toolCall as any).function.arguments;
            // Limpeza robusta: remove markdown e espaços extras
            let cleanedArgs = rawArgs.replace(/```json\n?|```/g, '').trim();
            // Remove vírgulas de fechamento (trailing commas) que quebram o JSON.parse padrão
            cleanedArgs = cleanedArgs.replace(/,\s*([\]}])/g, '$1');
            
            functionArgs = JSON.parse(cleanedArgs);
          } catch (parseError) {
            console.error("Erro ao processar JSON da ferramenta:", parseError);
            functionArgs = null;
          }

          let functionResult;

          try {
            if (!functionArgs) {
              functionResult = { success: false, message: `Erro: A IA gerou um comando inválido (JSON malformado).` };
            } else if (functionName === 'criarLancamentoFinanceiro') {
              addLancamento(functionArgs);
              functionResult = { success: true, message: `Lançamento criado.` };
            } else if (functionName === 'adicionarFiado') {
              addFiado(functionArgs.nome, functionArgs.valor);
              functionResult = { success: true, message: `Fiado adicionado.` };
            } else if (functionName === 'adicionarProdutoAoEstoque') {
              addProduto(functionArgs);
              functionResult = { success: true, message: `Produto adicionado.` };
            } else {
              functionResult = { success: false, message: `Função desconhecida.` };
            }
          } catch (e) {
            functionResult = { success: false, message: `Erro: ${(e as Error).message}` };
          }
          messages.push({
            tool_call_id: toolCall.id,
            role: 'tool',
            content: JSON.stringify(functionResult),
          });
        }

        const finalResponse = await openai.chat.completions.create({
          model: 'gpt-4',
          messages: messages,
        });
        const modelMessage: ChatMessage = { role: 'model', text: finalResponse.choices[0].message.content || "" };
        setChatHistory(prev => [...prev, modelMessage]);

      } else {
        const modelMessage: ChatMessage = { role: 'model', text: responseMessage.content || "" };
        setChatHistory(prev => [...prev, modelMessage]);
      }

    } catch (error) {
      console.error("Erro na API OpenAI:", error);
      const errorMessage: ChatMessage = { role: 'model', text: 'Desculpe, não consegui processar sua solicitação. Verifique sua chave de API da OpenAI.' };
      setChatHistory(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-8 space-y-8">
      <h1 className="text-3xl font-bold text-slate-800">Dashboard Principal</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <Card>
          <CardHeader><CardTitle className="flex items-center"><DollarSign className="mr-2"/> Saldo Atual</CardTitle></CardHeader>
          <CardContent className={`text-3xl font-bold ${saldo >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {saldo.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center"><FileText className="mr-2"/> Comandas Abertas</CardTitle></CardHeader>
          <CardContent className="text-3xl font-bold text-blue-600">{comandasAbertas}</CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center"><UserX className="mr-2"/> Total em Fiado</CardTitle></CardHeader>
          <CardContent className="text-3xl font-bold text-orange-600">
            {totalFiado.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center"><Bot className="mr-2"/> Assistente IA</CardTitle></CardHeader>
        <CardContent>
          <div className="h-72 overflow-y-auto p-4 bg-slate-50 rounded-lg border flex flex-col gap-4">
            {chatHistory.map((msg, index) => (
              <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-lg p-3 rounded-xl ${msg.role === 'user' ? 'bg-emerald-500 text-white' : 'bg-white shadow-sm'}`}>
                  {msg.text}
                </div>
              </div>
            ))}
             {chatHistory.length === 0 && <p className='text-center text-slate-500 m-auto'>Faça uma pergunta sobre seu negócio...</p>}
          </div>
          <form onSubmit={handleChatSubmit} className="mt-4 flex gap-4">
            <Input 
              id="chat-input"
              label="Mensagem"
              placeholder="Pergunte algo... Ex: Qual meu saldo?"
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              disabled={isLoading}
              className="flex-1"
            />
            <Button type="submit" disabled={isLoading} className="w-auto px-6">
              {isLoading ? 'Pensando...' : <Send/>}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

