'use client';

import { useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Layout } from '@/components/layout';
import { Card, CardContent, Button, Badge, Modal, Input, Select } from '@/components/ui';
import { EstoqueInsumo } from '@/components/estoque/EstoqueInsumo';
import { CampoNumero } from '@/components/canais/CampoNumero';
import { useEstoque } from '@/hooks/useEstoque';
import { useColecao } from '@/hooks/useDados';
import { UNIDADE_ESTOQUE, formatarQuantidade, insumosEmFalta, saldoDoInsumo, situacaoEstoque } from '@/lib/estoque';
import { useInsumos, custoPorUnidadeBase, quantidadeBase } from '@/hooks/useInsumos';
import type { Insumo, ProdutoServico, UnidadeCompra, UnidadeBase } from '@/types';
import { formatarMoeda } from '@/lib/calculos';
import { Box, Download, Edit, FileSpreadsheet, Info, Package, Plus, Search, Trash2, Warehouse } from 'lucide-react';
import { lerNumero, lerPlanilha } from '@/lib/planilha';

const UNIDADE_COMPRA: { value: UnidadeCompra; label: string }[] = [
  { value: 'kg', label: 'Quilograma (kg)' }, { value: 'g', label: 'Grama (g)' },
  { value: 'l', label: 'Litro (l)' }, { value: 'ml', label: 'Mililitro (ml)' },
  { value: 'cx', label: 'Caixa (cx)' }, { value: 'pct', label: 'Pacote (pct)' }, { value: 'un', label: 'Unidade (un)' },
];
const UNIDADE_BASE: { value: UnidadeBase; label: string }[] = [
  { value: 'g', label: 'Grama (g)' }, { value: 'ml', label: 'Mililitro (ml)' }, { value: 'un', label: 'Unidade (un)' },
];
const CATEGORIAS = [
  { value: 'proteina', label: 'Proteína / carne' }, { value: 'laticinio', label: 'Queijo / laticínio' },
  { value: 'pao', label: 'Pão' }, { value: 'molho', label: 'Molho / tempero' },
  { value: 'hortifruti', label: 'Hortifruti' }, { value: 'bebida', label: 'Bebida' },
  { value: 'embalagem', label: 'Embalagem' }, { value: 'outro', label: 'Outro' },
];
const CATEGORIA_LABELS = Object.fromEntries(CATEGORIAS.map(item => [item.value, item.label]));
const SUGESTOES = [
  { nome: 'Carne de hambúrguer 120 g', categoria: 'proteina', unidadeCompra: 'cx' as UnidadeCompra, unidadeBase: 'un' as UnidadeBase },
  { nome: 'Pão de hambúrguer', categoria: 'pao', unidadeCompra: 'pct' as UnidadeCompra, unidadeBase: 'un' as UnidadeBase },
  { nome: 'Queijo muçarela fatiado', categoria: 'laticinio', unidadeCompra: 'kg' as UnidadeCompra, unidadeBase: 'g' as UnidadeBase },
  { nome: 'Molho especial', categoria: 'molho', unidadeCompra: 'l' as UnidadeCompra, unidadeBase: 'ml' as UnidadeBase },
  { nome: 'Embalagem para hambúrguer', categoria: 'embalagem', unidadeCompra: 'cx' as UnidadeCompra, unidadeBase: 'un' as UnidadeBase },
];

const SITUACAO = {
  acabou: { nome: 'Acabou', cor: 'danger' }, baixo: { nome: 'Baixo', cor: 'warning' },
} as const;

const vazio: Omit<Insumo, 'id' | 'createdAt' | 'updatedAt'> = {
  nome: '', categoria: 'proteina', unidadeCompra: 'cx', precoCompra: 0,
  quantidadeEmbalagem: 1, unidadesPorEmbalagem: 1, pesoPorUnidade: 0,
  unidadeBase: 'un', ativo: true,
};

