'use client';

import { useState, useEffect } from 'react';
import { Button, Input } from '@/components/ui';
import { Calendar, CalendarDays, ChevronLeft, ChevronRight, ChartColumn, Settings2, TrendingUp, X } from 'lucide-react';
import { formatarData } from '@/lib/calculos';

type PresetValue = 'hoje' | 'semana' | 'mes' | 'trimestre' | 'ano' | 'personalizado';

interface FiltroPeriodoProps {
  filtro: {
    dataInicio: string;
    dataFim: string;
    preset?: PresetValue;
  };
  onChange: (filtro: Partial<{
    dataInicio: string;
    dataFim: string;
    preset?: PresetValue;
  }>) => void;
  onPreset: (preset: PresetValue) => void;
}

const PRESETS = [
  { value: 'hoje', label: 'Hoje', icon: Calendar },
  { value: 'semana', label: 'Últimos 7 dias', icon: CalendarDays },
  { value: 'mes', label: 'Este mês', icon: Calendar },
  { value: 'trimestre', label: 'Este trimestre', icon: ChartColumn },
  { value: 'ano', label: 'Este ano', icon: TrendingUp },
  { value: 'personalizado', label: 'Personalizado', icon: Settings2 },
] as const;

export function FiltroPeriodo({ filtro, onChange, onPreset }: FiltroPeriodoProps) {
  const [mostraCalendario, setMostraCalendario] = useState<'inicio' | 'fim' | null>(null);
  const [mesAtual, setMesAtual] = useState(() => new Date(filtro.dataInicio));

  const presetsAtivo = filtro.preset === PRESETS.find(p => p.value === filtro.preset)?.value;

  const handlePresetClick = (preset: PresetValue) => {
    onPreset(preset);
    setMostraCalendario(null);
  };

  const handleDateSelect = (data: Date, tipo: 'inicio' | 'fim') => {
    const iso = data.toISOString().split('T')[0];
    onChange({ [tipo === 'inicio' ? 'dataInicio' : 'dataFim']: iso, preset: 'personalizado' });
    setMostraCalendario(null);
  };

  const diasDoMes = (data: Date) => {
    const ano = data.getFullYear();
    const mes = data.getMonth();
    const primeiroDia = new Date(ano, mes, 1).getDay(); // 0 = domingo
    const diasNoMes = new Date(ano, mes + 1, 0).getDate();
    const dias = [];

    // Dias do mês anterior
    const diasMesAnterior = new Date(ano, mes, 0).getDate();
    for (let i = primeiroDia - 1; i >= 0; i--) {
      dias.push({ dia: diasMesAnterior - i, mesAtual: false, data: new Date(ano, mes - 1, diasMesAnterior - i) });
    }

    // Dias do mês atual
    for (let i = 1; i <= diasNoMes; i++) {
      dias.push({ dia: i, mesAtual: true, data: new Date(ano, mes, i) });
    }

    // Dias do próximo mês
    const totalCelulas = 42; // 6 semanas
    const restantes = totalCelulas - dias.length;
    for (let i = 1; i <= restantes; i++) {
      dias.push({ dia: i, mesAtual: false, data: new Date(ano, mes + 1, i) });
    }

    return dias;
  };

  const mesAnterior = () => setMesAtual(d => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const proximoMes = () => setMesAtual(d => new Date(d.getFullYear(), d.getMonth() + 1, 1));

  const abrirCalendario = (tipo: 'inicio' | 'fim') => {
    setMostraCalendario(tipo);
    setMesAtual(new Date(filtro[tipo === 'inicio' ? 'dataInicio' : 'dataFim']));
  };

  return (
    <div className="space-y-4">
      {/* Presets rápidos */}
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <Button
            key={preset.value}
            variant={filtro.preset === preset.value ? 'primary' : 'outline'}
            size="sm"
            onClick={() => handlePresetClick(preset.value)}
            className="flex items-center gap-1"
          >
            <preset.icon className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
            <span>{preset.label}</span>
          </Button>
        ))}
      </div>

      {/* Datas selecionadas */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="relative">
          <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
            Data Início
          </label>
          <button
            type="button"
            onClick={() => abrirCalendario('inicio')}
            className="w-full px-4 py-2.5 text-left bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg hover:border-teal-400 dark:hover:border-teal-600 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="font-medium text-stone-900 dark:text-stone-100">
                {formatarData(filtro.dataInicio)}
              </span>
              <Calendar className="w-5 h-5 text-stone-400" />
            </div>
          </button>
        </div>

        <div className="relative">
          <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
            Data Fim
          </label>
          <button
            type="button"
            onClick={() => abrirCalendario('fim')}
            className="w-full px-4 py-2.5 text-left bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg hover:border-teal-400 dark:hover:border-teal-600 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="font-medium text-stone-900 dark:text-stone-100">
                {formatarData(filtro.dataFim)}
              </span>
              <Calendar className="w-5 h-5 text-stone-400" />
            </div>
          </button>
        </div>
      </div>

      {filtro.preset === 'personalizado' && (
        <Button variant="outline" size="sm" onClick={() => onPreset('semana')}>
          <X className="w-4 h-4 mr-1" /> Limpar período personalizado
        </Button>
      )}

      {/* Calendário popup */}
      {mostraCalendario && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setMostraCalendario(null)}>
          <div className="bg-white dark:bg-stone-800 rounded-xl shadow-xl p-4 w-full max-w-sm" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <Button variant="ghost" size="sm" onClick={mesAnterior}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-center flex-1">
                {mesAtual.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
              </h3>
              <Button variant="ghost" size="sm" onClick={proximoMes}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs mb-2">
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (
                <span key={d} className="text-stone-500 dark:text-stone-400 font-medium">{d}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {diasDoMes(mesAtual).map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleDateSelect(item.data, mostraCalendario)}
                  className={`p-2 rounded-lg text-sm transition-colors ${
                    !item.mesAtual
                      ? 'text-stone-300 dark:text-stone-600'
                      : item.data.toISOString().split('T')[0] === filtro[mostraCalendario === 'inicio' ? 'dataInicio' : 'dataFim']
                        ? 'bg-teal-600 text-white'
                        : 'text-stone-900 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-700'
                  }`}
                >
                  {item.dia}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}