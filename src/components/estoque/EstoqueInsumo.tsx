'use client';

import { useCallback, useEffect, useState } from 'react';
import { Undo2 } from 'lucide-react';
import { CampoNumero } from '@/components/canais/CampoNumero';
import { Button, Input } from '@/components/ui';
import type { useEstoque } from '@/hooks/useEstoque';
import { useColecao } from '@/hooks/useDados';
import { quantidadeBase, useInsumos } from '@/hooks/useInsumos';
import { formatarMoeda, formatarPercentual } from '@/lib/calculos';
import {
  UNIDADE_ESTOQUE, calcularCompra, formatarQuantidade, produtosComNovoCusto, saldoDoInsumo, variacao,
  type MovimentoEstoque, type TipoMovimento,
} from '@/lib/estoque';
import type { Insumo, ProdutoServico } from '@/types';

interface Props {
  insumo: Insumo;
  estoque: ReturnType<typeof useEstoque>;
  /** Só a compra, já preenchida com o que veio da Operação. */
  entrada?: { embalagens: number; aoRegistrar: () => void };
}

const TIPOS: { id: TipoMovimento; nome: string }[] = [
  { id: 'compra', nome: 'Compra' }, { id: 'uso', nome: 'Uso' }, { id: 'perda', nome: 'Perda' }, { id: 'contagem', nome: 'Contagem' },
];
const NOMES = Object.fromEntries(TIPOS.map(t => [t.id, t.nome])) as Record<TipoMovimento, string>;
const FRACO = 'text-stone-600 dark:text-stone-400';
const hojeLocal = () => new Date().toLocaleDateString('en-CA'); // AAAA-MM-DD no fuso da pessoa
const dataBr = (data: string) => data.split('-').reverse().join('/');
const comSinal = (valor: number) => `${valor > 0 ? '+' : ''}${formatarPercentual(valor)}`;

