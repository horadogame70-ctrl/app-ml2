# MercadoLibre Brazil Dashboard

Dashboard completo para gerenciar seus anúncios no MercadoLibre Brasil.

## 📋 Funcionalidades

- **Dashboard**: Visão geral com métricas principais (anúncios, vendas, receita, promoções)
- **Todos os Anúncios**: Lista paginada com busca e filtros
- **Promoções**: Anúncios com desconto de preço (mostra preço original x atual)
- **Anúncios Regulares**: Anúncios sem promoções
- **Sem Vendas**: Anúncios sem vendas nos últimos 30 dias
- **Analytics de Vendas**: Gráficos e análise de performance
- **Análise de Mercado**: Comparação de preços com concorrentes

## 🚀 Instalação Rápida

### Pré-requisitos

- Python 3.8+
- Node.js 16+
- Token de acesso do MercadoLibre ([obter aqui](https://developers.mercadolibre.com.br/))

### Passo 1: Instalar dependências

```bash
python install.py
```

Ou manualmente:

```bash
# Backend
cd backend
pip install -r requirements.txt

# Frontend
cd frontend
yarn install  # ou npm install
```

### Passo 2: Configurar token

Edite o arquivo `backend/.env` e adicione seu token:

```env
MERCADOLIBRE_ACCESS_TOKEN="seu_token_aqui"
```

### Passo 3: Executar

```bash
python run_local.py
```

Ou separadamente:

```bash
# Terminal 1 - Backend
cd backend
python -m uvicorn server:app --reload --port 8001

# Terminal 2 - Frontend
cd frontend
yarn start
```

### Passo 4: Acessar

- **Frontend**: http://localhost:3000
- **API**: http://localhost:8001
- **Docs da API**: http://localhost:8001/docs

## 📁 Estrutura do Projeto

```
├── backend/
│   ├── server.py              # Servidor FastAPI
│   ├── mercadolibre_client.py # Cliente da API do MercadoLibre
│   ├── requirements.txt       # Dependências Python
│   └── .env                   # Configurações (token, etc.)
│
├── frontend/
│   ├── src/
│   │   ├── pages/            # Páginas do dashboard
│   │   │   ├── Dashboard.js
│   │   │   ├── Listings.js
│   │   │   ├── Promotions.js
│   │   │   ├── RegularListings.js
│   │   │   ├── NoSales.js
│   │   │   ├── SalesAnalytics.js
│   │   │   └── MarketAnalysis.js
│   │   └── components/       # Componentes React
│   ├── package.json
│   └── .env                  # URL do backend
│
├── run_local.py              # Script para rodar localmente
├── install.py                # Script de instalação
└── README.md
```

## 🔧 Configurações

### Backend (.env)

```env
# MongoDB (opcional)
MONGO_URL="mongodb://localhost:27017"
DB_NAME="mercadolibre_dashboard"

# MercadoLibre API
MERCADOLIBRE_ACCESS_TOKEN="seu_token"
MERCADOLIBRE_SITE_ID="MLB"
MERCADOLIBRE_BASE_URL="https://api.mercadolibre.com"

# CORS
CORS_ORIGINS="*"
```

### Frontend (.env)

```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

## 📊 Endpoints da API

| Endpoint | Descrição |
|----------|-----------|
| `GET /api/dashboard/summary` | Resumo do dashboard |
| `GET /api/listings` | Listar anúncios (paginado) |
| `GET /api/promotions` | Anúncios com promoções |
| `GET /api/promotions/count` | Contagem de promoções |
| `GET /api/listings/without-promotions` | Anúncios sem promoções |
| `GET /api/listings/no-sales` | Anúncios sem vendas |
| `GET /api/orders/revenue` | Receita de pedidos |
| `GET /api/sales-analytics` | Dados de vendas |
| `GET /api/market-analysis/{item_id}` | Análise de concorrentes |

## 🔑 Como obter o Token do MercadoLibre

1. Acesse [developers.mercadolibre.com.br](https://developers.mercadolibre.com.br/)
2. Faça login com sua conta do MercadoLibre
3. Crie uma aplicação
4. Obtenha o Access Token através do fluxo OAuth
5. Cole o token no arquivo `backend/.env`

## 💡 Dicas

- O token do MercadoLibre expira periodicamente. Se a API parar de funcionar, gere um novo token.
- A detecção de promoções usa o endpoint `/items/{id}/prices` que retorna descontos reais.
- Para melhor performance, as chamadas de API são feitas em paralelo.

## 🐛 Solução de Problemas

**API retornando erro 401:**
- Token expirado. Gere um novo token.

**Frontend não conecta ao backend:**
- Verifique se o backend está rodando na porta 8001
- Verifique o arquivo `frontend/.env`

**Promoções não aparecem:**
- Verifique se seus anúncios realmente têm promoções de preço ativas
- A detecção usa o endpoint `/items/{id}/prices`

## 📄 Licença

MIT License
