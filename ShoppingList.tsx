import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { ShoppingBasket, Trash2 } from 'lucide-react';
import { ref, onValue, push, set, remove } from 'firebase/database';
import { rtdb } from '@/firebase';
import { Produto } from '@/types'; 

interface ShoppingListProps {
  produtos?: Produto[]; // Isso aqui resolve o erro do App.tsx
}

interface ListItem {
  id: string;
  text: string;
  done: boolean;
}

export default function ShoppingList({ produtos }: ShoppingListProps) {
  const [items, setItems] = useState<ListItem[]>([]);
  const [newItem, setNewItem] = useState('');

  useEffect(() => {
    const itemsRef = ref(rtdb, 'shoppingList');
    onValue(itemsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const mappedData = Object.entries(data).map(([key, value]: [string, any]) => ({
          ...value,
          id: key
        }));
        setItems(mappedData);
      } else {
        setItems([]);
      }
    });
  }, []);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    const itemsRef = ref(rtdb, 'shoppingList');
    const newItemRef = push(itemsRef);
    set(newItemRef, { id: newItemRef.key!, text: newItem.trim(), done: false });
    setNewItem('');
  };

  const toggleItem = (id: string, currentDone: boolean) => {
    set(ref(rtdb, `shoppingList/${id}/done`), !currentDone);
  };

  const removeItem = (id: string) => {
    if(confirm("Remover item?")) remove(ref(rtdb, `shoppingList/${id}`));
  };

  return (
    <div className="p-8 space-y-8">
      <h1 className="text-3xl font-bold text-slate-800">Lista de Compras</h1>
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleAddItem} className="flex gap-4">
            <div className="flex-1">
              <Input id="new-item" label="Novo Item" value={newItem} onChange={e => setNewItem(e.target.value)} />
            </div>
            <div className="flex items-end pb-1">
              <Button type="submit">Adicionar</Button>
            </div>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-3 pt-6">
          {items.map(item => (
            <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-4">
                <input type="checkbox" checked={item.done} onChange={() => toggleItem(item.id, item.done)} />
                <span className={item.done ? 'line-through text-slate-400' : ''}>{item.text}</span>
              </div>
              <button onClick={() => removeItem(item.id)} className="text-slate-300 hover:text-red-500"><Trash2 size={20}/></button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}