export function EstoqueInsumo({ insumo, estoque, entrada }: Props) {
  const { editar: editarInsumo } = useInsumos();
  const { itens: produtos, editar: editarProduto } = useColecao<ProdutoServico>('produtosServicos');
  const { listar, registrar, desfazer, gestor } = estoque;
  const [tipo, setTipo] = useState<TipoMovimento>('compra');
  const [quantidade, setQuantidade] = useState(entrada?.embalagens ?? 0);
  const [valor, setValor] = useState(0);
  const [fornecedor, setFornecedor] = useState('');
  const [data, setData] = useState(hojeLocal);
  const [atualizarCusto, setAtualizarCusto] = useState(true);
  const [rodada, setRodada] = useState(0); // remonta os campos depois de salvar
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState<{ erro: boolean; texto: string } | null>(null);
  const [movimentos, setMovimentos] = useState<MovimentoEstoque[] | null | undefined>(undefined);

  const recarregar = useCallback(async () => setMovimentos(await listar(insumo.id)), [listar, insumo.id]);
  useEffect(() => {
    let ativo = true;
    void listar(insumo.id).then(lista => { if (ativo) setMovimentos(lista); });
    return () => { ativo = false; };
  }, [listar, insumo.id]);

  const linha = saldoDoInsumo(insumo, estoque.saldos);
  const saldo = linha?.saldo ?? 0;
  const { nome: unidade, fator } = UNIDADE_ESTOQUE[insumo.unidadeBase];
  const compra = calcularCompra(insumo, quantidade, valor);
  const digitado = quantidade * fator;
  const diferenca = tipo === 'compra' ? compra.quantidade : tipo === 'contagem' ? digitado - saldo : -digitado;
  const depois = saldo + diferenca;
  const faltaEstoque = (tipo === 'uso' || tipo === 'perda') && digitado > saldo;
  const valido = data !== '' && data <= hojeLocal() && !faltaEstoque && (tipo === 'contagem' || quantidade > 0) && (tipo !== 'compra' || valor > 0);

  // Compra antiga não muda o custo de hoje.
  const recente = !linha?.ultima_compra || data >= linha.ultima_compra;
  const custoMudou = tipo === 'compra' && valido && recente && compra.precoCompra.toFixed(2) !== insumo.precoCompra.toFixed(2);
  const afetados = custoMudou ? produtosComNovoCusto(produtos, { ...insumo, precoCompra: compra.precoCompra }) : [];
  const vaiAtualizar = custoMudou && atualizarCusto;

  const trocarTipo = (novo: TipoMovimento) => {
    setTipo(novo); setQuantidade(0); setValor(0); setRodada(r => r + 1); setAviso(null);
  };

  const salvar = async () => {
    setSalvando(true);
    setAviso(null);
    const ok = await registrar(insumo.id, {
      tipo, quantidade: diferenca, unidade: insumo.unidadeBase, data,
      valor_total: tipo === 'compra' ? valor : null,
      fornecedor: tipo === 'compra' ? fornecedor.trim() || null : null,
    });
    if (ok) {
      if (vaiAtualizar) {
        editarInsumo(insumo.id, { precoCompra: compra.precoCompra });
        afetados.forEach(({ id, ingredientes, custoDireto }) => editarProduto(id, { ingredientes, custoDireto }));
      }
      if (entrada) { entrada.aoRegistrar(); return; }
      setQuantidade(0); setValor(0); setRodada(r => r + 1);
      await recarregar();
    }
    setAviso(ok
      ? { erro: false, texto: `${NOMES[tipo]} registrada. Estoque: ${formatarQuantidade(depois, insumo.unidadeBase)}.`.replace('Uso registrada', 'Uso registrado') }
      : { erro: true, texto: 'Não foi possível registrar. Nada foi alterado. Verifique a conexão e tente de novo.' });
    setSalvando(false);
  };

  const desfazerUltimo = async (movimento: MovimentoEstoque) => {
    if (!confirm(`Desfazer ${NOMES[movimento.tipo].toLowerCase()} de ${dataBr(movimento.data)}? O estoque volta ao que era antes. O custo do insumo não muda.`)) return;
    const ok = await desfazer(movimento.id);
    if (ok) await recarregar();
    setAviso(ok ? { erro: false, texto: 'Registro desfeito.' } : { erro: true, texto: 'Não foi possível desfazer. Tente de novo.' });
  };

  // Compara cada compra com a compra anterior na mesma unidade.
  const compras = (movimentos ?? []).filter(m => m.tipo === 'compra' && m.valor_total).sort((a, b) => b.data.localeCompare(a.data));
  const custoDe = (m: MovimentoEstoque) => (m.valor_total! / m.quantidade) * UNIDADE_ESTOQUE[m.unidade].fator;
  const variacaoDe = (m: MovimentoEstoque) => {
    const anterior = compras.slice(compras.indexOf(m) + 1).find(c => c.unidade === m.unidade);
    return compras.includes(m) && anterior ? variacao(custoDe(m), custoDe(anterior)) : null;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl bg-stone-50 p-4 dark:bg-stone-900">
        <div>
          <p className={`text-sm ${FRACO}`}>Estoque atual</p>
          <p className="text-2xl font-bold text-stone-950 dark:text-white">{linha ? formatarQuantidade(saldo, insumo.unidadeBase) : 'Sem contagem'}</p>
        </div>
        <p className={`text-sm ${FRACO}`}>
          {insumo.estoqueMinimo ? `Mínimo: ${formatarQuantidade(insumo.estoqueMinimo, insumo.unidadeBase)}` : 'Sem mínimo definido. Edite o insumo para receber o alerta.'}
        </p>
      </div>

      {!entrada && <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Tipo de registro">
        {TIPOS.map(opcao => (
          <button key={opcao.id} type="button" aria-pressed={tipo === opcao.id} onClick={() => trocarTipo(opcao.id)}
            className={`min-h-[44px] rounded-xl border px-3 text-sm font-semibold ${tipo === opcao.id
              ? 'border-teal-600 bg-teal-600 text-white'
              : 'border-stone-300 text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800'}`}>
            {opcao.nome}
          </button>
        ))}
      </div>}

      <div className="space-y-4" key={rodada}>
        <div className="grid gap-4 sm:grid-cols-2">
          {tipo === 'compra' ? (
            <>
              <CampoNumero rotulo={`Embalagens compradas (1 = ${formatarQuantidade(quantidadeBase(insumo), insumo.unidadeBase)})`} valor={entrada?.embalagens ?? 0} onChange={setQuantidade} />
              <CampoNumero rotulo="Valor total pago (R$)" valor={0} vazio="0,00" onChange={setValor} />
              <Input label="Fornecedor (opcional)" value={fornecedor} maxLength={120} onChange={e => setFornecedor(e.target.value)} />
            </>
          ) : (
            <CampoNumero rotulo={tipo === 'contagem' ? `Quanto há agora (${unidade})` : `Quantidade (${unidade})`} valor={0} onChange={setQuantidade} />
          )}
          <Input label="Data" type="date" value={data} max={hojeLocal()} onChange={e => setData(e.target.value)} />
        </div>

        {faltaEstoque ? (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">Só há {formatarQuantidade(saldo, insumo.unidadeBase)} registrados. Se a quantidade real for outra, use Contagem.</p>
        ) : (quantidade > 0 || tipo === 'contagem') && (
          <p className={`text-sm ${FRACO}`}>
            Estoque depois: <strong className="text-stone-950 dark:text-white">{formatarQuantidade(depois, insumo.unidadeBase)}</strong>
          </p>
        )}

        {custoMudou && (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-stone-300 p-3 text-sm text-stone-700 dark:border-stone-700 dark:text-stone-200">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-teal-600" checked={atualizarCusto} onChange={e => setAtualizarCusto(e.target.checked)} />
            <span>
              Atualizar o custo do insumo de {formatarMoeda(insumo.precoCompra)} para {formatarMoeda(compra.precoCompra)} por embalagem
              {compra.variacao !== null && ` (${comSinal(compra.variacao)})`}
              {afetados.length > 0 && <> e a ficha técnica de {afetados.length === 1 ? '1 produto' : `${afetados.length} produtos`}: {afetados.map(p => p.nome).join(', ')}</>}.
              {' '}O preço de venda não muda.
            </span>
          </label>
        )}

        {aviso && <p role={aviso.erro ? 'alert' : 'status'} className={`text-sm ${aviso.erro ? 'text-red-700 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}>{aviso.texto}</p>}
        <div className="flex justify-end">
          <Button onClick={() => void salvar()} disabled={!valido || salvando} className="w-full sm:w-auto">
            {salvando ? 'Registrando…' : vaiAtualizar ? 'Registrar compra e atualizar custo' : `Registrar ${NOMES[tipo].toLowerCase()}`}
          </Button>
        </div>
      </div>

      {!entrada && <section aria-label="Histórico do insumo">
        <h3 className="mb-2 font-semibold text-stone-950 dark:text-white">Histórico</h3>
        {movimentos === undefined ? <p className={`text-sm ${FRACO}`}>Carregando…</p>
          : movimentos === null ? <p role="alert" className="text-sm text-red-700 dark:text-red-400">Não foi possível carregar o histórico.</p>
          : movimentos.length === 0 ? <p className={`text-sm ${FRACO}`}>Nada registrado ainda. Comece pela contagem do que você tem hoje.</p>
          : (
            <ul className="divide-y divide-stone-200 dark:divide-stone-700/70">
              {movimentos.map((m, indice) => {
                const mudanca = variacaoDe(m);
                return (
                  <li key={m.id} className="flex items-center gap-3 py-2 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-stone-950 dark:text-stone-50">{NOMES[m.tipo]} · {dataBr(m.data)}</p>
                      {m.tipo === 'compra' && (
                        <p className={`text-xs ${FRACO}`}>
                          {formatarMoeda(m.valor_total ?? 0)} · {formatarMoeda(custoDe(m))}/{UNIDADE_ESTOQUE[m.unidade].nome}
                          {mudanca !== null && Math.abs(mudanca) >= 0.05 && (
                            <span className={mudanca > 0 ? 'text-red-700 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}> ({comSinal(mudanca)})</span>
                          )}
                          {m.fornecedor && ` · ${m.fornecedor}`}
                        </p>
                      )}
                    </div>
                    <span className="whitespace-nowrap font-semibold tabular-nums text-stone-950 dark:text-stone-50">{m.quantidade > 0 ? '+' : ''}{formatarQuantidade(m.quantidade, m.unidade)}</span>
                    {/* Só o último: desfazer um registro anterior a uma contagem deixaria o estoque errado. */}
                    {gestor && indice === 0 && (
                      <button type="button" onClick={() => void desfazerUltimo(m)} aria-label="Desfazer o último registro" title="Desfazer" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-red-600 dark:text-stone-400 dark:hover:bg-stone-800">
                        <Undo2 className="h-4 w-4" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
      </section>}
    </div>
  );
}
