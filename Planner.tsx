import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Calendar, Truck, Cloud, ChevronDown, ChevronUp } from 'lucide-react';
import { format, startOfWeek, endOfWeek, addWeeks, isWithinInterval, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Holiday {
  date: string;
  name: string;
}

import { Fornecedor } from '@/types';
import { addDays } from 'date-fns';

import { ref, set, push } from 'firebase/database';
import { db } from '@/firebase';

interface PlannerProps {
  fornecedores: Fornecedor[];
}

export default function Planner({ fornecedores }: PlannerProps) {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [weather, setWeather] = useState<any>(null);
  const [showFornecedorForm, setShowFornecedorForm] = useState(false);

  // Fetch Holidays
  useEffect(() => {
    const year = new Date().getFullYear();
    fetch(`https://brasilapi.com.br/api/feriados/v1/${year}`)
      .then(res => res.json())
      .then(data => setHolidays(data))
      .catch(console.error);
  }, []);

  // Get Location and Fetch Weather
  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setLocation({ lat: latitude, lon: longitude });
        // Usando a API wttr.in que é simples e não requer chave.
        fetch(`https://wttr.in/${latitude},${longitude}?format=j1`)
          .then(res => res.json())
          .then(data => setWeather(data.current_condition[0]))
          .catch(() => console.error('Erro ao buscar dados de clima.'));
      },
      () => {
        console.warn('Permissão de geolocalização negada.');
      }
    );
  }, []);

  const today = new Date();
  const startOfThisWeek = startOfWeek(today, { weekStartsOn: 1 });
  const endOfNextWeek = endOfWeek(addWeeks(today, 1), { weekStartsOn: 1 });

  const upcomingHolidays = holidays.filter(h => {
    const holidayDate = parseISO(h.date);
    return isWithinInterval(holidayDate, { start: today, end: endOfNextWeek });
  });

  const fornecedoresComProximaVisita = fornecedores.map(f => {
    const proximaVisita = addDays(parseISO(f.ultimaVisita), f.frequenciaDias);
    return { ...f, proximaVisita };
  }).sort((a, b) => a.proximaVisita.getTime() - b.proximaVisita.getTime());

  const nextFornecedor = fornecedoresComProximaVisita[0];

  const handleAddFornecedor = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const nomeInput = form.elements[0] as HTMLInputElement;
    const ultimaVisitaInput = form.elements[1] as HTMLInputElement;
    const frequenciaInput = form.elements[2] as HTMLInputElement;

    const newFornecedorRef = push(ref(db, 'fornecedores'));
    const novoFornecedor: Fornecedor = {
      id: newFornecedorRef.key!,
      nome: nomeInput.value,
      ultimaVisita: ultimaVisitaInput.value,
      frequenciaDias: parseInt(frequenciaInput.value),
    };
    set(newFornecedorRef, novoFornecedor);
    form.reset();
  };

  return (
    <div className="p-8 space-y-8">
      <h1 className="text-3xl font-bold text-slate-800">Planner Semanal</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="flex items-center"><Calendar className="mr-2"/> Próximos Feriados</CardTitle></CardHeader>
          <CardContent>
            {upcomingHolidays.length > 0 ? upcomingHolidays.map(h => (
              <div key={h.date} className="flex justify-between p-2 border-b">
                <span>{h.name}</span>
                <span className="font-semibold">{format(parseISO(h.date), "dd/MM, EEEE", { locale: ptBR })}</span>
              </div>
            )) : <p className="text-slate-500">Nenhum feriado nas próximas duas semanas.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center"><Cloud className="mr-2"/> Previsão do Tempo</CardTitle></CardHeader>
          <CardContent>
            {weather ? (
              <div>
                <p className="text-lg font-semibold">{weather.lang_pt[0].value}</p>
                <div className="flex items-center">
                   <p className="text-5xl font-bold">{weather.temp_C}°C</p>
                   <div className="ml-4">
                     <p>Sensação: {weather.FeelsLikeC}°C</p>
                     <p>Vento: {weather.windspeedKmph} km/h</p>
                   </div>
                </div>
              </div>
            ) : <p className="text-slate-500">Obtendo localização para mostrar o clima...</p>}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader className="flex justify-between items-center cursor-pointer" onClick={() => setShowFornecedorForm(!showFornecedorForm)}>
            <CardTitle className="flex items-center"><Truck className="mr-2"/> Fornecedores</CardTitle>
            {showFornecedorForm ? <ChevronUp/> : <ChevronDown/>}
          </CardHeader>
          <CardContent>
            {nextFornecedor ? (
              <p>Próxima visita: <strong>{nextFornecedor.nome}</strong> em <strong>{format(nextFornecedor.proximaVisita, 'dd/MM/yyyy')}</strong>.</p>
            ) : <p>Nenhum fornecedor cadastrado.</p>}
            
            {showFornecedorForm && (
              <form onSubmit={handleAddFornecedor} className="mt-6 pt-6 border-t grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                <Input id="fornecedor-nome" label="Nome do Fornecedor" required />
                <Input id="fornecedor-ultima-visita" label="Última Visita" type="date" required />
                <Input id="fornecedor-frequencia" label="Frequência (dias)" type="number" required />
                <Button type="submit" className="md:col-span-1">Adicionar</Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

