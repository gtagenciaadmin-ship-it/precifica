/**
 * Cadastros feitos antes da mudança para o Supabase, que ficaram no navegador.
 * São apenas lidos: o conteúdo original continua lá como cópia de segurança.
 */
import { CHAVES, aguardarEnvio, gravarDado, type ChaveDados } from '@/lib/dados';

const CHAVES_NAVEGADOR: Record<ChaveDados, string> = {
  empresa: 'pricing_empresa',
  configuracoes: 'pricing_configuracoes',
  custosFixos: 'pricing_custos_fixos',
  funcionarios: 'pricing_funcionarios',
  custosVariaveis: 'pricing_custos_variaveis',
  insumos: 'pricing_insumos',
  produtosServicos: 'pricing_produtos_servicos',
};

/** Marca que estes dados já foram enviados, para não oferecê-los a outra empresa no mesmo computador. */
const MARCA_ENVIO = 'precifica_dados_enviados';

export type DadosNavegador = Partial<Record<ChaveDados, unknown>>;

export function lerDadosNavegador(): DadosNavegador | null {
  const dados: DadosNavegador = {};
  for (const chave of CHAVES) {
    try {
      const texto = localStorage.getItem(CHAVES_NAVEGADOR[chave]);
      const valor = texto ? JSON.parse(texto) : null;
      if (valor && (!Array.isArray(valor) || valor.length > 0)) dados[chave] = valor;
    } catch {
      // Conteúdo ilegível: ignora só esta parte.
    }
  }
  // Só configurações padrão não contam como cadastro.
  return Object.keys(dados).some(chave => chave !== 'configuracoes') ? dados : null;
}

export function dadosNavegadorJaEnviados(): boolean {
  return localStorage.getItem(MARCA_ENVIO) !== null;
}

export async function enviarDadosNavegador(dados: DadosNavegador, tenantId: string): Promise<boolean> {
  for (const chave of CHAVES) {
    if (dados[chave] !== undefined) gravarDado(chave, dados[chave]);
  }
  const ok = await aguardarEnvio();
  if (ok) localStorage.setItem(MARCA_ENVIO, JSON.stringify({ tenantId, em: new Date().toISOString() }));
  return ok;
}
