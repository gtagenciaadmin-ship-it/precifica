import {
  Box, Building2, Calculator, ClipboardCheck, FileText, HandCoins, LayoutDashboard, Package, Receipt, Scale, Settings, Store, Users, Wallet,
} from 'lucide-react';

/** Só páginas que existem. Precifica Intelligence entra aqui quando for criada. */
export const NAVEGACAO = [
  { nome: 'Dashboard', href: '/dashboard', icone: LayoutDashboard },
  { nome: 'Minha Empresa', href: '/empresa', icone: Building2 },
  { nome: 'Custos Fixos', href: '/custos-fixos', icone: Wallet },
  { nome: 'Folha de Pagamento', href: '/folha', icone: Users },
  { nome: 'Custos Variáveis', href: '/custos-variaveis', icone: HandCoins },
  { nome: 'Despesas e Notas', href: '/despesas', icone: Receipt },
  { nome: 'Insumos e Embalagens', href: '/insumos', icone: Package },
  { nome: 'Produtos e Serviços', href: '/produtos', icone: Box },
  { nome: 'Canais de Venda', href: '/canais', icone: Store },
  { nome: 'Simulador de Preços', href: '/simulador', icone: Calculator },
  { nome: 'Ponto de Equilíbrio', href: '/ponto-equilibrio', icone: Scale },
  { nome: 'Operação', href: '/operacao', icone: ClipboardCheck },
  { nome: 'Relatórios', href: '/relatorios', icone: FileText },
  { nome: 'Configurações', href: '/configuracoes', icone: Settings },
];
