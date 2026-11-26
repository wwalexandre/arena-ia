---
name: "Arena IA"
description: "Design system para a plataforma escolar brasileira de desafios e hackathons de inteligência artificial Arena IA."
---

## Overview

A **Arena IA** é uma plataforma educacional brasileira de desafios e hackathons de inteligência artificial para escolas. O sistema visual combina energia acadêmica e clareza editorial: superfícies claras e respiráveis, cartões arredondados com hierarquia tátil suave, tipografia geométrica expressiva nos títulos e leitura confortável nos textos longos.

O público principal são estudantes do Ensino Médio e Fundamental II, além de professores organizadores e jurados. A interface transmite entusiasmo saudável por competição e aprendizado, sem parecer um painel corporativo frio nem um jogo infantilizado.

## Colors

A paleta preserva as cores da marca: **Azul Índigo Vibrante** (`#3B3FD8`) como ação primária, **Ouro Troféu** (`#FFB703`) para pódio e premiações, **Texto Profundo** (`#14142B`) para máxima legibilidade e **Fundo Claro Suave** (`#F7F7FB`) para descanso visual.

As fases dos desafios usam cores semânticas exclusivamente para os badges de status, sempre acompanhadas de rótulo textual:
- **Inscrições abertas:** verde acessível (`success-container` / `on-success-container`)
- **Em avaliação:** âmbar acessível (`warning-container` / `on-warning-container`)
- **Encerrado:** índigo suave (`closed-container` / `on-closed-container`)

```yaml
colors:
  primary: "#3B3FD8"
  on-primary: "#FFFFFF"
  primary-container: "#E1E0FF"
  on-primary-container: "#03006D"
  accent: "#FFB703"
  on-accent: "#14142B"
  accent-container: "#FFEED8"
  on-accent-container: "#422C00"
  surface: "#F7F7FB"
  on-surface: "#14142B"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F1EFFF"
  surface-container: "#E9E8F6"
  surface-container-high: "#E2E0F4"
  on-surface-variant: "#454555"
  outline: "#767587"
  outline-variant: "#C6C5D8"
  success: "#006E2D"
  on-success: "#FFFFFF"
  success-container: "#C5FFC8"
  on-success-container: "#003914"
  warning: "#B56100"
  on-warning: "#060606"
  warning-container: "#FFEDE3"
  on-warning-container: "#4D2600"
  closed: "#372ABF"
  on-closed: "#FFFFFF"
  closed-container: "#E3DFFF"
  on-closed-container: "#100069"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#410002"
```

## Typography

A hierarquia tipográfica combina **Sora** para títulos, números de destaque e chamadas, com **Inter** para corpo de texto, formulários, critérios de avaliação e badges. Todos os números de pontuação, prazos e rankings usam `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Sora"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Sora"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Sora"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Sora"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Sora"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Sora"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

O layout é **mobile-first** (390px) com adaptação responsiva fluida para tablet e desktop (até 1120px de largura máxima centralizada). Em telas pequenas, os cartões empilham em coluna única com margem lateral de 16px; em telas médias e grandes, os grids expandem para 2 ou 3 colunas com respiro amplo.

A escala de espaçamento segue múltiplos de 4px e 8px:

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 16px
```

## Elevation & Depth

A profundidade é construída por **camadas tonais** (`surface` `#F7F7FB` como base e `surface-container-lowest` `#FFFFFF` para cartões principais) combinadas com **bordas sutis de baixo contraste** (`outline-variant` `#C6C5D8` com opacidade reduzida ou 1px sólido) e sombras ambientes muito leves apenas em elementos elevados como modais e barra superior fixa. Evitamos sombras pesadas com bordas grossas e nunca usamos glassmorphism ou blur em excesso.

## Shapes

Os cantos arredondados reforçam o tom acolhedor e acessível da escola. Cartões principais usam `rounded-xl` (20px) ou `rounded-lg` (16px), botões e campos de formulário usam `rounded-md` (12px), e badges de fase usam `rounded-full` (pílula). Elementos internos aninhados reduzem um nível de raio para manter proporção visual.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

As transições são rápidas, responsivas e discretas. Interações de botões, abas e seletores de nota (1 a 5) acontecem em 120ms com desaceleração suave. Aberturas de painéis e trocas de aba usam 220ms. Respeitamos `prefers-reduced-motion` e animamos apenas `transform`, `opacity` e cores.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tom de voz:** Claro, encorajador e direto, adequado a estudantes e docentes brasileiros. Sem jargões técnicos desnecessários e sem promessas exageradas.
- **Capitalização:** Sentence case em títulos, botões e rótulos ("Criar novo desafio", "Enviar projeto", "Como vocês usaram a IA").
- **Terminologia fixa:** "Desafio" (não "Competição"), "Equipe" (não "Time"), "Projeto" (não "Submissão"), "Avaliação" (não "Julgamento"), "Pódio" (não "Leaderboard").
- **Ações com verbos claros:** "Entrar na Arena", "Criar desafio", "Entrar na equipe", "Registrar avaliação".
- **Acessibilidade:** Rótulos explícitos em todos os campos, foco visível em alto contraste e nunca depender apenas de cor para indicar fase ou pontuação.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
