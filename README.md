# JULIO BARBEARIA PREMIUM — Site Institucional + Loja + Painel Administrativo

Site profissional, moderno, elegante e 100% responsivo para a **JULIO BARBEARIA PREMIUM**
(R. João Passos, 79 - Centro, Botucatu - SP, 18600-040).

Desenvolvido exclusivamente com **HTML5, CSS3 e JavaScript puros** — sem Python, sem PHP,
sem Supabase, sem Firebird e sem bancos de dados externos. Todos os dados ficam no próprio
navegador (**IndexedDB** + **localStorage**), o que torna o projeto leve, independente e
compatível com qualquer hospedagem estática.

---

## 1. Estrutura de arquivos

```
/
├── index.html                 → Site público
├── admin.html                 → Painel administrativo (/admin)
├── produto.html               → Página individual do produto (descrição completa)
├── loja.html                  → Catálogo completo com todos os produtos
├── README.md
└── assets/
    ├── css/
    │   ├── style.css          → Estilos do site público e da página do produto
    │   └── admin.css          → Estilos do painel
    ├── js/
    │   ├── database.js        → Estado padrão + Supabase + IndexedDB + localStorage
    │   ├── whatsapp.js        → Mensagens e links de WhatsApp
    │   ├── cart.js            → Carrinho e checkout
    │   ├── receipt.js         → Comprovante (visual, PNG, impressão, compartilhamento)
    │   ├── backup.js          → Exportar/importar backup .JSON
    │   ├── main.js            → Renderização e interações do site
    │   ├── product.js         → Página do produto (detalhes, compra, relacionados)
    │   ├── store.js           → Catálogo completo (busca, categorias, carrinho)
    │   └── admin.js           → Lógica do painel administrativo
    └── images/
        ├── logo/              → Logotipos oficiais
        ├── banners/           → Imagens de banner
        ├── services/          → Imagens de serviços
        ├── products/          → Imagens de produtos
        └── gallery/           → Fotos do estabelecimento
```

---

## 2. Instalação e publicação

### 2.1 Executar localmente

Basta abrir o `index.html` no navegador. Para que o IndexedDB funcione sem restrições,
recomenda-se servir por HTTP:

```bash
# Python (apenas para subir um servidor local — o projeto não usa Python)
python3 -m http.server 8080

# ou Node.js
npx serve .
```

Acesse `http://localhost:8080`.

### 2.2 Publicar

Envie **todos os arquivos e pastas** para qualquer hospedagem estática
(Vercel, Netlify, GitHub Pages, Hostinger, Cloudflare Pages, servidor FTP tradicional).

* O painel administrativo fica em **`admin.html`**. Se o servidor suportar URLs amigáveis,
  crie o redirecionamento `/admin` → `admin.html` (muitos hosts já mapeiam `/admin/` para
  `admin/index.html`; basta duplicar a página nessa pasta ou configurar a regra).
* Não é necessário banco de dados, backend nem variáveis de ambiente.

---

## 3. Configuração inicial

Tudo é editável no painel, mas os valores abaixo já vêm preenchidos corretamente:

| Item | Valor padrão |
|---|---|
| Nome | Julio Barbearia Premium |
| Endereço | R. João Passos, 79 - Centro, Botucatu - SP, 18600-040 |
| Telefone / WhatsApp | (14) 99824-2042 |
| Google Maps | https://maps.app.goo.gl/uqeH1EfjWpZbacx27 |
| Instagram | https://www.instagram.com/juliobarbeariapremium/ |
| Facebook | https://www.facebook.com/juliocabeleireirosbotucatu/?locale=pt_BR |

> **Antes de publicar:** confirme no perfil oficial e nas redes sociais o telefone, os
> horários de funcionamento, a nota do Google e demais informações comerciais. O site não
> exibe preços, avaliações ou produtos inventados — eles aparecem somente quando cadastrados.

### Conteúdo que depende do cadastro

* **Horários de funcionamento** → painel → *Configurações* (vazio por padrão: o site exibe “Consulte pelo WhatsApp.”).
* **Preços e durações dos serviços** → painel → *Serviços* (sem preço o site exibe “Consulte o valor”).
* **Produtos** → painel → *Produtos* (catálogo vazio por padrão, pronto para cadastro).
* **Fotos do estabelecimento** → painel → *Galeria* (seção “Nosso espaço” já existe e exibe o estado vazio).
* **Avaliações do Google** → painel → *Avaliações* (nenhuma avaliação fictícia é exibida).
* **Imagem do banner principal** → painel → *Banners* (o banner padrão usa o logotipo oficial; substitua por fotografia masculina de alta qualidade quando disponível).
* **Nota do Google** → painel → *Configurações* (só é exibida quando informada).

