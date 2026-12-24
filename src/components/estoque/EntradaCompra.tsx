'use client';

import { useState } from 'react';
import { CampoNumero } from '@/components/canais/CampoNumero';
import { EstoqueInsumo } from '@/components/estoque/EstoqueInsumo';
import { Button, Input, Select } from '@/components/ui';
import type { useEstoque } from '@/hooks/useEstoque';
import { useInsumos } from '@/hooks/useInsumos';
import { embalagensDaCompra, insumoPeloNome, unidadeParaInsumo } from '@/lib/estoque';

interface Props {
  /** O que o funcionário informou no link da Operação. */
  item: { name: string; quantity: number; unit: string };
  estoque: ReturnType<typeof useEstoque>;
  aoRegistrar: () => void;
}

/** Liga uma compra informada na Operação a um insumo e registra a entrada no estoque dele. */
export function EntradaCompra({ item, estoque, aoRegistrar }: Props) {
  const { insumos, adicionar } = useInsumos();
  const [escolhido, setEscolhido] = useState('');
  const [criando, setCriando] = useState(false);
  const [nome, setNome] = useState(item.name);
  const [preco, setPreco] = useState(0);
  const [porEmbalagem, setPorEmbalagem] = useState(0);

  const ativos = insumos.filter(i => i.ativo);
  const insumo = ativos.find(i => i.id === escolhido) ?? (escolhido ? undefined : insumoPeloNome(insumos, nome));
  const { unidadeCompra, unidadeBase } = unidadeParaInsumo(item.unit);
  const temUnidades = unidadeCompra === 'cx' || unidadeCompra === 'pct';
  const repetido = !!insumoPeloNome(insumos, nome);

  const criar = () => {
    adicionar({
      nome: nome.trim(), categoria: 'outro', unidadeCompra, unidadeBase, precoCompra: preco, quantidadeEmbalagem: 1,
      unidadesPorEmbalagem: temUnidades ? porEmbalagem : undefined, ativo: true,
    });
    // O cadastro novo passa a ser encontrado pelo nome.
    setEscolhido('');
    setCriando(false);
  };

  return (
    <div className="space-y-5">
      <p className="text-sm text-stone-600 dark:text-stone-300">
        O funcionário informou: <strong className="text-stone-950 dark:text-white">{item.quantity.toLocaleString('pt-BR')} {item.unit} de {item.name}</strong>
      </p>

      {criando ? (
        <div className="space-y-4 rounded-xl border border-stone-300 p-4 dark:border-stone-700">
          <Input label="Nome do insumo" value={nome} onChange={e => setNome(e.target.value)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoNumero rotulo={`Preço por ${unidadeCompra} (R$)`} valor={0} vazio="0,00" onChange={setPreco} />
            {temUnidades && <CampoNumero rotulo={`Unidades em cada ${unidadeCompra}`} valor={0} inteiro onChange={setPorEmbalagem} />}
          </div>
          {repetido && <p role="alert" className="text-sm text-red-700 dark:text-red-400">Já existe um insumo com esse nome. Volte e escolha na lista.</p>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setCriando(false)}>Voltar</Button>
            <Button onClick={criar} disabled={!nome.trim() || preco <= 0 || repetido || (temUnidades && porEmbalagem <= 0)}>Cadastrar insumo</Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Select
            label="Entra no estoque de"
            value={insumo?.id ?? ''}
            onChange={e => setEscolhido(e.target.value)}
            options={[{ value: '', label: ativos.length ? 'Escolha o insumo' : 'Nenhum insumo cadastrado' }, ...ativos.map(i => ({ value: i.id, label: i.nome }))]}
          />
          <Button variant="secondary" onClick={() => setCriando(true)} className="whitespace-nowrap">Cadastrar novo</Button>
        </div>
      )}

      {insumo && !criando && (
        <EstoqueInsumo key={insumo.id} insumo={insumo} estoque={estoque}
          entrada={{ embalagens: embalagensDaCompra(insumo, item.quantity, item.unit), aoRegistrar }} />
      )}
    </div>
  );
}
