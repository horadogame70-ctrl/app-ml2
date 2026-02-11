# MercadoLibre Brazil Dashboard - PRD

## Problema Original
Dashboard para análise de vendas, listagens e promoções do MercadoLibre Brazil.

## Arquitetura
- **Frontend:** React.js com Recharts, Framer Motion, Shadcn UI
- **Backend:** Python FastAPI
- **Cache:** Sistema de cache em memória com TTL
- **API:** Integração com Mercado Libre REST API

## Funcionalidades Implementadas

### Dashboard Principal
- [x] Apresentação de boas-vindas com nome do usuário
- [x] Insights e recomendações de negócio (traduzidos para PT-BR)
- [x] Acesso rápido às principais funcionalidades
- [x] Cards removidos conforme solicitado pelo usuário

### Daily Analytics (Atualizado 11/02/2026)
- [x] Métricas do dia: Pedidos, Vendas, Receita, Ticket Médio
- [x] **Visitas Totais** - Busca visitas de até 100 anúncios
- [x] **Taxa de Conversão** calculada automaticamente
- [x] Gráfico de **Visitas e Vendas por Hora** com duas linhas
- [x] Top Produtos do Dia
- [x] Dados de todas as 24 horas do dia

### Sales Analytics
- [x] Filtros de período: Hoje, 7 dias, 30 dias, 90 dias, Custom
- [x] Métricas: Total de Vendas, Receita Total, Total de Pedidos, Ticket Médio
- [x] Gráfico de vendas diárias
- [x] Top produtos vendidos

### Market Analysis / Análise de Anúncio
- [x] Análise de Performance do Anúncio individual
- [x] Métricas: Visitas, Vendidos, Disponíveis, Conversão, Receita Total
- [x] Recomendações automáticas (Poucas Visitas, Frete Grátis, Promoção, etc.)
- [x] Detalhes do anúncio: Tipo, Exposição, Frete, Fotos, Descrição
- [x] Categoria e Atributos principais
- [x] Galeria de fotos do anúncio

### Promotions / Promoções
- [x] Lista de todas as promoções ativas (40-60+ detectadas)
- [x] Cards com imagem, título, preço original/promocional
- [x] Porcentagem de desconto
- [x] Quantidade vendida e disponível
- [x] Link para MercadoLibre

### No Sales / Sem Vendas
- [x] Listagem de produtos sem vendas no período
- [x] Filtro de período (30 dias padrão)
- [x] Sugestões de otimização por produto

### All Listings / Todos os Anúncios
- [x] Lista de todos os anúncios
- [x] Filtros e busca
- [x] Paginação
- [x] Exportação CSV

### Regular Listings / Anúncios Sem Promoção
- [x] Lista de anúncios sem promoção ativa
- [x] Dicas de otimização

## Tradução para Português (PT-BR) ✅
- [x] Menu lateral (Sidebar)
- [x] Dashboard
- [x] Daily Analytics
- [x] Sales Analytics
- [x] Market Analysis
- [x] Promotions
- [x] No Sales
- [x] All Listings
- [x] Regular Listings
- [x] Insights e Recomendações

## Endpoints da API

### Principais
- `GET /api/dashboard/summary` - Resumo do dashboard
- `GET /api/daily-analytics` - Analytics diário com visitas por hora
- `GET /api/sales` - Métricas de vendas com filtros
- `GET /api/market-analysis/{item_id}` - Análise detalhada do anúncio
- `GET /api/promotions` - Lista de promoções ativas
- `GET /api/promotions/count` - Contagem de promoções
- `GET /api/listings/no-sales` - Listagens sem vendas
- `GET /api/listings` - Todas as listagens
- `GET /api/insights/dashboard` - Insights do dashboard
- `GET /api/user/profile` - Perfil do usuário

### Cache
- `GET /api/cache/stats` - Estatísticas do cache
- `POST /api/cache/clear` - Limpar todo o cache
- `POST /api/cache/clear/{prefix}` - Limpar cache por prefixo

## Stack Técnica
- React 18
- FastAPI
- Recharts (gráficos)
- Framer Motion (animações)
- Shadcn UI (componentes)
- Tailwind CSS
- httpx (requisições HTTP)

## Limitações Conhecidas
- API de visitas do MercadoLibre pode ter delay de alguns segundos
- Visitas são buscadas de até 100 anúncios por vez
- Cache de 3-10 minutos para evitar rate limiting da API
- Insights podem demorar alguns segundos para carregar na primeira vez

## Changelog

### 11/02/2026 - Sessão 2
- **Tradução completa para Português (PT-BR)**
- Daily Analytics: Corrigido busca de visitas com `time_window` endpoint
- Daily Analytics: Agora mostra 425+ visitas totais e taxa de conversão
- Insights: Cache aumentado para 10 minutos
- Sidebar: Traduzido todos os itens do menu
- Promoções: 47+ promoções detectadas
- RegularListings: Traduzido completamente

### 11/02/2026 - Sessão 1
- Dashboard: Removidos cards de estatísticas, mantido apenas insights e acesso rápido
- Daily Analytics: Adicionado gráfico de Visitas e Vendas por hora com duas linhas
- Daily Analytics: Melhorada coleta de visitas totais
- Market Analysis: Transformado em "Análise de Performance do Anúncio"
- Market Analysis: Adicionadas recomendações, atributos, fotos, categoria
- Promotions: Verificado funcionamento - 62 promoções detectadas corretamente

## Próximos Passos Sugeridos
- [ ] Melhorar cache de insights para carregamento mais rápido
- [ ] Implementar webhook para atualizações em tempo real
- [ ] Adicionar exportação de relatórios em PDF/Excel
- [ ] Dashboard comparativo (semana atual vs anterior)
- [ ] Alertas por email para métricas importantes