---

## 4. Painel administrativo

Acesse `admin.html` (ou `/admin`).

**Credenciais iniciais**

| | |
|---|---|
| Usuário | `admin` |
| Senha | `Julio@2026!` |

As credenciais podem ser alteradas em **Configurações → Credenciais do painel**.

> ⚠️ **Aviso de segurança:** em uma aplicação HTML/JavaScript sem servidor, as credenciais
> podem ser visualizadas por quem inspecionar os arquivos. Este acesso é uma proteção básica
> de conveniência para o conteúdo do site — **não é autenticação segura para dados
> confidenciais**. Não cadastre aqui informações sensíveis.

### Áreas do painel

| Área | O que permite fazer |
|---|---|
| **Dashboard** | Indicadores (produtos, serviços, imagens, avaliações, banners, fotos), atalhos e últimos pedidos. |
| **Pedidos** | Histórico dos pedidos gerados no navegador: reenviar resumo no WhatsApp ou excluir. |
| **Banners** | Criar, editar, excluir, reordenar e ativar/desativar banners (título, texto, botões, links, selo, imagem). |
| **Imagens** | Biblioteca: upload ou URL, legenda, substituição e exclusão. Imagens da biblioteca podem ser usadas em qualquer seção (aba *Biblioteca* nos seletores). |
| **Serviços** | Cadastro completo (nome, categoria, descrição, preço, preço promocional, duração, ícone, imagem, ordem, status) + profissionais para o agendamento. |
| **Produtos** | Nome, categoria, descrição (resumo), **descrição longa (página do produto)**, preço, promoção, estoque, disponibilidade, destaque, **“Mostrar na página principal”**, imagem, ordem e status. |
| **Galeria** | Fotos do estabelecimento por **upload ou URL**, com legenda, ordem, marcação de “demonstrativa”, edição e exclusão. |
| **Avaliações** | Cadastro manual de avaliações reais (nome, foto autorizada, nota, comentário, data, exibição). |
| **Configurações** | Dados da empresa, logo, telefone, WhatsApp, endereço, horários, redes sociais, mapa, nota do Google, PIX, textos do site, diferenciais e credenciais. |
| **Backup e Restauração** | Exportar/importar o site inteiro em `.JSON`. |

### Imagens: dois métodos obrigatórios

Em todas as áreas de imagem existem as três abas:

1. **Upload** — selecione um arquivo do computador (redimensionado automaticamente para
   no máximo 1600 px; PNG pequenos mantêm a transparência).
2. **URL da imagem** — informe o endereço de uma imagem hospedada na internet.
3. **Biblioteca** — escolha uma imagem já enviada.

---

## 5. Backup e restauração

Painel → **Backup e Restauração**.

* **EXPORTAR BACKUP COMPLETO (.JSON)** — gera um arquivo contendo dados institucionais,
  credenciais, banners, imagens (upload em Base64, URLs preservadas), serviços, produtos,
  categorias, avaliações, galeria, configurações, contato, pagamento e pedidos.
* **IMPORTAR BACKUP (.JSON)** — seleciona um arquivo, valida a estrutura, pede confirmação
  e restaura tudo. A opção **“Preservar o estado atual”** baixa automaticamente uma cópia
  do estado atual antes de substituir.
* **Validar conteúdo / Aplicar conteúdo** — cole o JSON na área de texto para validar ou
  aplicar manualmente (útil para migrar entre instalações).

> O armazenamento local pertence ao navegador e ao dispositivo. As alterações **não** são
> sincronizadas automaticamente entre o computador do administrador e o cliente — use o
> backup `.JSON` para transportar as alterações entre instalações.

---

## 6. Funcionalidades do site

* Cabeçalho fixo com menu, agendamento, carrinho e WhatsApp (menu hambúrguer no celular).
* Banner principal editável com slider automático.
* Seção institucional, serviços, produtos, galeria com Lightbox, avaliações e diferenciais.
* **Menu superior estático**: o item ativo não acompanha a rolagem — ele só muda quando o
  usuário clica em um item do menu.