export default function InsumosPage() {
  const { insumos, loading, adicionar, editar, remover, importar } = useInsumos();
  const { itens: produtos, editar: editarProduto } = useColecao<ProdutoServico>('produtosServicos');
  const estoque = useEstoque();
  const [estoqueDe, setEstoqueDe] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState<Insumo | null>(null);
  const [form, setForm] = useState(vazio);
  const [excluir, setExcluir] = useState<string | null>(null);
  // A busca do topo abre esta página com ?busca=nome
  const parametros = useSearchParams();
  const buscaDaUrl = parametros.get('busca') ?? '';
  // O alerta do Dashboard abre com ?estoque=baixo
  const faltaDaUrl = parametros.get('estoque') === 'baixo';
  const [soFalta, setSoFalta] = useState(faltaDaUrl);
  const [ultimaFaltaDaUrl, setUltimaFaltaDaUrl] = useState(faltaDaUrl);
  if (faltaDaUrl !== ultimaFaltaDaUrl) {
    setUltimaFaltaDaUrl(faltaDaUrl);
    setSoFalta(faltaDaUrl);
  }
  const [busca, setBusca] = useState(buscaDaUrl);
  const [ultimaBuscaDaUrl, setUltimaBuscaDaUrl] = useState(buscaDaUrl);
  if (buscaDaUrl !== ultimaBuscaDaUrl) {
    setUltimaBuscaDaUrl(buscaDaUrl);
    setBusca(buscaDaUrl);
  }
  const [importando, setImportando] = useState(false);
  const [importMessage, setImportMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const totalAtivos = insumos.filter(i => i.ativo).length;
  const emFalta = useMemo(() => insumosEmFalta(insumos, estoque.saldos), [insumos, estoque.saldos]);
  const insumoEstoque = insumos.find(i => i.id === estoqueDe);
  const insumosFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR');
    const lista = soFalta ? emFalta : insumos;
    if (!termo) return lista;
    return lista.filter(item => `${item.nome} ${item.categoria}`.toLocaleLowerCase('pt-BR').includes(termo));
  }, [busca, insumos, soFalta, emFalta]);
  const abrir = (item?: Insumo) => { setEditando(item || null); setForm(item ? { ...vazio, ...item } : vazio); setModal(true); };
  const abrirSugestao = (sugestao: typeof SUGESTOES[number]) => { setEditando(null); setForm({ ...vazio, ...sugestao }); setModal(true); };
  const fechar = () => { setModal(false); setEditando(null); setForm(vazio); };
  const atualizar = (campo: keyof typeof form, valor: string | number | boolean) => setForm(prev => ({ ...prev, [campo]: valor }));
  const salvar = () => {
    if (!form.nome.trim() || form.precoCompra < 0 || form.quantidadeEmbalagem <= 0) return;
    const dados = { ...form, nome: form.nome.trim(), unidadesPorEmbalagem: form.unidadesPorEmbalagem || undefined, pesoPorUnidade: form.pesoPorUnidade || undefined, estoqueMinimo: form.estoqueMinimo || undefined };
    if (editando) editar(editando.id, dados); else adicionar(dados);
    fechar();
  };
  const importarPlanilha = async (arquivo?: File) => {
    if (!arquivo) return;
    setImportando(true);
    setImportMessage('');
    try {
      const linhas = lerPlanilha(arquivo.name, await arquivo.arrayBuffer());
      const normalizar = (valor: unknown) => String(valor ?? '').trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
      const valor = (linha: Record<string, unknown>, ...nomes: string[]) => {
        const chave = Object.keys(linha).find(item => nomes.includes(normalizar(item)));
        return chave ? linha[chave] : '';
      };
      const unidades = new Set(['kg', 'g', 'l', 'ml', 'cx', 'pct', 'un']);
      const bases = new Set(['g', 'ml', 'un']);
      const dados = linhas.map(linha => {
        const nome = String(valor(linha, 'nome', 'insumo', 'produto', 'descricao')).trim();
        const unidadeCompraRaw = String(valor(linha, 'unidadecompra', 'unidade', 'uncompra')).trim().toLowerCase();
        const unidadeBaseRaw = String(valor(linha, 'unidadebase', 'base', 'unbase')).trim().toLowerCase();
        return {
          nome,
          categoria: String(valor(linha, 'categoria', 'grupo') || 'outro').trim().toLowerCase(),
          unidadeCompra: (unidades.has(unidadeCompraRaw) ? unidadeCompraRaw : 'un') as UnidadeCompra,
          precoCompra: lerNumero(valor(linha, 'precocompra', 'preco', 'valor', 'custocompra')),
          quantidadeEmbalagem: lerNumero(valor(linha, 'quantidadeembalagem', 'quantidade', 'qtdembalagem'), 1),
          unidadesPorEmbalagem: lerNumero(valor(linha, 'unidadesporembalagem', 'unidades', 'qtdunidades')) || undefined,
          pesoPorUnidade: lerNumero(valor(linha, 'pesoporunidade', 'gramasporunidade', 'gramatura')) || undefined,
          unidadeBase: (bases.has(unidadeBaseRaw) ? unidadeBaseRaw : 'un') as UnidadeBase,
          ativo: normalizar(valor(linha, 'ativo', 'status') || 'sim') !== 'nao',
        };
      }).filter(item => item.nome && item.precoCompra >= 0 && item.quantidadeEmbalagem > 0);
      if (!dados.length) throw new Error('Nenhuma linha válida foi encontrada. Use o modelo de importação.');
      const quantidade = importar(dados);
      setImportMessage(`${quantidade} insumo(s) importado(s). Linhas vazias ou incompletas foram ignoradas.`);
    } catch (error) {
      setImportMessage(error instanceof Error ? error.message : 'Não foi possível ler a planilha.');
    } finally {
      setImportando(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const celulaEstoque = (item: Insumo) => {
    const saldo = saldoDoInsumo(item, estoque.saldos);
    if (!saldo) return <span className="text-stone-500 dark:text-stone-400">{estoque.status === 'pronto' ? 'Sem contagem' : '—'}</span>;
    const situacao = situacaoEstoque(item, saldo);
    return (
      <span className="flex items-center gap-2 whitespace-nowrap">
        {formatarQuantidade(saldo.saldo, item.unidadeBase)}
        {(situacao === 'acabou' || situacao === 'baixo') && <Badge variant={SITUACAO[situacao].cor} size="sm">{SITUACAO[situacao].nome}</Badge>}
      </span>
    );
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2"><Package className="w-6 h-6 text-teal-600" /><h1 className="text-2xl font-bold text-stone-900 dark:text-white">Insumos e Embalagens</h1></div>
            <p className="text-stone-600 dark:text-stone-400 mt-1">Cadastre suas compras uma vez e reutilize o custo calculado em qualquer ficha técnica.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={importando} className="w-full sm:w-auto"><FileSpreadsheet className="w-4 h-4" />{importando ? 'Importando...' : 'Importar planilha'}</Button>
            <a href="/modelos/modelo-importacao-insumos.csv" download className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-stone-200 px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"><Download className="w-4 h-4" />Baixar modelo</a>
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={event => importarPlanilha(event.target.files?.[0])} />
            <Button onClick={() => abrir()} className="w-full sm:w-auto"><Plus className="w-4 h-4" />Novo insumo</Button>
          </div>
        </div>

        {importMessage && <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-200">{importMessage}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card><CardContent><p className="text-sm text-stone-500">Insumos ativos</p><p className="text-2xl font-bold text-stone-900 dark:text-white">{totalAtivos}</p></CardContent></Card>
          <Card><CardContent className="flex items-center justify-between gap-3"><div><p className="text-sm text-stone-500 dark:text-stone-400">Estoque baixo</p><p className="text-2xl font-bold text-stone-900 dark:text-white">{estoque.status === 'pronto' ? emFalta.length : '—'}</p></div>{(emFalta.length > 0 || soFalta) && <Button variant="secondary" size="sm" aria-pressed={soFalta} onClick={() => setSoFalta(!soFalta)}>{soFalta ? 'Ver todos' : 'Ver quais'}</Button>}</CardContent></Card>
          <Card className="bg-teal-50 dark:bg-teal-900/20 border-teal-200"><CardContent className="flex gap-3"><Info className="w-5 h-5 text-teal-600 shrink-0" /><p className="text-sm text-teal-900 dark:text-teal-100">Exemplo: caixa de 20 carnes por R$ 80 = R$ 4,00 por unidade. Se cada uma tem 120 g, a ficha técnica pode usar 1 unidade ou 120 g.</p></CardContent></Card>
        </div>

        {estoque.status === 'erro' && <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">Não foi possível carregar o estoque. O cadastro de insumos continua funcionando. Atualize a página para tentar de novo.</p>}

        <Card><CardContent className="relative p-0 overflow-x-auto">
          <div className="p-4 border-b border-stone-100 dark:border-stone-800 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
            <Input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Digite para buscar carne, pão, queijo..." iconLeft={<Search className="w-4 h-4" />} className="max-w-xl" aria-label="Buscar insumo" />
            <p className="text-sm text-stone-500">{insumosFiltrados.length} de {insumos.length} insumos</p>
          </div>
          {loading ? <div className="p-8 text-center text-stone-500">Carregando catálogo...</div> : insumos.length === 0 ? <div className="p-12 text-center"><Box className="w-12 h-12 mx-auto text-stone-300 mb-4" /><h2 className="font-semibold text-lg">Nenhum insumo cadastrado</h2><p className="text-stone-500 mt-1 mb-4">Comece pela carne, queijo, pão e embalagens que sua operação mais usa.</p><Button onClick={() => abrir()}><Plus className="w-4 h-4" />Adicionar primeiro insumo</Button></div> : insumosFiltrados.length === 0 ? <div className="p-10 text-center text-stone-500">{soFalta && !busca ? 'Nenhum insumo com estoque baixo.' : 'Nenhum insumo encontrado. Tente outro termo ou cadastre um novo.'}</div> : <table className="w-full min-w-[980px] text-sm"><thead className="bg-stone-50 dark:bg-stone-900/50"><tr className="text-left text-stone-500"><th className="p-4">Insumo</th><th className="p-4">Compra</th><th className="p-4 text-right">Preço</th><th className="p-4 text-right">Custo calculado</th><th className="p-4">Base</th><th className="p-4">Estoque</th><th className="p-4">Status</th><th className="p-4"></th></tr></thead><tbody className="divide-y divide-stone-100 dark:divide-stone-800">{insumosFiltrados.map(item => <tr key={item.id} className="hover:bg-stone-50/70 dark:hover:bg-stone-900/40"><td className="p-4"><p className="font-semibold text-stone-900 dark:text-white">{item.nome}</p><p className="text-xs text-stone-500">{CATEGORIA_LABELS[item.categoria] || item.categoria}</p></td><td className="p-4">{item.quantidadeEmbalagem} {item.unidadeCompra}{item.unidadesPorEmbalagem ? ` · ${item.unidadesPorEmbalagem} un` : ''}{item.pesoPorUnidade ? ` · ${item.pesoPorUnidade} g/un` : ''}</td><td className="p-4 text-right">{formatarMoeda(item.precoCompra)}</td><td className="p-4 text-right font-semibold text-teal-700 dark:text-teal-300">{formatarMoeda(custoPorUnidadeBase(item))} / {item.unidadeBase}</td><td className="p-4">{quantidadeBase(item).toLocaleString('pt-BR')} {item.unidadeBase}</td><td className="p-4">{celulaEstoque(item)}</td><td className="p-4"><Badge variant={item.ativo ? 'success' : 'default'} size="sm">{item.ativo ? 'Ativo' : 'Inativo'}</Badge></td><td className="p-4"><div className="flex justify-end gap-1"><button onClick={() => setEstoqueDe(item.id)} disabled={estoque.status !== 'pronto'} className="min-h-[44px] flex items-center gap-2 rounded-lg px-3 font-semibold text-teal-700 hover:bg-teal-50 disabled:opacity-50 dark:text-teal-300 dark:hover:bg-teal-900/20" aria-label={`Estoque de ${item.nome}`}><Warehouse className="w-4 h-4" />Estoque</button><button onClick={() => abrir(item)} className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-teal-50 text-stone-500 hover:text-teal-600" aria-label={`Editar ${item.nome}`}><Edit className="w-4 h-4" /></button><button onClick={() => setExcluir(item.id)} className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-red-50 text-stone-500 hover:text-red-600" aria-label={`Excluir ${item.nome}`}><Trash2 className="w-4 h-4" /></button></div></td></tr>)}</tbody></table>}
        </CardContent></Card>

        <Card className="border-teal-100 dark:border-teal-900/50"><CardContent><div className="flex items-center gap-2 mb-3"><Search className="w-4 h-4 text-teal-600" /><h2 className="font-semibold text-stone-900 dark:text-white">Sugestões rápidas</h2></div><p className="text-sm text-stone-500 mb-3">Clique para começar o cadastro. Depois ajuste preço, embalagem e gramatura da sua operação.</p><div className="flex flex-wrap gap-2">{SUGESTOES.map(sugestao => <button key={sugestao.nome} onClick={() => abrirSugestao(sugestao)} className="rounded-full border border-stone-200 dark:border-stone-700 px-3 py-2 text-sm text-stone-700 dark:text-stone-200 hover:border-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/20 transition-colors">+ {sugestao.nome}</button>)}</div></CardContent></Card>

        <Modal isOpen={modal} onClose={fechar} title={editando ? 'Editar insumo' : 'Novo insumo'} size="lg">
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4"><Input label="Nome do insumo" placeholder="Ex.: Carne 120 g" value={form.nome} onChange={e => atualizar('nome', e.target.value)} /><Select label="Categoria" options={CATEGORIAS} value={form.categoria} onChange={e => atualizar('categoria', e.target.value)} /></div>
            <div className="grid sm:grid-cols-2 gap-4"><Select label="Unidade de compra" options={UNIDADE_COMPRA} value={form.unidadeCompra} onChange={e => atualizar('unidadeCompra', e.target.value as UnidadeCompra)} /><Input label="Preço da embalagem (R$)" type="number" min="0" step="0.01" value={form.precoCompra} onChange={e => atualizar('precoCompra', Number(e.target.value))} /></div>
            <div className="grid sm:grid-cols-2 gap-4"><Input label="Quantidade da embalagem" type="number" min="0.001" step="0.001" value={form.quantidadeEmbalagem} onChange={e => atualizar('quantidadeEmbalagem', Number(e.target.value))} helperText="Ex.: 10 kg, 500 g, 1 caixa" /><Select label="Unidade usada na ficha" options={UNIDADE_BASE} value={form.unidadeBase} onChange={e => atualizar('unidadeBase', e.target.value as UnidadeBase)} helperText="A base usada para calcular o custo" /></div>
            {(form.unidadeCompra === 'cx' || form.unidadeCompra === 'pct') && <div className="grid sm:grid-cols-2 gap-4"><Input label="Unidades dentro da embalagem" type="number" min="1" step="1" value={form.unidadesPorEmbalagem || ''} onChange={e => atualizar('unidadesPorEmbalagem', Number(e.target.value))} placeholder="Ex.: 20" /><Input label="Peso por unidade (g), opcional" type="number" min="0" step="0.01" value={form.pesoPorUnidade || ''} onChange={e => atualizar('pesoPorUnidade', Number(e.target.value))} placeholder="Ex.: 120" /></div>}
            <CampoNumero key={`${editando?.id}-${form.unidadeBase}`} rotulo={`Estoque mínimo (${UNIDADE_ESTOQUE[form.unidadeBase].nome}), opcional`} valor={(form.estoqueMinimo ?? 0) / UNIDADE_ESTOQUE[form.unidadeBase].fator} vazio="Avisa quando chegar nesta quantidade" onChange={valor => atualizar('estoqueMinimo', valor * UNIDADE_ESTOQUE[form.unidadeBase].fator)} />
            {editando && editando.unidadeBase !== form.unidadeBase && saldoDoInsumo(editando, estoque.saldos) && <p role="alert" className="text-sm text-amber-800 dark:text-amber-300">Ao trocar a unidade, o estoque atual deixa de valer. Faça uma nova contagem depois de salvar.</p>}
            <div className="rounded-xl bg-stone-50 dark:bg-stone-900 p-4 text-sm"><p className="text-stone-500">Custo calculado automaticamente</p><p className="text-xl font-bold text-teal-700 dark:text-teal-300">{formatarMoeda(custoPorUnidadeBase(form))} / {form.unidadeBase}</p><p className="text-xs text-stone-500 mt-1">Esse valor será usado ao selecionar o insumo na ficha técnica.</p></div>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2"><Button variant="ghost" onClick={fechar}>Cancelar</Button><Button onClick={salvar} disabled={!form.nome.trim() || form.quantidadeEmbalagem <= 0}>Salvar insumo</Button></div>
          </div>
        </Modal>
        <Modal isOpen={!!insumoEstoque} onClose={() => setEstoqueDe(null)} title={`Estoque: ${insumoEstoque?.nome ?? ''}`} size="lg">
          {insumoEstoque && (
            <EstoqueInsumo key={insumoEstoque.id} insumo={insumoEstoque} produtos={produtos} estoque={estoque}
              aplicarCusto={(precoCompra, atualizados) => {
                editar(insumoEstoque.id, { precoCompra });
                atualizados.forEach(({ id, ingredientes, custoDireto }) => editarProduto(id, { ingredientes, custoDireto }));
              }} />
          )}
        </Modal>
        <Modal isOpen={!!excluir} onClose={() => setExcluir(null)} title="Excluir insumo" size="sm"><p className="text-stone-600 dark:text-stone-300 mb-6">Esse insumo deixará de aparecer para novas fichas. Produtos antigos continuam preservados.{excluir && estoque.saldos.some(s => s.insumo_id === excluir) && <strong className="mt-2 block text-red-700 dark:text-red-400">O estoque e o histórico de compras dele também serão apagados. Para guardar, edite e marque como inativo.</strong>}</p><div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setExcluir(null)}>Cancelar</Button><Button variant="danger" onClick={() => { if (excluir) remover(excluir); setExcluir(null); }}>Excluir</Button></div></Modal>
      </div>
    </Layout>
  );
}
