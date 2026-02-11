# MercadoLibre Brazil Dashboard - PRD

## Problema Original
Dashboard para análise de vendas, listagens e promoções do MercadoLibre Brazil.

## Arquitetura
- **Frontend:** React.js com Recharts, Framer Motion, Shadcn UI
- **Backend:** Python FastAPI
- **Cache:** Sistema de cache em memória com TTL
- **API:** Integração com Mercado Libre REST API

## Funcionalidades Implementadas

### Dashboard Principal (Atualizado 11/02/2026)
- [x] Apresentação de boas-vindas com nome do usuário
- [x] Insights e recomendações de negócio (Low Stock, Products Need Attention, etc.)
- [x] Acesso rápido às principais funcionalidades
- [x] **Removido:** Cards de estatísticas (Active Listings, Total Sales, etc.)

### Daily Analytics (Atualizado 11/02/2026)
- [x] Métricas do dia: Pedidos, Vendas, Receita, Ticket Médio
- [x] **Novo:** Visitas Totais e Taxa de Conversão
- [x] **Novo:** Gráfico de Visitas e Vendas por Hora (duas linhas)
- [x] Top Produtos do Dia
- [x] Dados de todas as 24 horas do dia

### Sales Analytics
- [x] Filtros de período: Hoje, 7 dias, 30 dias, 90 dias, Custom
- [x] Métricas: Total Sales, Revenue, Orders, Average Order
- [x] Gráfico de vendas diárias
- [x] Top produtos vendidos

### Market Analysis (Atualizado 11/02/2026 - Nova Funcionalidade)
- [x] **Novo:** Análise de Performance do Anúncio (substituiu comparação de concorrentes)
- [x] Métricas: Visitas, Vendidos, Disponíveis, Conversão, Receita Total
- [x] Recomendações para melhorar (Poucas Visitas, Frete Grátis, Promoção, etc.)
- [x] Detalhes do anúncio: Tipo, Exposição, Frete, Fotos, Descrição
- [x] Categoria e Atributos principais
- [x] Galeria de fotos do anúncio

### Promotions (Verificado 11/02/2026)
- [x] Lista de todas as promoções ativas (62 promoções detectadas)
- [x] Cards com imagem, título, preço original/promocional
- [x] Porcentagem de desconto
- [x] Quantidade vendida e disponível
- [x] Link para MercadoLibre

### No Sales
- [x] Listagem de produtos sem vendas no período
- [x] Filtro de período (30 dias padrão)
- [x] Sugestões de otimização por produto

### All Listings
- [x] Lista de todos os anúncios
- [x] Filtros e busca
- [x] Paginação

### Regular Listings (Sem Promoção)
- [x] Lista de anúncios sem promoção ativa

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
- API de visitas do MercadoLibre pode não retornar dados em tempo real
- Visitas são estimadas proporcionalmente por hora
- Cache de 3-5 minutos para evitar rate limiting da API

## Próximos Passos Sugeridos
- [ ] Implementar webhook para atualizações em tempo real
- [ ] Adicionar exportação de relatórios em PDF/Excel
- [ ] Dashboard comparativo (semana atual vs anterior)
- [ ] Alertas por email para métricas importantes

## Changelog

### 11/02/2026
- Dashboard: Removidos cards de estatísticas, mantido apenas insights e acesso rápido
- Daily Analytics: Adicionado gráfico de Visitas e Vendas por hora com duas linhas
- Daily Analytics: Melhorada coleta de visitas totais
- Market Analysis: Transformado em "Análise de Performance do Anúncio"
- Market Analysis: Adicionadas recomendações, atributos, fotos, categoria
- Promotions: Verificado funcionamento - 62 promoções detectadas corretamente