* **Catálogo de produtos** com filtro por categoria e “Todos”, resumo de no máximo ~150
  caracteres com “...” na página principal e **página individual de cada produto**
  (`produto.html?id=...`) com a descrição completa, descrição longa, preço, estoque,
  compra pelo carrinho/WhatsApp e produtos relacionados. A seção Produtos da página
  inicial lista **apenas os produtos marcados como “Destaque na página inicial”** no
  painel (e que estejam com “Mostrar na página principal” marcado). Os demais produtos
  (e todos os ativos) ficam disponíveis na **loja completa** (`loja.html`), acessível
  pelo botão “VER TODOS OS PRODUTOS” da home e pelo rodapé, com filtro por categoria,
  busca por nome e compra direta.
* Chamada para agendamento e seção de contato com mapa apontando para o endereço oficial.
* **Agendamento pelo WhatsApp** (nome, telefone, serviço, profissional, data, horário,
  observações) — a confirmação ocorre após o retorno da barbearia.
* **Carrinho funcional**: adicionar, remover, alterar quantidade, subtotal e total.
* **Checkout**: identificação do cliente, retirada ou delivery, endereço completo,
  observações, pagamento por **PIX, Dinheiro, Débito ou Crédito**, campo **“TROCO PARA:
  R$ ______”** com troco estimado e **“TAXA DE ENTREGA: A COMBINAR COM A EMPRESA.”**
* **Comprovante profissional**: visualização no site, geração de **PNG**, **impressão/PDF**
  e **envio pelo WhatsApp** (Web Share API com anexo; quando o navegador não permite anexar,
  o PNG é baixado e a mensagem é aberta, com orientação para anexar a imagem).
* Botão flutuante de WhatsApp, animações discretas, validação de formulários e toasts.
* SEO local: title, description, palavras-chave, Open Graph, dados estruturados
  **Schema.org Barbershop**, HTML semântico, imagens com `alt` e carregamento preguiçoso.

---

## 7. Tecnologias e limitações

* HTML5, CSS3 e JavaScript puros (ES2019+), sem dependências nem CDNs de scripts.
* Fontes **Cinzel** e **Montserrat** via Google Fonts (com fontes de fallback).
* Persistência: **IndexedDB** (estado + pedidos) e **localStorage** (carrinho e sessão).
* Mapa via iframe do Google Maps (requer internet).
* Navegadores modernos: Chrome, Edge, Firefox e Safari (últimas duas versões).

---

## 8. Checklist de entrega

- [x] Site responsivo (desktop, tablet e celular)
- [x] Identidade visual preta e dourada (Cinzel + Montserrat)
- [x] Banner principal editável + menu de navegação fixo
- [x] Seção institucional editável
- [x] Serviços editáveis (preço opcional — nunca inventado)
- [x] Produtos editáveis (catálogo vazio por padrão)
- [x] Página individual de cada produto com descrição completa e descrição longa
- [x] Resumo de produtos (~150 caracteres + “...”) na página principal
- [x] Exibição na página principal opcional por produto (“Mostrar na página principal”)
- [x] Seção Produtos da home exibe apenas os produtos marcados como Destaque
- [x] Loja completa (`loja.html`) com todos os produtos, busca e categorias
- [x] Menu superior estático (destaque muda somente ao clicar)
- [x] Galeria de imagens com Lightbox
- [x] Upload de imagens e inserção por URL
- [x] Avaliações de clientes (sem conteúdo fictício)
- [x] Agendamento via WhatsApp
- [x] Carrinho funcional
- [x] Formas de pagamento (PIX, Dinheiro, Débito, Crédito)
- [x] Campo “TROCO PARA: R$ ______” com troco estimado
- [x] Delivery com taxa “A COMBINAR COM A EMPRESA”
- [x] Comprovante profissional + PNG + impressão/PDF + WhatsApp
- [x] Login administrativo
- [x] Gerenciamento de banners, imagens, produtos, serviços, galeria e avaliações
- [x] Exportação e importação de backup `.JSON`
- [x] Persistência dos dados (IndexedDB + localStorage)
- [x] SEO local + Schema.org Barbershop + Open Graph
- [x] Redes sociais (Instagram e Facebook)
- [x] Endereço atualizado em todas as seções
- [x] Mapa apontando para R. João Passos, 79 - Centro, Botucatu - SP, 18600-040

---

**Julio Barbearia Premium – Estilo e excelência em cada detalhe.**
