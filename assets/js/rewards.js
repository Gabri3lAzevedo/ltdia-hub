// assets/js/rewards.js — LTDIA Hub v5.4.2 · 13 Temas Criativos, 8 Efeitos de Nome, Sticky Preview, Índice Externo, Milestones Dopamina & Pódio Exato
(function () {
  'use strict';

  const STANDING_CACHE_KEY = 'ltdia_rewards_standing_v2';
  const SECRETS_KEY = 'ltdia_rewards_secrets_v1';
  const CELEBRATED_KEY = 'ltdia_rewards_celebrated_v1';
  const STATS_KEY = 'ltdia_rewards_secret_stats_v1';

  /* ==================== 1. CATÁLOGO OFICIAL v5.4.2 ==================== */

  const MILESTONES = [
    {
      pts: 10, label: 'Caloiro em Sintra', icon: '🌱',
      loot: [
        'Moldura Anel Esmeralda (animada)',
        'Sino Tibetano FM',
        'Chuva em Sintra',
        'Títulos "Carbonara com Cebola" e "Já Consegui Ver..."',
      ],
      lootItems: [
        { lt: 'frame', ic: '🖼️', label: 'Anel Esmeralda', tab: 'profile', sec: 'rw-sec-frames' },
        { lt: 'audio', ic: '🔔', label: 'Sino Tibetano FM', tab: 'audio', sec: 'rw-sec-bells' },
        { lt: 'audio', ic: '🌧️', label: 'Chuva em Sintra', tab: 'audio', sec: 'rw-sec-amb' },
        { lt: 'title', ic: '🏷️', label: 'Carbonara com Cebola', tab: 'profile', sec: 'rw-sec-titles-ms' },
        { lt: 'title', ic: '🏷️', label: 'Já Consegui Ver...', tab: 'profile', sec: 'rw-sec-titles-ms' },
      ],
      howto: 'Abre ★ Recompensas → "Perfil & Estilo" para equipar a moldura/título ou "Sons" para testar os novos sons.',
      defaultTab: 'profile',
      quickEquip: { avatarFrame: 'emerald', userTitle: 'carbonara' },
    },
    {
      pts: 20, label: 'Pioneiro LTDIA', icon: '🚆',
      loot: [
        'Tema Catppuccin Mocha',
        'Efeito de Nome "Código Matrix"',
        'Som "Comboio da CP (Lo-Fi)" + Sino Acorde Piano',
        'Título "Baziado · Quadro de Ninais"',
      ],
      lootItems: [
        { lt: 'theme', ic: '🎨', label: 'Catppuccin Mocha', tab: 'themes', sec: 'rw-sec-themes-classic' },
        { lt: 'effect', ic: '✨', label: 'Nome: Código Matrix', tab: 'profile', sec: 'rw-sec-effects' },
        { lt: 'audio', ic: '🚆', label: 'Comboio da CP', tab: 'audio', sec: 'rw-sec-amb' },
        { lt: 'audio', ic: '🎹', label: 'Acorde Piano', tab: 'audio', sec: 'rw-sec-bells' },
        { lt: 'title', ic: '🏷️', label: 'Baziado · Quadro de Ninais', tab: 'profile', sec: 'rw-sec-titles-ms' },
      ],
      howto: 'Abre ★ Recompensas → "Temas" para Mocha, "Perfil & Estilo" para o efeito Código Matrix e título, ou "Sons" para o Comboio da CP.',
      defaultTab: 'profile',
      quickEquip: { nameEffect: 'matrix', userTitle: 'baziado' },
    },
    {
      pts: 35, label: 'Veterano do Hub', icon: '⚡',
      loot: [
        'Tema Exclusivo "Synthwave 84" + Tokyo Night',
        'Moldura Circuito PCB',
        'Efeito de Nome "Brilho Neon"',
        'Café Ambiente + Binaural 14 Hz',
        'Título "A Certa é a Mais Comprida"',
      ],
      lootItems: [
        { lt: 'theme', ic: '🌆', label: 'Synthwave 84 ★', tab: 'themes', sec: 'rw-sec-themes-sig' },
        { lt: 'theme', ic: '🎨', label: 'Tokyo Night', tab: 'themes', sec: 'rw-sec-themes-classic' },
        { lt: 'frame', ic: '🖼️', label: 'Circuito PCB', tab: 'profile', sec: 'rw-sec-frames' },
        { lt: 'effect', ic: '✨', label: 'Nome: Brilho Neon', tab: 'profile', sec: 'rw-sec-effects' },
        { lt: 'audio', ic: '☕', label: 'Café + Binaural 14 Hz', tab: 'audio', sec: 'rw-sec-amb' },
        { lt: 'title', ic: '🏷️', label: 'A Certa é a Mais Comprida', tab: 'profile', sec: 'rw-sec-titles-ms' },
      ],
      howto: 'Vai a ★ Recompensas → "Temas" para o tema criativo Synthwave 84 ou "Perfil & Estilo" para o Brilho Neon e PCB.',
      defaultTab: 'themes',
      quickEquip: { avatarFrame: 'pcb', nameEffect: 'neon', userTitle: 'comprida' },
    },
    {
      pts: 50, label: 'Especialista', icon: '🔥',
      loot: [
        'Temas Exclusivos "Sakura Midnight" & "Constelação Cósmica" + Rosé Pine & Sebenta',
        'Moldura Aura Cósmica (animada)',
        'Efeito de Nome "Glitch Cyber"',
        'Som Lareira + Sino Acorde Zen',
        'Títulos "Acordei Cedo p/ Atrasar c/ Calma - Stefano" e "No Terminal Dá Erro"',
      ],
      lootItems: [
        { lt: 'theme', ic: '🌌', label: 'Constelação Cósmica ★', tab: 'themes', sec: 'rw-sec-themes-sig' },
        { lt: 'theme', ic: '🌸', label: 'Sakura Midnight ★', tab: 'themes', sec: 'rw-sec-themes-sig' },
        { lt: 'theme', ic: '🎨', label: 'Rosé Pine & Sebenta', tab: 'themes', sec: 'rw-sec-themes-classic' },
        { lt: 'frame', ic: '🖼️', label: 'Aura Cósmica', tab: 'profile', sec: 'rw-sec-frames' },
        { lt: 'effect', ic: '⚡', label: 'Nome: Glitch Cyber', tab: 'profile', sec: 'rw-sec-effects' },
        { lt: 'audio', ic: '🔥', label: 'Lareira + Acorde Zen', tab: 'audio', sec: 'rw-sec-amb' },
        { lt: 'title', ic: '🏷️', label: 'Acordei Cedo... - Stefano', tab: 'profile', sec: 'rw-sec-titles-ms' },
        { lt: 'title', ic: '🏷️', label: 'No Terminal Dá Erro', tab: 'profile', sec: 'rw-sec-titles-ms' },
      ],
      howto: 'Vai a ★ Recompensas → "Temas" para Sakura Midnight ou "Perfil & Estilo" para Glitch Cyber e Aura Cósmica!',
      defaultTab: 'profile',
      quickEquip: { avatarFrame: 'cosmic', nameEffect: 'glitch', userTitle: 'acordeicedo' },
    },
    {
      pts: 67, label: 'Aura do Stor 67', icon: '✨', aura67: true,
      loot: [
        'Temas Exclusivos "Aura 67" & "Blueprint Arquiteto"',
        'Moldura Aura 67 (animada)',
        'Efeito de Nome "Aura Infinita"',
        'Binaural 40 Hz (Gamma)',
        'Títulos "Farmador de Aura" e "Ir p/ Lisboa Sem o Stor 67"',
      ],
      lootItems: [
        { lt: 'theme', ic: '✨', label: 'Aura 67 AMOLED ★', tab: 'themes', sec: 'rw-sec-themes-sig' },
        { lt: 'theme', ic: '📐', label: 'Blueprint Arquiteto ★', tab: 'themes', sec: 'rw-sec-themes-sig' },
        { lt: 'frame', ic: '🖼️', label: 'Moldura Aura 67', tab: 'profile', sec: 'rw-sec-frames' },
        { lt: 'effect', ic: '🌈', label: 'Nome: Aura Infinita', tab: 'profile', sec: 'rw-sec-effects' },
        { lt: 'audio', ic: '🎧', label: 'Binaural 40 Hz', tab: 'audio', sec: 'rw-sec-amb' },
        { lt: 'title', ic: '🏷️', label: 'Farmador de Aura', tab: 'profile', sec: 'rw-sec-titles-ms' },
        { lt: 'title', ic: '🏷️', label: 'Ir p/ Lisboa Sem o Stor 67', tab: 'profile', sec: 'rw-sec-titles-ms' },
      ],
      howto: 'ÉPICO! Vai a ★ Recompensas → "Temas" para Aura 67 / Blueprint e "Perfil & Estilo" para o efeito Aura Infinita!',
      defaultTab: 'profile',
      quickEquip: { avatarFrame: 'aura67', nameEffect: 'aura67', userTitle: 'aura' },
    },
    {
      pts: 80, label: 'Mestre da Turma', icon: '🏎️',
      loot: [
        'Temas Exclusivos "Ouro Real · VIP" & "Cyberpunk F1" + Terminal Fósforo',
        'Moldura Carbono & Neon',
        'Efeito de Nome "Gelo Ártico"',
        'Sino Campainha Clássica',
        'Título "We Are Cozidos"',
      ],
      lootItems: [
        { lt: 'theme', ic: '👑', label: 'Ouro Real · VIP ★', tab: 'themes', sec: 'rw-sec-themes-sig' },
        { lt: 'theme', ic: '🏎️', label: 'Cyberpunk F1 ★', tab: 'themes', sec: 'rw-sec-themes-sig' },
        { lt: 'theme', ic: '💻', label: 'Terminal Fósforo', tab: 'themes', sec: 'rw-sec-themes-classic' },
        { lt: 'frame', ic: '🖼️', label: 'Carbono & Neon', tab: 'profile', sec: 'rw-sec-frames' },
        { lt: 'effect', ic: '❄️', label: 'Nome: Gelo Ártico', tab: 'profile', sec: 'rw-sec-effects' },
        { lt: 'title', ic: '🏷️', label: 'We Are Cozidos', tab: 'profile', sec: 'rw-sec-titles-ms' },
      ],
      howto: 'Vai a ★ Recompensas → "Temas" para Ouro Real ou Cyberpunk F1 e "Perfil & Estilo" para Gelo Ártico.',
      defaultTab: 'themes',
      quickEquip: { avatarFrame: 'carbon', nameEffect: 'arctic', userTitle: 'cozidos' },
    },
    {
      pts: 100, label: 'Lenda LTDIA', icon: '👑',
      loot: [
        'Tema Exclusivo "Prisma Holográfico" + AMOLED Sintra',
        'Estúdio de Tema Custom v2 Completo (permanente)',
        'Moldura Fogo F1 · Lenda 100+',
        'Efeitos de Nome "Chama Dourada" & "Prisma Lendário"',
        'Títulos "Almoço de Família VIP" e "Dono da Empresa"',
      ],
      lootItems: [
        { lt: 'theme', ic: '💎', label: 'Prisma Holográfico ★', tab: 'themes', sec: 'rw-sec-themes-sig' },
        { lt: 'studio', ic: '🛠️', label: 'Estúdio Custom v2', tab: 'studio', sec: 'rw-sec-studio-prev' },
        { lt: 'frame', ic: '🔥', label: 'Fogo F1 · Lenda', tab: 'profile', sec: 'rw-sec-frames' },
        { lt: 'effect', ic: '🌈', label: 'Chama + Prisma Lendário', tab: 'profile', sec: 'rw-sec-effects' },
        { lt: 'title', ic: '🏷️', label: 'Almoço de Família VIP', tab: 'profile', sec: 'rw-sec-titles-ms' },
        { lt: 'title', ic: '🏷️', label: 'Dono da Empresa', tab: 'profile', sec: 'rw-sec-titles-ms' },
      ],
      howto: 'MARCO MÁXIMO! Vai a ★ Recompensas → "Temas" para o Prisma Holográfico ou "Estúdio Custom" para criares o teu tema único!',
      defaultTab: 'themes',
      quickEquip: { avatarFrame: 'f1legend', nameEffect: 'prism', userTitle: 'almocovip' },
    },
  ];

  const REWARD_THEMES = [
    // --- TEMAS ASSINATURA · CRIATIVOS & EXCLUSIVOS ---
    {
      id: 'synthwave', group: 'signature', tag: 'Retro Neon',
      label: 'Synthwave 84', desc: 'Violeta noite com grelha retro néon magenta e ciano elétrico',
      isDark: true, swatches: ['#0d081d', '#ff2a85', '#00f0ff'], unlock: 'm35_or_top3',
      bannerBg: 'linear-gradient(135deg, #0d081d 0%, #241142 58%, #3c1046 100%)',
      bannerCard: '#160e2e', bannerAccent: '#ff2a85', bannerAccent2: '#00f0ff',
    },
    {
      id: 'sakura', group: 'signature', tag: 'Japonês',
      label: 'Sakura Midnight', desc: 'Tinta escura quente com aura rosa cerejeira e detalhes ouro suave',
      isDark: true, swatches: ['#140d16', '#ff8fab', '#ffd166'], unlock: 'm50_or_top2',
      bannerBg: 'linear-gradient(135deg, #140d16 0%, #2b152a 60%, #3a1f28 100%)',
      bannerCard: '#1d1421', bannerAccent: '#ff8fab', bannerAccent2: '#ffd166',
    },
    {
      id: 'cosmic_starfield', group: 'signature', tag: 'Estrelas',
      label: 'Constelação Cósmica', desc: 'Espaço profundo estrelado com nebulosa índigo-turquesa viva no fundo',
      isDark: true, swatches: ['#04050e', '#818cf8', '#2dd4bf'], unlock: 'm50_or_top2',
      bannerBg: 'radial-gradient(1.5px 1.5px at 18% 30%, #fff 50%, transparent 100%), radial-gradient(1.5px 1.5px at 52% 24%, #2dd4bf 50%, transparent 100%), radial-gradient(1.5px 1.5px at 80% 72%, #c7d2fe 50%, transparent 100%), radial-gradient(circle at 20% 20%, rgba(99,102,241,0.34), transparent 55%), radial-gradient(circle at 85% 85%, rgba(45,212,191,0.28), transparent 55%), #04050e',
      bannerCard: '#0b0e1f', bannerAccent: '#818cf8', bannerAccent2: '#2dd4bf',
    },
    {
      id: 'blueprint', group: 'signature', tag: 'Grelha CAD',
      label: 'Blueprint Arquiteto', desc: 'Azul técnico de engenharia com planta milimétrica subtil no fundo',
      isDark: true, swatches: ['#06152b', '#0b203f', '#38bdf8'], unlock: 'm67_or_top2',
      bannerBg: 'repeating-linear-gradient(0deg, rgba(125,211,252,0.16) 0 1px, transparent 1px 12px), repeating-linear-gradient(90deg, rgba(125,211,252,0.16) 0 1px, transparent 1px 12px), #06152b',
      bannerCard: '#0b203f', bannerAccent: '#38bdf8', bannerAccent2: '#7dd3fc',
    },
    {
      id: 'aura67', group: 'signature', tag: 'Stor 67',
      label: 'Aura 67 (AMOLED)', desc: 'Preto puro com aura dourada e ciano exclusiva do marco 67 pts',
      isDark: true, swatches: ['#000000', '#f59e0b', '#38bdf8'], unlock: 'm67_or_top1',
      bannerBg: 'radial-gradient(circle at 20% 20%, rgba(245,158,11,0.38), transparent 55%), radial-gradient(circle at 85% 85%, rgba(56,189,248,0.34), transparent 55%), #000000',
      bannerCard: '#0b0d14', bannerAccent: '#f59e0b', bannerAccent2: '#38bdf8',
    },
    {
      id: 'cyberf1', group: 'signature', tag: 'Carbono F1',
      label: 'Cyberpunk F1', desc: 'Textura fibra de carbono diagonal com vermelho racing e ouro pódio',
      isDark: true, swatches: ['#09090d', '#ef4444', '#fbbf24'], unlock: 'm80_or_top2',
      bannerBg: 'repeating-linear-gradient(-45deg, rgba(255,255,255,0.06) 0 2px, transparent 2px 7px), linear-gradient(135deg, #09090d, #260d14)',
      bannerCard: '#151520', bannerAccent: '#ef4444', bannerAccent2: '#fbbf24',
    },
    {
      id: 'obsidian_gold', group: 'signature', tag: 'Luxo VIP',
      label: 'Ouro Real · VIP', desc: 'Obsidiana profunda com reflexo metálico champanhe e contornos dourados',
      isDark: true, swatches: ['#050507', '#f59e0b', '#fde68a'], unlock: 'm80_or_top1',
      bannerBg: 'linear-gradient(135deg, #050507 0%, #1d1609 55%, #30220b 100%)',
      bannerCard: '#0e0d11', bannerAccent: '#f59e0b', bannerAccent2: '#fde68a',
    },
    {
      id: 'holo_prism', group: 'signature', tag: 'Lenda 100',
      label: 'Prisma Holográfico', desc: 'AMOLED profundo com aurora iridescente ciano, violeta e magenta',
      isDark: true, swatches: ['#03040a', '#a855f7', '#38bdf8'], unlock: 'm100_or_top1',
      bannerBg: 'linear-gradient(120deg, rgba(56,189,248,0.36), rgba(168,85,247,0.38), rgba(236,72,153,0.34)), #03040a',
      bannerCard: '#0b0d19', bannerAccent: '#a855f7', bannerAccent2: '#38bdf8',
    },

    // --- TEMAS CLÁSSICOS & CURADOS ---
    {
      id: 'none', group: 'classic', tag: 'Padrão',
      label: 'Tema Padrão do Hub', desc: 'Respeita o tema e a cor personalizados nas Definições',
      isDark: null, swatches: ['#080a12', '#141826', '#2563eb'], unlock: 'free',
      bannerBg: 'linear-gradient(135deg, #080a12, #141826)', bannerCard: '#161c2e', bannerAccent: '#2563eb', bannerAccent2: '#60a5fa',
    },
    {
      id: 'mocha', group: 'classic', tag: 'Pastel',
      label: 'Catppuccin Mocha', desc: 'Pastéis suaves em fundo noite relaxante',
      isDark: true, swatches: ['#1e1e2e', '#252538', '#cba6f7'], unlock: 'm20_or_top3',
      bannerBg: 'linear-gradient(135deg, #1e1e2e, #2b2742)', bannerCard: '#252538', bannerAccent: '#cba6f7', bannerAccent2: '#f5c2e7',
    },
    {
      id: 'tokyo', group: 'classic', tag: 'Estudo',
      label: 'Tokyo Night', desc: 'Azul néon equilibrado para longas sessões de código',
      isDark: true, swatches: ['#1a1b26', '#212333', '#7aa2f7'], unlock: 'm35_or_top3',
      bannerBg: 'linear-gradient(135deg, #1a1b26, #24283b)', bannerCard: '#212333', bannerAccent: '#7aa2f7', bannerAccent2: '#9ece6a',
    },
    {
      id: 'rosepine', group: 'classic', tag: 'Quente',
      label: 'Rosé Pine', desc: 'Escuro elegante com tons quentes e suaves',
      isDark: true, swatches: ['#191724', '#26233a', '#ebbcba'], unlock: 'm50_or_top2',
      bannerBg: 'linear-gradient(135deg, #191724, #2b2640)', bannerCard: '#1f1d2e', bannerAccent: '#ebbcba', bannerAccent2: '#f6c177',
    },
    {
      id: 'sebenta', group: 'classic', tag: 'Claro',
      label: 'Papel Sebenta', desc: 'Tema claro quente estilo caderno de apontamentos',
      isDark: false, swatches: ['#f2eadc', '#fbf7ef', '#9a3412'], unlock: 'm50_or_top2',
      bannerBg: 'linear-gradient(135deg, #efe5d3, #fbf7ef)', bannerCard: '#ffffff', bannerAccent: '#9a3412', bannerAccent2: '#b45309',
    },
    {
      id: 'phosphor', group: 'classic', tag: 'CRT',
      label: 'Terminal Fósforo', desc: 'Preto CRT com scanlines subtis e verde técnico',
      isDark: true, swatches: ['#040906', '#0a140d', '#22c55e'], unlock: 'm80_or_top2',
      bannerBg: 'repeating-linear-gradient(0deg, rgba(34,197,94,0.12) 0 1px, transparent 1px 4px), #040906',
      bannerCard: '#0a140d', bannerAccent: '#22c55e', bannerAccent2: '#4ade80',
    },
    {
      id: 'amoledsintra', group: 'classic', tag: 'AMOLED',
      label: 'AMOLED Sintra', desc: 'Preto OLED puro com acento ciano e índigo limpo',
      isDark: true, swatches: ['#000000', '#0a0c12', '#38bdf8'], unlock: 'm100_or_top1',
      bannerBg: 'linear-gradient(135deg, #000000, #0b1526)', bannerCard: '#0a0c12', bannerAccent: '#38bdf8', bannerAccent2: '#818cf8',
    },
    {
      id: 'custom', group: 'classic', tag: 'Teu Tema',
      label: 'Tema Customizável', desc: 'Paleta pessoal criada no Estúdio Custom v2',
      isDark: null, swatches: ['#000000', '#111827', '#22d3ee'], unlock: 'm100_or_top2',
      bannerBg: 'linear-gradient(135deg, #000000, #111827, #0e3a52)', bannerCard: '#0e1420', bannerAccent: '#22d3ee', bannerAccent2: '#a855f7',
    },
  ];

  const AVATAR_FRAMES = [
    { id: 'none', label: 'Sem moldura', cls: '', unlock: 'free' },
    { id: 'emerald', label: 'Anel Esmeralda', cls: 'rw-frame-emerald', unlock: 'm10_or_top3' },
    { id: 'pcb', label: 'Circuito PCB', cls: 'rw-frame-pcb', unlock: 'm35_or_top3' },
    { id: 'cosmic', label: 'Aura Cósmica', cls: 'rw-frame-cosmic', unlock: 'm50_or_top2' },
    { id: 'aura67', label: 'Aura 67', cls: 'rw-frame-aura67', unlock: 'm67_or_top1' },
    { id: 'carbon', label: 'Carbono & Neon', cls: 'rw-frame-carbon', unlock: 'm80_or_top2' },
    { id: 'bronze', label: 'Bronze Pódio', cls: 'rw-frame-bronze', unlock: 'exact_rank_3' },
    { id: 'silver', label: 'Prata Pódio', cls: 'rw-frame-silver', unlock: 'exact_rank_2' },
    { id: 'gold', label: 'Ouro Campeão', cls: 'rw-frame-gold', unlock: 'top1_only' },
    { id: 'f1legend', label: 'Fogo F1 · Lenda 100+', cls: 'rw-frame-f1legend', unlock: 'm100_or_top1' },
  ];

  const NAME_EFFECTS = [
    { id: 'none', label: 'Padrão', cls: '', desc: 'Sem efeito especial no nome', unlock: 'free' },
    { id: 'matrix', label: 'Código Matrix', cls: 'rw-name-matrix', desc: 'Verde fósforo terminal animado (20 pts)', unlock: 'm20_or_top3' },
    { id: 'neon', label: 'Brilho Neon', cls: 'rw-name-neon', desc: 'Acento luminoso no teu nome (35 pts)', unlock: 'm35_or_top3' },
    { id: 'glitch', label: 'Glitch Cyber', cls: 'rw-name-glitch', desc: 'Pulso cromático ciano & magenta (50 pts)', unlock: 'm50_or_top2' },
    { id: 'aura67', label: 'Aura Infinita', cls: 'rw-name-aura67', desc: 'Gradiente dourado/ciano animado (67 pts)', unlock: 'm67_or_top1' },
    { id: 'arctic', label: 'Gelo Ártico', cls: 'rw-name-arctic', desc: 'Brilho glacial prateado & índigo (80 pts)', unlock: 'm80_or_top2' },
    { id: 'goldfire', label: 'Chama Dourada', cls: 'rw-name-goldfire', desc: 'Gradiente chama ouro/rubi animado', unlock: 'm100_or_top1' },
    { id: 'prism', label: 'Prisma Lendário', cls: 'rw-name-prism', desc: 'Holográfico multicolorido fluido (Lenda)', unlock: 'm100_or_top1' },
  ];

  const TITLES = [
    { id: 'none', label: 'Sem título', cat: 'milestone', unlock: 'free' },
    { id: 'cp', label: 'Sobrevivente da CP', cat: 'milestone', unlock: 'free' },

    // Marcos permanentes exatos: 10 / 20 / 35 / 50 / 67 / 80 / 100
    { id: 'carbonara', label: 'Carbonara com Cebola', cat: 'milestone', unlock: 'm10_or_top3' },
    { id: 'verfalta', label: 'Já Consegui Ver, Agr Falta Perceber', cat: 'milestone', unlock: 'm10_or_top3' },
    { id: 'baziado', label: 'Baziado · Quadro de Ninais', cat: 'milestone', unlock: 'm20_or_top3' },
    { id: 'comprida', label: 'A Certa é a Mais Comprida', cat: 'milestone', unlock: 'm35_or_top3' },
    { id: 'acordeicedo', label: 'Acordei Cedo p/ Atrasar c/ Calma - Stefano', cat: 'milestone', unlock: 'm50_or_top2' },
    { id: 'terminalerro', label: 'No Terminal Dá Erro', cat: 'milestone', unlock: 'm50_or_top2' },
    { id: 'aura', label: 'Farmador de Aura', cat: 'milestone', unlock: 'm67_or_top1' },
    { id: 'semstor67', label: 'Ir p/ Lisboa Sem o Stor 67', cat: 'milestone', unlock: 'm67_or_top1' },
    { id: 'cozidos', label: 'We Are Cozidos', cat: 'milestone', unlock: 'm80_or_top2' },
    { id: 'almocovip', label: 'Almoço de Família VIP', cat: 'milestone', unlock: 'm100_only' },
    { id: 'donoempresa', label: 'Dono da Empresa', cat: 'milestone', unlock: 'm100_only' },

    // Títulos dinâmicos do Pódio (lugares exatos p/ medalhas + perks de tier)
    { id: 'top3', label: '🥉 Pódio · Achar ≠ Certeza', cat: 'podium', unlock: 'exact_rank_3' },
    { id: 'quartas', label: 'Faltas às Quartas', cat: 'podium', unlock: 'top3_only' },
    { id: 'grupotda', label: 'Grupo Errado (TDA)', cat: 'podium', unlock: 'top3_only' },
    { id: 'top2', label: '🥈 Vice-Líder · Duplamente Aprendido', cat: 'podium', unlock: 'exact_rank_2' },
    { id: 'testeparado', label: 'O Teste Estava Parado', cat: 'podium', unlock: 'top2_only' },
    { id: 'carapapel', label: 'Tenho Cara de Quem Tem Papel?', cat: 'podium', unlock: 'top2_only' },
    { id: 'top1', label: '🥇 N.º 1 · O Chefe é Que Sabe', cat: 'podium', unlock: 'top1_only' },
    { id: 'semcalc', label: 'Sem Calculadora, Sem Formulário', cat: 'podium', unlock: 'top1_only' },
    { id: 'notagit', label: 'Fatal: Not a Git Repository', cat: 'podium', unlock: 'top1_only' },

    // 11 Títulos Secretos (desbloqueio automático por ações / Easter Egg)
    { id: 'sec_noturno', label: 'Noturno das 03:00', cat: 'secret', unlock: 'secret', hint: 'Estuda ou conclui um teste/bloco de madrugada (01:00–05:00).' },
    { id: 'sec_anomalias', label: 'Rei das Anomalias', cat: 'secret', unlock: 'secret', hint: 'Conclui 3 ou mais simuladores diferentes de F.A.D.' },
    { id: 'sec_ic19', label: '200 km/h na IC19', cat: 'secret', unlock: 'secret', hint: 'Termina um simulador com ≥ 90% em menos de 3 minutos.' },
    { id: 'sec_maratonista', label: 'Maratonista 50-10', cat: 'secret', unlock: 'secret', hint: 'Conclui o teu primeiro Ultimate Guia a 100%.' },
    { id: 'sec_teve20', label: 'O Bro Teve 20', cat: 'secret', unlock: 'secret', hint: 'Tira 100% (20/20) num simulador com ≥ 15 perguntas.' },
    { id: 'sec_confirmei4', label: 'Confirmei 4 Vezes', cat: 'secret', unlock: 'secret', hint: 'Conclui o mesmo simulador 4 vezes.' },
    { id: 'sec_manha', label: 'De Manhã Não Funciono', cat: 'secret', unlock: 'secret', hint: 'Abre o LTDIA Hub bem cedo entre as 06:00 e as 08:30.' },
    { id: 'sec_range1000', label: 'For i in range(1000)', cat: 'secret', unlock: 'secret', hint: 'Acumula 100+ perguntas respondidas em simuladores de PROG.' },
    { id: 'sec_dora', label: 'Dora Esploradora', cat: 'secret', unlock: 'secret', hint: 'Visita todas as 5 cadeiras (MAT, PROG, F.A.D, TOT, APTT) na mesma sessão.' },
    { id: 'sec_gemini', label: 'O Gemini Ainda Está a Pensar', cat: 'secret', unlock: 'secret', hint: 'Completa um bloco de foco contínuo de 50+ minutos no Ultimate Guia.' },
    { id: 'sec_stor67', label: 'Discípulo do Stor 67', cat: 'secret', unlock: 'secret', hint: '??? (Pista: o número lendário do prof enquanto tens este menu aberto...)' },
  ];

  const DEFAULT_CUSTOM_THEME = {
    bgBase: '#000000',
    surfaceStep: 12,
    accent: '#1fa1db',
    surfaceStyle: 'flat',
    ambientGlow: 14,
    radius: 'normal',
  };

  /* ==================== 2. ESTADO & CACHES ==================== */

  let standing = { rank: null, points: 0, updatedAt: 0 };
  let activeModalTab = 'progress';
  let modalMounted = false;
  let celebrateMounted = false;
  let _internalPrefsApply = false;
  let currentUserId = null;
  let currentProfileObj = null;
  let draftCustomTheme = null;
  let keyBuffer67 = '';
  let sessionCoursesVisited = new Set();

  let publicCosmeticsMap = new Map();
  let publicCosmeticsLoaded = false;
  let publicCosmeticsPromise = null;

  const celebrationQueue = [];
  let celebrationActive = false;
  let confettiRaf = null;
  let rngRaf = null;
  let rngTimers = [];

  try {
    const cached = JSON.parse(localStorage.getItem(STANDING_CACHE_KEY) || 'null');
    if (cached && typeof cached === 'object') standing = Object.assign(standing, cached);
  } catch (e) {}

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function normKey(s) {
    if (window.PortalUtils && typeof window.PortalUtils.normName === 'function') {
      return window.PortalUtils.normName(s);
    }
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  }

  function readJsonLS(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || 'null');
      return v == null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function writeJsonLS(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function getSecretUnlocks() {
    const arr = readJsonLS(SECRETS_KEY, []);
    return Array.isArray(arr) ? arr : [];
  }

  function hasSecret(id) {
    return getSecretUnlocks().includes(id);
  }

  function getCelebratedState() {
    const st = readJsonLS(CELEBRATED_KEY, null);
    if (st && typeof st === 'object') return st;
    return { seeded: false, maxMilestone: 0, bestRank: 999, secrets: [] };
  }

  function saveCelebratedState(st) {
    writeJsonLS(CELEBRATED_KEY, st);
  }

  function readPrefs() {
    if (window.PortalPrefs && typeof window.PortalPrefs.loadPrefs === 'function') {
      return window.PortalPrefs.loadPrefs();
    }
    return readJsonLS('portal_prefs', {}) || {};
  }

  function writePrefsPatch(patch) {
    let next;
    if (window.PortalPrefs && typeof window.PortalPrefs.updatePrefs === 'function') {
      _internalPrefsApply = true;
      try {
        next = window.PortalPrefs.updatePrefs(patch);
        applyActiveRewards(next);
        syncPrefsToCloudIfAvailable(next);
      } finally {
        _internalPrefsApply = false;
      }
    } else {
      next = Object.assign({}, readPrefs(), patch);
      writeJsonLS('portal_prefs', next);
      applyActiveRewards(next);
    }
    if (
      patch &&
      (Object.prototype.hasOwnProperty.call(patch, 'avatarFrame') ||
        Object.prototype.hasOwnProperty.call(patch, 'userTitle') ||
        Object.prototype.hasOwnProperty.call(patch, 'nameEffect'))
    ) {
      saveMyCosmeticsToCloud(next);
    }
    return next;
  }

  async function syncPrefsToCloudIfAvailable(prefsObj) {
    try {
      if (window.PortalSync && typeof window.PortalSync.syncUserStateToCloud === 'function' && window.PortalDB && window.PortalDB.client) {
        const uid = currentUserId || ((await window.PortalDB.client.auth.getUser()).data.user || {}).id;
        if (uid) window.PortalSync.syncUserStateToCloud(uid, { prefs: prefsObj });
      }
    } catch (e) {}
  }

  /* ==================== 3. REGRAS DE DESBLOQUEIO ==================== */

  function isRuleUnlocked(rule, itemId) {
    const pts = Number(standing.points) || 0;
    const rank = Number(standing.rank) || 999;
    switch (rule) {
      case 'free': return true;
      case 'secret': return Boolean(itemId && hasSecret(itemId));
      case 'm10_or_top3': return pts >= 10 || (rank >= 1 && rank <= 3);
      case 'm20_or_top3': return pts >= 20 || (rank >= 1 && rank <= 3);
      case 'm35_or_top3': return pts >= 35 || (rank >= 1 && rank <= 3);
      case 'm50_or_top2': return pts >= 50 || (rank >= 1 && rank <= 2);
      case 'm67_or_top2': return pts >= 67 || (rank >= 1 && rank <= 2);
      case 'm67_or_top1': return pts >= 67 || rank === 1;
      case 'm80_or_top2': return pts >= 80 || (rank >= 1 && rank <= 2);
      case 'm80_or_top1': return pts >= 80 || rank === 1;
      case 'm100_or_top2': return pts >= 100 || (rank >= 1 && rank <= 2);
      case 'm100_or_top1': return pts >= 100 || rank === 1;
      case 'exact_rank_3': return rank === 3;
      case 'exact_rank_2': return rank === 2;
      case 'top3_only': return rank >= 1 && rank <= 3;
      case 'top2_only': return rank >= 1 && rank <= 2;
      case 'top1_only': return rank === 1;
      case 'm100_only': return pts >= 100;
      default: return false;
    }
  }

  function getRuleLabel(rule) {
    switch (rule) {
      case 'free': return 'Livre';
      case 'secret': return 'Título Secreto';
      case 'm10_or_top3': return '10 pts ou Top 3';
      case 'm20_or_top3': return '20 pts ou Top 3';
      case 'm35_or_top3': return '35 pts ou Top 3';
      case 'm50_or_top2': return '50 pts ou Top 2';
      case 'm67_or_top2': return '67 pts ou Top 2';
      case 'm67_or_top1': return '67 pts ou 1.º Lugar';
      case 'm80_or_top2': return '80 pts ou Top 2';
      case 'm80_or_top1': return '80 pts ou 1.º Lugar';
      case 'm100_or_top2': return '100 pts ou Top 2';
      case 'm100_or_top1': return '100 pts ou 1.º Lugar';
      case 'exact_rank_3': return 'Exclusivo 3.º Lugar';
      case 'exact_rank_2': return 'Exclusivo 2.º Lugar';
      case 'top3_only': return 'Ativo no Top 3';
      case 'top2_only': return 'Ativo no Top 2';
      case 'top1_only': return 'Exclusivo 1.º Lugar';
      case 'm100_only': return '100 pts (permanente)';
      default: return 'Bloqueado';
    }
  }

  function hasFullCustomStudio() {
    return isRuleUnlocked('m100_or_top1');
  }

  /* ==================== 4. COSMÉTICOS PÚBLICOS (SUPABASE + CACHE) ==================== */

  function indexPublicCosmeticRow(row) {
    if (!row) return;
    const entry = {
      user_id: row.user_id || null,
      username: row.username || '',
      display_name: row.display_name || '',
      avatar_frame: row.avatar_frame || 'none',
      user_title: row.user_title || 'none',
      name_effect: row.name_effect || 'none',
      secret_unlocks: Array.isArray(row.secret_unlocks) ? row.secret_unlocks : [],
    };
    if (entry.user_id) publicCosmeticsMap.set('uid:' + String(entry.user_id).toLowerCase(), entry);
    const uk = normKey(entry.username);
    const dk = normKey(entry.display_name);
    if (uk) publicCosmeticsMap.set('u:' + uk, entry);
    if (dk) publicCosmeticsMap.set('d:' + dk, entry);
  }

  function updateLocalSelfInPublicMap(prefs) {
    const p = prefs || readPrefs();
    const prof = currentProfileObj || {};
    const uid = currentUserId || prof.id || null;
    if (!uid && !prof.username && !prof.display_name) return;
    indexPublicCosmeticRow({
      user_id: uid,
      username: prof.username || '',
      display_name: prof.display_name || '',
      avatar_frame: p.avatarFrame || 'none',
      user_title: p.userTitle || 'none',
      name_effect: p.nameEffect || 'none',
      secret_unlocks: getSecretUnlocks(),
    });
    try { window.dispatchEvent(new CustomEvent('ltdia:cosmetics-updated')); } catch (e) {}
  }

  async function fetchPublicCosmetics(force) {
    if (!force && publicCosmeticsLoaded) return publicCosmeticsMap;
    if (publicCosmeticsPromise && !force) return publicCosmeticsPromise;
    if (!window.PortalDB || !window.PortalDB.client) return publicCosmeticsMap;

    publicCosmeticsPromise = (async function () {
      try {
        const res = await window.PortalDB.client.rpc('get_public_cosmetics');
        if (!res.error && Array.isArray(res.data)) {
          publicCosmeticsMap.clear();
          res.data.forEach(indexPublicCosmeticRow);
          publicCosmeticsLoaded = true;
          if (currentUserId) {
            const mine = publicCosmeticsMap.get('uid:' + String(currentUserId).toLowerCase());
            if (mine && Array.isArray(mine.secret_unlocks) && mine.secret_unlocks.length) {
              const localSecs = getSecretUnlocks();
              const merged = Array.from(new Set(localSecs.concat(mine.secret_unlocks)));
              if (merged.length > localSecs.length) writeJsonLS(SECRETS_KEY, merged);
            }
          }
          updateLocalSelfInPublicMap(readPrefs());
        }
      } catch (e) {
      } finally {
        publicCosmeticsPromise = null;
      }
      return publicCosmeticsMap;
    })();
    return publicCosmeticsPromise;
  }

  async function saveMyCosmeticsToCloud(prefsObj) {
    const p = prefsObj || readPrefs();
    updateLocalSelfInPublicMap(p);
    if (!window.PortalDB || !window.PortalDB.client) return;
    try {
      await window.PortalDB.client.rpc('set_my_cosmetics', {
        p_avatar_frame: p.avatarFrame || 'none',
        p_user_title: p.userTitle || 'none',
        p_name_effect: p.nameEffect || 'none',
        p_secret_unlocks: getSecretUnlocks(),
      });
    } catch (e) {}
  }

  function lookupRawCosmetic(person) {
    if (!person) return null;
    if (typeof person === 'string') {
      const k = normKey(person);
      return publicCosmeticsMap.get('d:' + k) || publicCosmeticsMap.get('u:' + k) || null;
    }
    const uid = person.user_id || person.id;
    if (uid) {
      const byUid = publicCosmeticsMap.get('uid:' + String(uid).toLowerCase());
      if (byUid) return byUid;
    }
    const dk = normKey(person.display_name || person.name || person.author_name);
    if (dk && publicCosmeticsMap.has('d:' + dk)) return publicCosmeticsMap.get('d:' + dk);
    const uk = normKey(person.username);
    if (uk && publicCosmeticsMap.has('u:' + uk)) return publicCosmeticsMap.get('u:' + uk);
    return null;
  }

  function getCosmeticsFor(person) {
    const raw = lookupRawCosmetic(person);
    const frameId = (raw && raw.avatar_frame) || 'none';
    const titleId = (raw && raw.user_title) || 'none';
    const effectId = (raw && raw.name_effect) || 'none';
    const frameObj = AVATAR_FRAMES.find(function (f) { return f.id === frameId; }) || AVATAR_FRAMES[0];
    const titleObj = TITLES.find(function (t) { return t.id === titleId; }) || TITLES[0];
    const effectObj = NAME_EFFECTS.find(function (e) { return e.id === effectId; }) || NAME_EFFECTS[0];
    return {
      frameId: frameObj.id,
      frameCls: frameObj.cls || '',
      titleId: titleObj.id,
      titleLabel: titleObj.id !== 'none' ? titleObj.label : '',
      titleCat: titleObj.cat || 'milestone',
      effectId: effectObj.id,
      effectCls: effectObj.cls || '',
      secretsCount: raw && Array.isArray(raw.secret_unlocks) ? raw.secret_unlocks.length : 0,
    };
  }

  function getFrameClassFor(person) { return getCosmeticsFor(person).frameCls; }
  function getNameEffectClassFor(person) { return getCosmeticsFor(person).effectCls; }

  function getTitleBadgeHtml(person, opts) {
    const c = getCosmeticsFor(person);
    if (!c.titleLabel) return '';
    const compact = opts && opts.compact ? ' is-compact' : '';
    const catCls = c.titleCat === 'secret' ? ' is-secret' : (c.titleCat === 'podium' ? ' is-podium' : '');
    const icon = c.titleCat === 'secret' ? '✦ ' : '';
    return '<span class="rw-title-badge' + catCls + compact + '" title="' + esc(c.titleLabel) + '">' + icon + esc(c.titleLabel) + '</span>';
  }

  function decorateAvatarHtml(avatarHtml, person) {
    const cls = getFrameClassFor(person);
    if (!cls || !avatarHtml) return avatarHtml;
    return String(avatarHtml).replace(/class="([^"]*)"/, function (_m, existing) {
      if (existing.includes(cls)) return 'class="' + existing + '"';
      return 'class="' + existing + ' ' + cls + '"';
    });
  }

  /* ==================== 5. FULL DOPAMINE · CONFETTI + FANFARRA + POPUP ==================== */

  function ensureCelebrateDom() {
    if (celebrateMounted) return;
    celebrateMounted = true;
    const wrap = document.createElement('div');
    wrap.id = 'rw-celebrate-backdrop';
    wrap.className = 'rw-celebrate-backdrop hidden';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.innerHTML =
      '<canvas id="rw-confetti-canvas" class="rw-confetti-canvas"></canvas>' +
      '<div id="rw-celebrate-card" class="rw-celebrate-card"></div>';
    document.body.appendChild(wrap);

    wrap.addEventListener('click', function (e) {
      if (e.target === wrap || e.target.closest('#rw-cel-close')) {
        dismissCelebration();
        return;
      }
      const eqBtn = e.target.closest('#rw-cel-equip');
      if (eqBtn) {
        const patchStr = eqBtn.getAttribute('data-patch');
        if (patchStr) {
          try { writePrefsPatch(JSON.parse(patchStr)); } catch (err) {}
        }
        const openTab = eqBtn.getAttribute('data-tab') || 'profile';
        dismissCelebration();
        openRewardsModal(openTab);
        return;
      }
      const openBtn = e.target.closest('#rw-cel-open');
      if (openBtn) {
        const tab = openBtn.getAttribute('data-tab') || 'progress';
        dismissCelebration();
        openRewardsModal(tab);
      }
    });
  }

  function launchConfetti(kind) {
    const canvas = document.getElementById('rw-confetti-canvas');
    if (!canvas) return;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    if (confettiRaf) cancelAnimationFrame(confettiRaf);
    const ctx2d = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx2d.scale(dpr, dpr);

    const palettes = {
      secret: ['#c084fc', '#f0abfc', '#38bdf8', '#f472b6', '#ffffff'],
      aura67: ['#f59e0b', '#fde047', '#38bdf8', '#22d3ee', '#ffffff'],
      podium: ['#fbbf24', '#f59e0b', '#38bdf8', '#22c55e', '#ffffff'],
      milestone: ['#22d3ee', '#38bdf8', '#22c55e', '#fbbf24', '#a855f7'],
    };
    const colors = palettes[kind] || palettes.milestone;
    const parts = [];
    for (let i = 0; i < 110; i++) {
      const fromLeft = i % 2 === 0;
      const angle = fromLeft ? (-Math.PI / 3 + Math.random() * 0.9) : (-Math.PI * 2 / 3 - Math.random() * 0.9);
      const speed = 7 + Math.random() * 11;
      parts.push({
        x: fromLeft ? w * 0.12 : w * 0.88,
        y: h * 0.62,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        life: 1,
        shape: i % 3 === 0 ? 'circle' : 'rect',
      });
    }

    const startTs = performance.now();
    function frame(ts) {
      const elapsed = ts - startTs;
      ctx2d.clearRect(0, 0, w, h);
      let alive = false;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.26;
        p.vx *= 0.988;
        p.rot += p.vrot;
        if (elapsed > 1400) p.life -= 0.025;
        if (p.life > 0 && p.y < h + 40) {
          alive = true;
          ctx2d.save();
          ctx2d.globalAlpha = Math.max(0, Math.min(1, p.life));
          ctx2d.translate(p.x, p.y);
          ctx2d.rotate(p.rot);
          ctx2d.fillStyle = p.color;
          if (p.shape === 'circle') {
            ctx2d.beginPath();
            ctx2d.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
            ctx2d.fill();
          } else {
            ctx2d.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
          }
          ctx2d.restore();
        }
      }
      if (alive && elapsed < 3600) confettiRaf = requestAnimationFrame(frame);
      else { ctx2d.clearRect(0, 0, w, h); confettiRaf = null; }
    }
    confettiRaf = requestAnimationFrame(frame);
  }

  function stopRngCutscene() {
    rngTimers.forEach(function (t) { clearTimeout(t); });
    rngTimers = [];
    if (rngRaf) { cancelAnimationFrame(rngRaf); rngRaf = null; }
    const ov = document.getElementById('rw-rng-overlay');
    if (ov) {
      ov.classList.add('hidden');
      ov.innerHTML = '';
    }
  }

  function playSolsRngCutscene(ev, onComplete) {
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { onComplete(); return; }

    let ov = document.getElementById('rw-rng-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'rw-rng-overlay';
      ov.className = 'rw-rng-overlay hidden';
      document.body.appendChild(ov);
    }

    stopRngCutscene();
    const isGold = ev.kind === 'aura67';
    ov.className = 'rw-rng-overlay' + (isGold ? ' is-gold' : '');
    ov.innerHTML =
      '<canvas id="rw-rng-canvas" class="rw-rng-canvas"></canvas>' +
      '<div class="rw-rng-stage">' +
        '<div class="rw-rng-ring r1"></div>' +
        '<div class="rw-rng-ring r2"></div>' +
        '<div class="rw-rng-ring r3"></div>' +
        '<div class="rw-rng-star-wrap">' +
          '<div class="rw-rng-halo"></div>' +
          '<div class="rw-rng-ray-h"></div>' +
          '<div class="rw-rng-ray-v"></div>' +
          '<div class="rw-rng-core"></div>' +
        '</div>' +
      '</div>' +
      '<div id="rw-rng-flash" class="rw-rng-flash"></div>' +
      '<div id="rw-rng-reveal" class="rw-rng-reveal">' +
        '<div class="rw-rng-reveal-kicker">' + esc(isGold ? '✦ EASTER EGG LENDÁRIO ✦' : '✦ TÍTULO SECRETO DESCOBERTO ✦') + '</div>' +
        '<div class="rw-rng-reveal-title">' + esc(ev.title || 'SECRETO') + '</div>' +
        '<div class="rw-rng-reveal-sub">' + esc(ev.subtitle || '') + '</div>' +
      '</div>' +
      '<button id="rw-rng-skip" type="button" class="rw-rng-skip">Saltar ⏭</button>';

    let finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      stopRngCutscene();
      onComplete();
    }

    ov.onclick = function (e) {
      if (e.target.closest('#rw-rng-skip')) finish();
    };

    const cv = document.getElementById('rw-rng-canvas');
    if (cv) {
      const c2 = cv.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      c2.scale(dpr, dpr);
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.hypot(cx, cy);
      const dots = [];
      for (let i = 0; i < 75; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 70 + Math.random() * maxR;
        dots.push({
          ang: ang,
          dist: dist,
          speed: 2.2 + Math.random() * 5.2,
          size: 1.2 + Math.random() * 2.4,
          col: i % 3 === 0 ? '#ffffff' : (isGold ? (i % 2 === 0 ? '#fbbf24' : '#38bdf8') : (i % 2 === 0 ? '#c084fc' : '#38bdf8')),
        });
      }
      function tickStars() {
        c2.clearRect(0, 0, w, h);
        for (let i = 0; i < dots.length; i++) {
          const d = dots[i];
          d.dist -= d.speed;
          d.ang += 0.008;
          if (d.dist < 10) {
            d.dist = maxR * (0.65 + Math.random() * 0.35);
            d.ang = Math.random() * Math.PI * 2;
          }
          const x = cx + Math.cos(d.ang) * d.dist;
          const y = cy + Math.sin(d.ang) * d.dist;
          const alpha = Math.min(1, d.dist / 160);
          c2.globalAlpha = alpha * 0.85;
          c2.fillStyle = d.col;
          c2.beginPath();
          c2.arc(x, y, d.size, 0, Math.PI * 2);
          c2.fill();
        }
        c2.globalAlpha = 1;
        rngRaf = requestAnimationFrame(tickStars);
      }
      rngRaf = requestAnimationFrame(tickStars);
    }

    if (window.PortalFocusAudio && typeof window.PortalFocusAudio.playSecretCutsceneAudio === 'function') {
      window.PortalFocusAudio.playSecretCutsceneAudio(isGold);
    }

    rngTimers.push(setTimeout(function () {
      const fl = document.getElementById('rw-rng-flash');
      const rev = document.getElementById('rw-rng-reveal');
      if (fl) fl.classList.add('is-go');
      if (rev) rev.classList.add('is-show');
    }, 1850));

    rngTimers.push(setTimeout(finish, 3450));
  }

  function presentCelebrationCard(ev, skipFanfare) {
    ensureCelebrateDom();
    const wrap = document.getElementById('rw-celebrate-backdrop');
    const card = document.getElementById('rw-celebrate-card');
    card.className = 'rw-celebrate-card kind-' + (ev.kind || 'milestone');

    const lootHtml = (ev.loot || []).map(function (item) {
      return '<div class="rw-cel-loot-item"><span>✦ <strong>' + esc(item) + '</strong></span><span style="font-size:0.7rem;color:#4ade80;font-weight:700;">NOVO</span></div>';
    }).join('');

    const quickJson = ev.quickEquip ? esc(JSON.stringify(ev.quickEquip)) : '';
    const equipLabel = ev.equipLabel || '⚡ Equipar Agora';

    card.innerHTML =
      '<span class="rw-cel-kicker">' + esc(ev.kicker || 'NOVA RECOMPENSA!') + '</span>' +
      '<div class="rw-cel-hero">' +
        '<div class="rw-cel-icon">' + esc(ev.icon || '🎉') + '</div>' +
        '<div>' +
          '<h3 style="margin:0;font-size:1.22rem;font-weight:820;line-height:1.2;">' + esc(ev.title) + '</h3>' +
          '<div style="font-size:0.82rem;color:var(--text-secondary,#cbd5e1);margin-top:0.2rem;">' + esc(ev.subtitle || '') + '</div>' +
        '</div>' +
      '</div>' +
      (lootHtml ? ('<div class="rw-cel-list"><div style="font-size:0.72rem;font-weight:750;text-transform:uppercase;letter-spacing:0.04em;color:var(--text-muted,#94a3b8);margin-bottom:0.1rem;">O que ganhaste:</div>' + lootHtml + '</div>') : '') +
      '<div class="rw-cel-howto"><strong>Como e onde equipar:</strong> ' + esc(ev.howto || 'Clica em ★ Recompensas no topo do Hub ou no Pódio.') + '</div>' +
      '<div class="rw-cel-actions">' +
        '<button id="rw-cel-close" type="button" class="btn btn-outline btn-sm">Continuar</button>' +
        '<button id="rw-cel-open" type="button" class="btn btn-outline btn-sm" data-tab="' + esc(ev.defaultTab || 'profile') + '">Ver em Recompensas</button>' +
        (quickJson ? ('<button id="rw-cel-equip" type="button" class="btn btn-primary btn-sm" data-patch="' + quickJson + '" data-tab="' + esc(ev.defaultTab || 'profile') + '">' + esc(equipLabel) + '</button>') : '') +
      '</div>';

    wrap.classList.remove('hidden');
    launchConfetti(ev.kind || 'milestone');
    if (!skipFanfare && window.PortalFocusAudio && typeof window.PortalFocusAudio.playUnlockFanfare === 'function') {
      window.PortalFocusAudio.playUnlockFanfare(ev.kind || 'milestone');
    }
  }

  function showNextCelebration() {
    if (celebrationActive || celebrationQueue.length === 0) return;
    celebrationActive = true;
    const ev = celebrationQueue.shift();
    if (ev.cutscene || ev.kind === 'secret') {
      playSolsRngCutscene(ev, function () {
        presentCelebrationCard(ev, true);
      });
    } else {
      presentCelebrationCard(ev, false);
    }
  }

  function dismissCelebration() {
    const wrap = document.getElementById('rw-celebrate-backdrop');
    if (wrap) wrap.classList.add('hidden');
    if (confettiRaf) { cancelAnimationFrame(confettiRaf); confettiRaf = null; }
    celebrationActive = false;
    if (celebrationQueue.length > 0) setTimeout(showNextCelebration, 260);
  }

  function enqueueCelebration(ev) {
    celebrationQueue.push(ev);
    showNextCelebration();
  }

  /* ==================== 6. MOTOR DE TÍTULOS SECRETOS ==================== */

  function unlockSecret(secretId, reasonText) {
    const meta = TITLES.find(function (t) { return t.id === secretId && t.cat === 'secret'; });
    if (!meta) return false;
    const list = getSecretUnlocks();
    if (list.includes(secretId)) return false;

    list.push(secretId);
    writeJsonLS(SECRETS_KEY, list);

    const cel = getCelebratedState();
    if (!Array.isArray(cel.secrets)) cel.secrets = [];
    if (!cel.secrets.includes(secretId)) cel.secrets.push(secretId);
    saveCelebratedState(cel);
    saveMyCosmeticsToCloud(readPrefs());

    const is67 = secretId === 'sec_stor67';
    enqueueCelebration({
      kind: is67 ? 'aura67' : 'secret',
      cutscene: true,
      kicker: is67 ? '⚡ EASTER EGG DO STOR 67!' : '🕵️ OH! TÍTULO SECRETO DESCOBERTO!',
      icon: is67 ? '✨' : '🔮',
      title: '"' + meta.label + '"',
      subtitle: reasonText || meta.hint || 'Descobriste uma conquista secreta do LTDIA Hub!',
      loot: ['Título Secreto Permanente: ' + meta.label + ' (visível para toda a turma no Pódio e no Chat!)'],
      howto: 'Clica em "⚡ Equipar Agora" ou vai a ★ Recompensas → Perfil & Estilo → Títulos Secretos para o mostrares à turma!',
      defaultTab: 'profile',
      quickEquip: { userTitle: secretId },
      equipLabel: '⚡ Equipar Título Agora',
    });
    return true;
  }

  function checkTimeOfDaySecrets() {
    const h = new Date().getHours();
    const m = new Date().getMinutes();
    if (h >= 6 && (h < 8 || (h === 8 && m <= 30))) {
      unlockSecret('sec_manha', 'Abriste o LTDIA Hub de manhã cedo (' + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ')!');
    }
  }

  function checkNightOwlSecret() {
    const h = new Date().getHours();
    if (h >= 1 && h < 5) unlockSecret('sec_noturno', 'Estudaste de madrugada entre as 01:00 e as 05:00!');
  }

  function trackCourseVisit(courseId) {
    if (!courseId) return;
    sessionCoursesVisited.add(String(courseId).toLowerCase());
    if (['mat', 'prog', 'fad', 'tot', 'aptt'].every(function (c) { return sessionCoursesVisited.has(c); })) {
      unlockSecret('sec_dora', 'Visitaste todas as 5 cadeiras do 1.º semestre na mesma sessão!');
    }
  }

  function trackGuideFocusComplete(focusMinutes) {
    checkNightOwlSecret();
    if (Number(focusMinutes) >= 50) {
      unlockSecret('sec_gemini', 'Concluíste um bloco de foco contínuo de ' + focusMinutes + ' minutos no Ultimate Guia!');
    }
  }

  function trackGuide100(guideId) {
    checkNightOwlSecret();
    if (guideId && guideId !== 'template' && guideId !== '_template') {
      unlockSecret('sec_maratonista', 'Concluíste um Ultimate Guia a 100% (+5 pts no Pódio)!');
    }
  }

  function trackSimulatorAttempt(info) {
    if (!info || typeof info !== 'object') return;
    checkNightOwlSecret();
    const stats = readJsonLS(STATS_KEY, { simCounts: {}, fadSims: [], progQs: 0 });
    const sid = String(info.simId || info.storageKey || 'sim');
    const course = String(info.courseId || '').toLowerCase();
    const pct = Number(info.pct);
    const totalQ = Number(info.totalQuestions) || 0;
    const durationSec = Number(info.durationSec) || 0;

    stats.simCounts[sid] = (Number(stats.simCounts[sid]) || 0) + 1;
    if (course === 'fad' && !stats.fadSims.includes(sid)) stats.fadSims.push(sid);
    if (course === 'prog' && totalQ > 0) stats.progQs = (Number(stats.progQs) || 0) + totalQ;
    writeJsonLS(STATS_KEY, stats);

    if (Number.isFinite(pct) && pct >= 100 && totalQ >= 15) unlockSecret('sec_teve20', 'Tiraste 100% (20/20) num simulador com ' + totalQ + ' perguntas!');
    if (Number.isFinite(pct) && pct >= 90 && durationSec > 0 && durationSec <= 180) unlockSecret('sec_ic19', 'Fechaste um simulador com ' + Math.round(pct) + '% em menos de 3 minutos!');
    if (stats.simCounts[sid] >= 4) unlockSecret('sec_confirmei4', 'Concluíste o mesmo simulador 4 vezes — confirmado e reconfirmado!');
    if (stats.fadSims.length >= 3) unlockSecret('sec_anomalias', 'Concluíste ' + stats.fadSims.length + ' simuladores diferentes de F.A.D!');
    if (stats.progQs >= 100) unlockSecret('sec_range1000', 'Acumulaste ' + stats.progQs + ' perguntas respondidas em simuladores de PROG!');
  }

  /* ==================== 7. MOTOR DE CORES & TEMAS (PRESERVA DEFINIÇÕES!) ==================== */

  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    if (!/^[0-9a-f]{6}$/i.test(clean)) return { r: 10, g: 14, b: 24 };
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }

  function rgbToHex(r, g, b) {
    const clamp = function (v) { return Math.max(0, Math.min(255, Math.round(v))); };
    return '#' + [clamp(r), clamp(g), clamp(b)].map(function (c) { return c.toString(16).padStart(2, '0'); }).join('');
  }

  function mixHex(hexA, hexB, weightB) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const w = Math.max(0, Math.min(1, weightB));
    return rgbToHex(a.r * (1 - w) + b.r * w, a.g * (1 - w) + b.g * w, a.b * (1 - w) + b.b * w);
  }

  function relativeLuminance(hex) {
    const rgb = hexToRgb(hex);
    const lin = function (c) {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
  }

  function computeCustomPalette(ctRaw) {
    const ct = Object.assign({}, DEFAULT_CUSTOM_THEME, ctRaw || {});
    const bgBase = /^#[0-9a-f]{6}$/i.test(ct.bgBase) ? ct.bgBase : '#000000';
    const accent = /^#[0-9a-f]{6}$/i.test(ct.accent) ? ct.accent : '#1fa1db';
    const stepPct = Math.max(4, Math.min(24, Number(ct.surfaceStep) || 12)) / 100;
    const isLight = relativeLuminance(bgBase) > 0.38;
    const targetMix = isLight ? '#000000' : '#ffffff';
    const bgSurface = isLight ? mixHex(bgBase, '#ffffff', 0.65) : mixHex(bgBase, '#ffffff', stepPct * 0.62);
    const bgSurfaceAlt = isLight ? mixHex(bgBase, '#000000', stepPct * 0.45) : mixHex(bgBase, '#ffffff', stepPct * 0.95);
    const bgHover = isLight ? mixHex(bgBase, '#000000', stepPct * 0.75) : mixHex(bgBase, '#ffffff', stepPct * 1.25);
    const sidebarBase = isLight ? mixHex(bgBase, '#000000', 0.04) : mixHex(bgBase, '#000000', 0.35);
    const textPrimary = isLight ? '#141923' : '#f3f6fc';
    const textSecondary = isLight ? '#334155' : '#c6cfdf';
    const textMuted = isLight ? '#5a687d' : '#8b96ad';
    const border = mixHex(bgSurface, targetMix, isLight ? 0.16 : 0.14);
    const borderStrong = mixHex(bgSurface, targetMix, isLight ? 0.28 : 0.26);
    const onAccent = (1.05 / (relativeLuminance(accent) + 0.05)) >= 4.5 ? '#ffffff' : '#0b0e17';
    const accentText = isLight ? mixHex(accent, '#000000', 0.18) : mixHex(accent, '#ffffff', 0.24);
    return {
      ct: ct, bgBase: bgBase, accent: accent, isLight: isLight, bgSurface: bgSurface, bgSurfaceAlt: bgSurfaceAlt,
      bgHover: bgHover, sidebarBase: sidebarBase, textPrimary: textPrimary, textSecondary: textSecondary,
      textMuted: textMuted, border: border, borderStrong: borderStrong, onAccent: onAccent, accentText: accentText,
    };
  }

  function clearCustomThemeVars(root, clearAccent) {
    const vars = [
      '--bg-base', '--bg-surface', '--bg-surface-alt', '--bg-hover', '--sidebar-base',
      '--text-primary', '--text-secondary', '--text-muted', '--border-color', '--border-strong',
      '--custom-glow-pct',
      '--bg', '--surface', '--surface-alt', '--hover', '--text', '--text-2', '--muted', '--border',
    ];
    if (clearAccent) vars.push('--accent', '--on-accent', '--accent-text', '--accent-soft');
    vars.forEach(function (v) { root.style.removeProperty(v); });
    root.removeAttribute('data-custom-style');
    root.removeAttribute('data-custom-glow');
    root.removeAttribute('data-rewards-custom-active');
  }

  function applyCustomTheme(root, ctRaw) {
    const p = computeCustomPalette(ctRaw);
    root.classList.toggle('dark-mode', !p.isLight);
    root.style.setProperty('--bg-base', p.bgBase);
    root.style.setProperty('--bg-surface', p.bgSurface);
    root.style.setProperty('--bg-surface-alt', p.bgSurfaceAlt);
    root.style.setProperty('--bg-hover', p.bgHover);
    root.style.setProperty('--sidebar-base', p.sidebarBase);
    root.style.setProperty('--text-primary', p.textPrimary);
    root.style.setProperty('--text-secondary', p.textSecondary);
    root.style.setProperty('--text-muted', p.textMuted);
    root.style.setProperty('--border-color', p.border);
    root.style.setProperty('--border-strong', p.borderStrong);
    root.style.setProperty('--accent', p.accent);
    root.style.setProperty('--on-accent', p.onAccent);
    root.style.setProperty('--accent-text', p.accentText);
    root.style.setProperty('--accent-soft', 'color-mix(in srgb, ' + p.accent + ' 16%, transparent)');

    root.style.setProperty('--bg', p.bgBase);
    root.style.setProperty('--surface', p.bgSurface);
    root.style.setProperty('--surface-alt', p.bgSurfaceAlt);
    root.style.setProperty('--hover', p.bgHover);
    root.style.setProperty('--text', p.textPrimary);
    root.style.setProperty('--text-2', p.textSecondary);
    root.style.setProperty('--muted', p.textMuted);
    root.style.setProperty('--border', p.border);

    if (p.ct.radius && ['sharp', 'normal', 'round'].includes(p.ct.radius)) {
      root.setAttribute('data-radius', p.ct.radius);
    }

    const styleMode = hasFullCustomStudio() ? (p.ct.surfaceStyle || 'flat') : 'flat';
    if (styleMode !== 'flat') root.setAttribute('data-custom-style', styleMode);
    else root.removeAttribute('data-custom-style');

    const glow = hasFullCustomStudio() ? Math.max(0, Math.min(40, Number(p.ct.ambientGlow) || 0)) : 0;
    if (glow > 0) {
      root.setAttribute('data-custom-glow', 'on');
      root.style.setProperty('--custom-glow-pct', glow + '%');
    } else {
      root.removeAttribute('data-custom-glow');
      root.style.removeProperty('--custom-glow-pct');
    }
  }

  function restorePrefsAccentIfNeeded(root, prefs) {
    if (!prefs) return;
    if (prefs.accent === 'custom' && /^#[0-9a-f]{6}$/i.test(prefs.customAccent || '')) {
      const hex = prefs.customAccent;
      const onAcc = (1.05 / (relativeLuminance(hex) + 0.05)) >= 4.5 ? '#ffffff' : '#0b0e17';
      root.setAttribute('data-accent', 'custom');
      root.style.setProperty('--accent', hex);
      root.style.setProperty('--on-accent', onAcc);
      root.style.removeProperty('--accent-text');
      root.style.removeProperty('--accent-soft');
    } else {
      root.style.removeProperty('--accent');
      root.style.removeProperty('--on-accent');
      root.style.removeProperty('--accent-text');
      root.style.removeProperty('--accent-soft');
    }
  }

  function applyIdentityCosmetics(prefs) {
    const frameObj = AVATAR_FRAMES.find(function (f) { return f.id === (prefs.avatarFrame || 'none'); }) || AVATAR_FRAMES[0];
    const titleObj = TITLES.find(function (t) { return t.id === (prefs.userTitle || 'none'); }) || TITLES[0];
    const effectObj = NAME_EFFECTS.find(function (e) { return e.id === (prefs.nameEffect || 'none'); }) || NAME_EFFECTS[0];
    const allFrameClasses = AVATAR_FRAMES.map(function (f) { return f.cls; }).filter(Boolean).concat(['rw-frame-legend']);
    const allEffectClasses = NAME_EFFECTS.map(function (e) { return e.cls; }).filter(Boolean);

    const avatarEls = document.querySelectorAll('#hub-user-avatar, #sidebar-user-avatar, .hub-user-chip .profile-avatar-box, .sidebar-profile .profile-avatar-box');
    avatarEls.forEach(function (el) {
      allFrameClasses.forEach(function (c) { el.classList.remove(c); });
      if (frameObj.cls) el.classList.add(frameObj.cls);
    });

    const nameEls = document.querySelectorAll('#sidebar-user-name, #hub-user-name');
    nameEls.forEach(function (el) {
      allEffectClasses.forEach(function (c) { el.classList.remove(c); });
      if (effectObj.cls) el.classList.add(effectObj.cls);
    });

    document.querySelectorAll('.rw-live-title-slot').forEach(function (n) { n.remove(); });
    if (titleObj.id !== 'none') {
      const catCls = titleObj.cat === 'secret' ? ' is-secret' : (titleObj.cat === 'podium' ? ' is-podium' : '');
      const icon = titleObj.cat === 'secret' ? '✦ ' : '';
      const sidebarMeta = document.querySelector('#sidebar-user-handle') || document.querySelector('#sidebar-user-name');
      if (sidebarMeta && sidebarMeta.parentElement) {
        const sbBadge = document.createElement('span');
        sbBadge.className = 'rw-title-badge rw-live-title-slot' + catCls;
        sbBadge.textContent = icon + titleObj.label;
        sidebarMeta.parentElement.appendChild(sbBadge);
      }
      const hubName = document.querySelector('#hub-user-name');
      if (hubName) {
        const hubBadge = document.createElement('span');
        hubBadge.className = 'rw-title-badge rw-live-title-slot is-compact' + catCls;
        hubBadge.textContent = icon + titleObj.label;
        hubBadge.style.marginLeft = '0.35rem';
        hubBadge.style.marginTop = '0';
        hubName.insertAdjacentElement('afterend', hubBadge);
      }
    }
  }

  function applyActiveRewards(prefsInput) {
    const prefs = prefsInput || readPrefs();
    const root = document.documentElement;
    const rt = prefs.rewardTheme || 'none';
    const wasCustom = root.getAttribute('data-rewards-custom-active') === '1';

    clearCustomThemeVars(root, wasCustom);
    if (rt && rt !== 'none') {
      const meta = REWARD_THEMES.find(function (t) { return t.id === rt; });
      if (meta && rt === 'custom') {
        root.setAttribute('data-reward-theme', 'custom');
        root.setAttribute('data-rewards-custom-active', '1');
        applyCustomTheme(root, prefs.customTheme);
      } else if (meta) {
        root.setAttribute('data-reward-theme', rt);
        root.style.removeProperty('--accent');
        root.style.removeProperty('--on-accent');
        root.style.removeProperty('--accent-text');
        root.style.removeProperty('--accent-soft');
        if (typeof meta.isDark === 'boolean') root.classList.toggle('dark-mode', meta.isDark);
      } else {
        root.removeAttribute('data-reward-theme');
        restorePrefsAccentIfNeeded(root, prefs);
      }
    } else {
      root.removeAttribute('data-reward-theme');
      if (wasCustom || prefs.accent === 'custom') restorePrefsAccentIfNeeded(root, prefs);
    }

    applyIdentityCosmetics(prefs);
  }

  function reconcileEquippedPrefs() {
    const prefs = readPrefs();
    const patch = {};
    let changed = false;

    const rt = REWARD_THEMES.find(function (t) { return t.id === (prefs.rewardTheme || 'none'); });
    if (rt && rt.id !== 'none' && !isRuleUnlocked(rt.unlock, rt.id)) { patch.rewardTheme = 'none'; changed = true; }

    const fr = AVATAR_FRAMES.find(function (f) { return f.id === (prefs.avatarFrame || 'none'); });
    if (fr && fr.id !== 'none' && !isRuleUnlocked(fr.unlock, fr.id)) { patch.avatarFrame = 'none'; changed = true; }

    const ne = NAME_EFFECTS.find(function (e) { return e.id === (prefs.nameEffect || 'none'); });
    if (ne && ne.id !== 'none' && !isRuleUnlocked(ne.unlock, ne.id)) { patch.nameEffect = 'none'; changed = true; }

    const ti = TITLES.find(function (t) { return t.id === (prefs.userTitle || 'none'); });
    if (ti && ti.id !== 'none' && !isRuleUnlocked(ti.unlock, ti.id)) { patch.userTitle = 'none'; changed = true; }

    if (window.PortalFocusAudio) {
      const bell = window.PortalFocusAudio.BELLS.find(function (b) { return b.id === (prefs.pomoSound || 'soft'); });
      if (bell && !isRuleUnlocked(bell.unlock, bell.id)) { patch.pomoSound = 'soft'; changed = true; }
      const amb = window.PortalFocusAudio.AMBIENTS.find(function (a) { return a.id === (prefs.pomoAmbient || 'off'); });
      if (amb && !isRuleUnlocked(amb.unlock, amb.id)) { patch.pomoAmbient = 'off'; changed = true; }
    }

    if (changed) writePrefsPatch(patch);
    else applyActiveRewards(prefs);
  }

  /* ==================== 8. SINCRONIZAÇÃO COM O PÓDIO + DETEÇÃO DE NOVOS MARCOS ==================== */

  function checkMilestoneAndPodiumCelebrations(newPts, newRank) {
    const cel = getCelebratedState();
    const reached = MILESTONES.filter(function (m) { return newPts >= m.pts; });
    const highestPts = reached.length ? reached[reached.length - 1].pts : 0;

    if (!cel.seeded) {
      cel.seeded = true;
      cel.maxMilestone = highestPts;
      cel.bestRank = (newRank && newRank >= 1 && newRank <= 3) ? newRank : 999;
      saveCelebratedState(cel);
      return;
    }

    const newlyUnlocked = MILESTONES.filter(function (m) {
      return newPts >= m.pts && m.pts > (Number(cel.maxMilestone) || 0);
    });
    if (newlyUnlocked.length > 0) {
      cel.maxMilestone = highestPts;
      saveCelebratedState(cel);
      newlyUnlocked.forEach(function (m) {
        enqueueCelebration({
          kind: m.aura67 ? 'aura67' : 'milestone',
          kicker: m.aura67 ? '✨ MARCO LENDÁRIO 67 PTS!' : ('🎉 YES! MARCO ' + m.pts + ' PTS DESBLOQUEADO!'),
          icon: m.icon || '🏆',
          title: 'Marco "' + m.label + '" (' + m.pts + ' pts)',
          subtitle: 'Chegaste aos ' + newPts + ' pontos permanentes no Pódio — estes perks ficam contigo PARA SEMPRE!',
          loot: m.loot,
          howto: m.howto,
          defaultTab: m.defaultTab || 'profile',
          quickEquip: m.quickEquip || null,
          equipLabel: '⚡ Equipar Novidades',
        });
      });
    }

    const prevRank = Number(cel.bestRank) || 999;
    if (newRank && newRank >= 1 && newRank <= 3 && newRank < prevRank) {
      cel.bestRank = newRank;
      saveCelebratedState(cel);
      const rInfo = newRank === 1
        ? { ic: '🥇', t: '1.º Lugar no Pódio!', loot: ['Moldura Ouro Campeão (animada)', 'Acesso Total a todos os 8 Temas Exclusivos, Sons e Estúdio Custom v2', 'Títulos exclusivos do 1.º Lugar'], eq: { avatarFrame: 'gold', userTitle: 'top1' } }
        : (newRank === 2
          ? { ic: '🥈', t: 'Subiste ao 2.º Lugar!', loot: ['Moldura Prata Pódio', 'Estúdio Custom Base + Temas até 80 pts', 'Título exclusivo Vice-Líder'], eq: { avatarFrame: 'silver', userTitle: 'top2' } }
          : { ic: '🥉', t: 'Entraste no Top 3 do Pódio!', loot: ['Moldura Bronze Pódio', 'Acesso antecipado a Temas e Sons até 35 pts', 'Título exclusivo 3.º Lugar'], eq: { avatarFrame: 'bronze', userTitle: 'top3' } });
      enqueueCelebration({
        kind: 'podium',
        kicker: '🏆 SUBISTE NO PÓDIO DA TURMA!',
        icon: rInfo.ic,
        title: rInfo.t,
        subtitle: 'Enquanto mantiveres este lugar, toda a turma vê os teus perks exclusivos no Pódio e no Chat!',
        loot: rInfo.loot,
        howto: 'Clica em "⚡ Equipar Agora" ou vai a ★ Recompensas → Perfil & Estilo para equipares a moldura e o título do Pódio.',
        defaultTab: 'profile',
        quickEquip: rInfo.eq,
        equipLabel: '⚡ Equipar Perk do Pódio',
      });
    }
  }

  function syncFromLeaderboard(board, currentProfile) {
    if (!board || !Array.isArray(board.overall) || !currentProfile) return standing;
    currentProfileObj = currentProfile;
    if (currentProfile.id) currentUserId = currentProfile.id;

    const myName = normKey(currentProfile.display_name);
    const myUser = normKey(currentProfile.username);
    const idx = board.overall.findIndex(function (r) {
      return (myName && r.key === myName) || (myUser && normKey(r.username) === myUser);
    });
    if (idx >= 0) {
      const row = board.overall[idx];
      standing = {
        rank: row.totalPoints > 0 ? (idx + 1) : null,
        points: Number(row.totalPoints) || 0,
        updatedAt: Date.now(),
      };
    } else {
      standing = { rank: null, points: 0, updatedAt: Date.now() };
    }
    writeJsonLS(STANDING_CACHE_KEY, standing);
    reconcileEquippedPrefs();
    updateLocalSelfInPublicMap(readPrefs());
    checkMilestoneAndPodiumCelebrations(standing.points, standing.rank);
    return standing;
  }

  function initForUser(user, profile) {
    if (user && user.id) currentUserId = user.id;
    if (profile) currentProfileObj = profile;
    updateLocalSelfInPublicMap(readPrefs());
    fetchPublicCosmetics(true);
    applyActiveRewards(readPrefs());
    setTimeout(checkTimeOfDaySecrets, 1200);
  }

  /* ==================== 9. CÓDIGOS DE TEMA CUSTOM ==================== */

  function encodeThemeCode(ct) {
    const clean = {
      b: ct.bgBase || '#000000',
      s: Number(ct.surfaceStep) || 12,
      a: ct.accent || '#1fa1db',
      m: ct.surfaceStyle || 'flat',
      g: Number(ct.ambientGlow) || 0,
      r: ct.radius || 'normal',
    };
    return 'LTDIA-T1-' + btoa(JSON.stringify(clean));
  }

  function decodeThemeCode(code) {
    const raw = String(code || '').trim();
    if (!raw.startsWith('LTDIA-T1-')) throw new Error('Código inválido (deve começar por LTDIA-T1-).');
    const obj = JSON.parse(atob(raw.slice(9)));
    if (!/^#[0-9a-f]{6}$/i.test(obj.b || '') || !/^#[0-9a-f]{6}$/i.test(obj.a || '')) {
      throw new Error('Cores hexadecimais inválidas no código.');
    }
    const allowedStyles = ['flat', 'neon', 'glass', 'contrast'];
    const allowedRadius = ['sharp', 'normal', 'round'];
    return {
      bgBase: obj.b,
      surfaceStep: Math.max(4, Math.min(24, Number(obj.s) || 12)),
      accent: obj.a,
      surfaceStyle: allowedStyles.includes(obj.m) ? obj.m : 'flat',
      ambientGlow: Math.max(0, Math.min(40, Number(obj.g) || 0)),
      radius: allowedRadius.includes(obj.r) ? obj.r : 'normal',
    };
  }

  /* ==================== 10. MODAL DE RECOMPENSAS v5.4.2 (ÍNDICE EXTERNO + STICKY PREVIEW) ==================== */

  function getUserAvatarSnippet() {
    const srcAv = document.querySelector('#sidebar-user-avatar, #hub-user-avatar');
    const imgEl = srcAv ? srcAv.querySelector('img') : null;
    const bgCss = srcAv && srcAv.style && srcAv.style.background ? srcAv.style.background : 'var(--accent,#2563eb)';
    const inner = imgEl && imgEl.src ? ('<img src="' + esc(imgEl.src) + '" alt="">') : esc((srcAv && srcAv.textContent && srcAv.textContent.trim()) || '🎓');
    const nameEl = document.querySelector('#sidebar-user-name, #hub-user-name');
    const nameTxt = (currentProfileObj && currentProfileObj.display_name) || (nameEl && nameEl.textContent) || 'Estudante';
    return { bgCss: bgCss, inner: inner, nameTxt: nameTxt };
  }

  function renderSideIndex(items) {
    const nav = document.getElementById('rw-side-index');
    if (!nav) return;
    if (!items || !items.length) {
      nav.classList.add('is-empty');
      nav.innerHTML = '';
      return;
    }
    nav.classList.remove('is-empty');
    nav.innerHTML =
      '<div class="rw-side-title">Índice</div>' +
      items.map(function (it, idx) {
        const colStyle = it.color ? (' style="--idx-c:' + esc(it.color) + ';"') : '';
        const glitchCls = it.glitch ? ' is-secret-glitch' : '';
        return '<button type="button" class="rw-idx-btn' + (idx === 0 ? ' is-active' : '') + glitchCls + '" data-rw-jump="' + esc(it.id) + '"' + colStyle + '>' +
          '<span class="rw-idx-left">' +
            '<span class="rw-idx-dot" aria-hidden="true"></span>' +
            '<span class="rw-idx-label" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(it.label) + '</span>' +
          '</span>' +
          (it.count != null ? ('<span class="rw-idx-count">' + esc(it.count) + '</span>') : '') +
        '</button>';
      }).join('');
  }

  function updateSideIndexScrollSpy() {
    const body = document.getElementById('rw-body');
    const nav = document.getElementById('rw-side-index');
    if (!body || !nav || nav.classList.contains('is-empty')) return;
    const btns = Array.from(nav.querySelectorAll('[data-rw-jump]'));
    if (!btns.length) return;
    const bodyRect = body.getBoundingClientRect();
    let activeId = btns[0].getAttribute('data-rw-jump');
    for (let i = 0; i < btns.length; i++) {
      const id = btns[i].getAttribute('data-rw-jump');
      const sec = document.getElementById(id);
      if (!sec) continue;
      const topRel = sec.getBoundingClientRect().top - bodyRect.top;
      if (topRel <= 125) activeId = id;
    }
    btns.forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-rw-jump') === activeId);
    });
  }

  function jumpToSectionInModal(secId) {
    const body = document.getElementById('rw-body');
    const sec = document.getElementById(secId);
    if (!body || !sec) return;
    const sticky = body.querySelector('.rw-live-card-preview');
    const offset = sticky ? (sticky.offsetHeight + 14) : 8;
    const targetTop = Math.max(0, sec.offsetTop - offset);
    body.scrollTo({ top: targetTop, behavior: 'smooth' });
  }

  function ensureModalDom() {
    if (modalMounted) return;
    modalMounted = true;
    const div = document.createElement('div');
    div.id = 'rewards-studio-modal';
    div.className = 'rw-modal-backdrop hidden';
    div.setAttribute('role', 'dialog');
    div.setAttribute('aria-modal', 'true');
    div.setAttribute('aria-labelledby', 'rw-modal-title');
    div.innerHTML =
      '<div class="rw-modal-shell">' +
        '<nav id="rw-side-index" class="rw-side-index" aria-label="Índice de secções"></nav>' +
        '<div class="rw-modal-card">' +
          '<div class="rw-head">' +
            '<div>' +
              '<h2 id="rw-modal-title" style="margin:0;font-size:1.18rem;font-weight:800;">Recompensas da Turma & Estúdio de Tema</h2>' +
              '<div style="font-size:0.8rem;color:var(--text-muted,#8f98b8);margin-top:0.15rem;">Molduras, títulos e efeitos públicos no Pódio, Chat e Pista · Marcos 10 / 20 / 35 / 50 / 67 / 80 / 100 pts.</div>' +
            '</div>' +
            '<button id="rw-close" type="button" class="btn btn-outline btn-sm">Fechar ✕</button>' +
          '</div>' +
          '<div id="rw-tabs" class="rw-tabs">' +
            '<button type="button" class="rw-tab is-active" data-rw-tab="progress">Progresso</button>' +
            '<button type="button" class="rw-tab" data-rw-tab="themes">Temas</button>' +
            '<button type="button" class="rw-tab" data-rw-tab="profile">Perfil & Estilo</button>' +
            '<button type="button" class="rw-tab" data-rw-tab="audio">Sons</button>' +
            '<button type="button" class="rw-tab" data-rw-tab="studio">Estúdio Custom</button>' +
          '</div>' +
          '<div id="rw-body" class="rw-body"></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(div);

    const bodyEl = div.querySelector('#rw-body');
    if (bodyEl) {
      bodyEl.addEventListener('scroll', updateSideIndexScrollSpy, { passive: true });
    }

    div.addEventListener('click', function (e) {
      if (e.target === div || e.target.classList.contains('rw-modal-shell') || e.target.closest('#rw-close')) {
        div.classList.add('hidden');
        if (window.PortalFocusAudio) window.PortalFocusAudio.stopAmbient();
        return;
      }
      const jumpBtn = e.target.closest('[data-rw-jump]');
      if (jumpBtn) {
        jumpToSectionInModal(jumpBtn.getAttribute('data-rw-jump'));
        return;
      }
      const lootJump = e.target.closest('[data-loot-tab]');
      if (lootJump && !lootJump.disabled) {
        const tgtTab = lootJump.getAttribute('data-loot-tab');
        const tgtSec = lootJump.getAttribute('data-loot-sec');
        if (tgtTab) {
          activeModalTab = tgtTab;
          if (activeModalTab === 'studio') {
            draftCustomTheme = Object.assign({}, DEFAULT_CUSTOM_THEME, readPrefs().customTheme || {});
          }
          renderRewardsModal();
          if (tgtSec) setTimeout(function () { jumpToSectionInModal(tgtSec); }, 40);
        }
        return;
      }
      const tabBtn = e.target.closest('[data-rw-tab]');
      if (tabBtn) {
        const nextTab = tabBtn.getAttribute('data-rw-tab');
        if (activeModalTab === 'audio' && nextTab !== 'audio' && window.PortalFocusAudio) {
          window.PortalFocusAudio.stopAmbient();
        }
        activeModalTab = nextTab;
        if (activeModalTab === 'studio') {
          draftCustomTheme = Object.assign({}, DEFAULT_CUSTOM_THEME, readPrefs().customTheme || {});
        }
        renderRewardsModal();
        const b = document.getElementById('rw-body');
        if (b) b.scrollTop = 0;
        return;
      }

      // Preservar posição do scroll em Perfil & Estilo / Temas / Sons ao equipar!
      const bScroll = document.getElementById('rw-body');
      const prevTop = bScroll ? bScroll.scrollTop : 0;

      if (e.target.closest('#rw-unequip-theme')) {
        writePrefsPatch({ rewardTheme: 'none' });
        renderRewardsModal();
        if (bScroll) bScroll.scrollTop = prevTop;
        return;
      }
      const eqTheme = e.target.closest('[data-equip-theme]');
      if (eqTheme && !eqTheme.disabled) {
        const targetId = eqTheme.getAttribute('data-equip-theme');
        const curT = readPrefs().rewardTheme || 'none';
        const nextT = (targetId !== 'none' && curT === targetId) ? 'none' : targetId;
        writePrefsPatch({ rewardTheme: nextT });
        renderRewardsModal();
        if (bScroll) bScroll.scrollTop = prevTop;
        return;
      }
      const eqFrame = e.target.closest('[data-equip-frame]');
      if (eqFrame && !eqFrame.disabled) {
        const targetF = eqFrame.getAttribute('data-equip-frame');
        const curF = readPrefs().avatarFrame || 'none';
        const nextF = (targetF !== 'none' && curF === targetF) ? 'none' : targetF;
        writePrefsPatch({ avatarFrame: nextF });
        renderRewardsModal();
        if (bScroll) bScroll.scrollTop = prevTop;
        return;
      }
      const eqEffect = e.target.closest('[data-equip-effect]');
      if (eqEffect && !eqEffect.disabled) {
        const targetE = eqEffect.getAttribute('data-equip-effect');
        const curE = readPrefs().nameEffect || 'none';
        const nextE = (targetE !== 'none' && curE === targetE) ? 'none' : targetE;
        writePrefsPatch({ nameEffect: nextE });
        renderRewardsModal();
        if (bScroll) bScroll.scrollTop = prevTop;
        return;
      }
      const eqTitle = e.target.closest('[data-equip-title]');
      if (eqTitle && !eqTitle.disabled) {
        const targetTi = eqTitle.getAttribute('data-equip-title');
        const curTi = readPrefs().userTitle || 'none';
        const nextTi = (targetTi !== 'none' && curTi === targetTi) ? 'none' : targetTi;
        writePrefsPatch({ userTitle: nextTi });
        renderRewardsModal();
        if (bScroll) bScroll.scrollTop = prevTop;
        return;
      }
      const prevAmb = e.target.closest('[data-preview-amb]');
      if (prevAmb && window.PortalFocusAudio) {
        const aid = prevAmb.getAttribute('data-preview-amb');
        const playingSame = window.PortalFocusAudio.isPlaying() && window.PortalFocusAudio.getCurrentAmbient() === aid;
        if (playingSame) window.PortalFocusAudio.stopAmbient();
        else window.PortalFocusAudio.startAmbient(aid, Number(readPrefs().pomoVolume) || 0.35);
        renderRewardsModal();
        if (bScroll) bScroll.scrollTop = prevTop;
        return;
      }
      const eqBell = e.target.closest('[data-equip-bell]');
      if (eqBell && !eqBell.disabled) {
        const bid = eqBell.getAttribute('data-equip-bell');
        writePrefsPatch({ pomoSound: bid });
        if (window.PortalFocusAudio) window.PortalFocusAudio.playBell(bid, 0.5);
        renderRewardsModal();
        if (bScroll) bScroll.scrollTop = prevTop;
        return;
      }
      const testBell = e.target.closest('[data-test-bell]');
      if (testBell && window.PortalFocusAudio) {
        window.PortalFocusAudio.playBell(testBell.getAttribute('data-test-bell'), 0.5);
        return;
      }
      const eqAmb = e.target.closest('[data-equip-amb]');
      if (eqAmb && !eqAmb.disabled) {
        const aid = eqAmb.getAttribute('data-equip-amb');
        writePrefsPatch({ pomoAmbient: aid });
        if (window.PortalFocusAudio) {
          if (aid === 'off') window.PortalFocusAudio.stopAmbient();
          else window.PortalFocusAudio.startAmbient(aid, Number(readPrefs().pomoVolume) || 0.35);
        }
        renderRewardsModal();
        if (bScroll) bScroll.scrollTop = prevTop;
        return;
      }
      if (e.target.closest('#rw-stop-preview') && window.PortalFocusAudio) {
        window.PortalFocusAudio.stopAmbient();
        renderRewardsModal();
        if (bScroll) bScroll.scrollTop = prevTop;
        return;
      }
      if (e.target.closest('#rw-test-cel-ms')) {
        const m67 = MILESTONES.find(function (m) { return m.pts === 67; }) || MILESTONES[0];
        enqueueCelebration({
          kind: 'aura67',
          kicker: '✨ TESTE DE CELEBRAÇÃO · MARCO 67 PTS!',
          icon: m67.icon,
          title: 'Marco "' + m67.label + '" (67 pts)',
          subtitle: 'É assim que a turma sente o full dopamine ao desbloquear um novo marco permanente!',
          loot: m67.loot,
          howto: m67.howto,
          defaultTab: 'profile',
          quickEquip: null,
        });
        return;
      }
      if (e.target.closest('#rw-test-cel-sec')) {
        enqueueCelebration({
          kind: 'secret',
          kicker: '🕵️ TESTE · OH! TÍTULO SECRETO DESCOBERTO!',
          icon: '🔮',
          title: '"200 km/h na IC19"',
          subtitle: 'Pré-visualização da animação secreta que dispara quando um colega cumpre uma conquista oculta!',
          loot: ['Título Secreto Permanente (visível no Pódio e no Chat)'],
          howto: 'Basta clicar em "⚡ Equipar Agora" ou ir a ★ Recompensas → Perfil & Estilo → Títulos Secretos.',
          defaultTab: 'profile',
          quickEquip: null,
        });
        return;
      }

      const bgPreset = e.target.closest('[data-ct-bg]');
      if (bgPreset && draftCustomTheme) {
        draftCustomTheme.bgBase = bgPreset.getAttribute('data-ct-bg');
        renderRewardsModal();
        return;
      }
      const quickPreset = e.target.closest('[data-ct-preset]');
      if (quickPreset && draftCustomTheme) {
        const map = {
          oled: { bgBase: '#000000', surfaceStep: 10, accent: '#22d3ee', surfaceStyle: 'neon', ambientGlow: 14, radius: 'normal' },
          purple: { bgBase: '#090612', surfaceStep: 14, accent: '#a855f7', surfaceStyle: 'glass', ambientGlow: 20, radius: 'round' },
          matrix: { bgBase: '#020704', surfaceStep: 12, accent: '#22c55e', surfaceStyle: 'contrast', ambientGlow: 12, radius: 'sharp' },
          paper: { bgBase: '#f4efe6', surfaceStep: 10, accent: '#b45309', surfaceStyle: 'flat', ambientGlow: 0, radius: 'normal' },
        };
        const chosen = map[quickPreset.getAttribute('data-ct-preset')];
        if (chosen) { draftCustomTheme = Object.assign({}, draftCustomTheme, chosen); renderRewardsModal(); }
        return;
      }
      const styleBtn = e.target.closest('[data-ct-style]');
      if (styleBtn && !styleBtn.disabled && draftCustomTheme) {
        draftCustomTheme.surfaceStyle = styleBtn.getAttribute('data-ct-style');
        renderRewardsModal();
        return;
      }
      const radBtn = e.target.closest('[data-ct-radius]');
      if (radBtn && draftCustomTheme) {
        draftCustomTheme.radius = radBtn.getAttribute('data-ct-radius');
        renderRewardsModal();
        return;
      }
      if (e.target.closest('#rw-ct-apply') && draftCustomTheme) {
        writePrefsPatch({ rewardTheme: 'custom', customTheme: Object.assign({}, draftCustomTheme) });
        renderRewardsModal();
        return;
      }
      if (e.target.closest('#rw-ct-reset')) {
        draftCustomTheme = Object.assign({}, DEFAULT_CUSTOM_THEME);
        renderRewardsModal();
        return;
      }
      if (e.target.closest('#rw-export-code')) {
        const src = draftCustomTheme || Object.assign({}, DEFAULT_CUSTOM_THEME, readPrefs().customTheme || {});
        const code = encodeThemeCode(src);
        if (navigator.clipboard) navigator.clipboard.writeText(code).catch(function () {});
        const inp = document.getElementById('rw-code-input');
        if (inp) inp.value = code;
        return;
      }
      if (e.target.closest('#rw-import-code')) {
        const inp = document.getElementById('rw-code-input');
        if (!inp || !inp.value.trim()) return;
        try {
          draftCustomTheme = decodeThemeCode(inp.value);
          writePrefsPatch({ rewardTheme: 'custom', customTheme: Object.assign({}, draftCustomTheme) });
          renderRewardsModal();
        } catch (err) {
          inp.placeholder = err.message;
          inp.value = '';
        }
      }
    });

    div.addEventListener('input', function (e) {
      if (e.target.id === 'rw-vol-range') {
        const v = Number(e.target.value) / 100;
        writePrefsPatch({ pomoVolume: v });
        const lbl = document.getElementById('rw-vol-val');
        if (lbl) lbl.textContent = e.target.value + '%';
        if (window.PortalFocusAudio) window.PortalFocusAudio.setVolume(v);
        return;
      }
      if (!draftCustomTheme) return;
      if (e.target.id === 'rw-ct-bg-picker') {
        draftCustomTheme.bgBase = e.target.value;
        const lbl = document.getElementById('rw-ct-bg-hex');
        if (lbl) lbl.textContent = String(e.target.value || '').toUpperCase();
        updateStudioMiniPreview();
      } else if (e.target.id === 'rw-ct-accent-picker') {
        draftCustomTheme.accent = e.target.value;
        const lbl = document.getElementById('rw-ct-accent-hex');
        if (lbl) lbl.textContent = String(e.target.value || '').toUpperCase();
        updateStudioMiniPreview();
      } else if (e.target.id === 'rw-ct-surface-step') {
        draftCustomTheme.surfaceStep = Number(e.target.value);
        const lbl = document.getElementById('rw-ct-step-val');
        if (lbl) lbl.textContent = e.target.value + '%';
        updateStudioMiniPreview();
      } else if (e.target.id === 'rw-ct-glow') {
        draftCustomTheme.ambientGlow = Number(e.target.value);
        const lbl = document.getElementById('rw-ct-glow-val');
        if (lbl) lbl.textContent = e.target.value + '%';
        updateStudioMiniPreview();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (div.classList.contains('hidden')) return;
      if (e.key === 'Escape') {
        div.classList.add('hidden');
        if (window.PortalFocusAudio) window.PortalFocusAudio.stopAmbient();
        return;
      }
      const tag = (e.target && e.target.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '6' || e.key === '7') {
        keyBuffer67 = (keyBuffer67 + e.key).slice(-2);
        if (keyBuffer67 === '67') {
          keyBuffer67 = '';
          const newly = unlockSecret('sec_stor67', 'Stor 67: "Empenhem-se e farmem muita aura!" — desbloqueaste o Easter Egg secreto!');
          if (!newly) {
            enqueueCelebration({
              kind: 'aura67',
              cutscene: true,
              kicker: '✨ STOR 67 APROVA!',
              icon: '✨',
              title: '"Empenhem-se e farmem muita aura!"',
              subtitle: 'Já tens o título secreto "Discípulo do Stor 67" desbloqueado — equipa-o em Perfil & Estilo!',
              loot: ['Título Secreto: Discípulo do Stor 67'],
              howto: 'Vai a ★ Recompensas → Perfil & Estilo → Títulos Secretos.',
              defaultTab: 'profile',
              quickEquip: { userTitle: 'sec_stor67' },
              equipLabel: '⚡ Equipar Agora',
            });
          } else {
            renderRewardsModal();
          }
        }
      }
    });
  }

  function updateStudioMiniPreview() {
    const box = document.getElementById('rw-studio-preview');
    if (!box || !draftCustomTheme) return;
    const p = computeCustomPalette(draftCustomTheme);
    const rad = p.ct.radius === 'sharp' ? '6px' : (p.ct.radius === 'round' ? '18px' : '12px');
    box.style.background = p.bgBase;
    box.style.color = p.textPrimary;
    box.style.borderColor = p.ct.surfaceStyle === 'neon' ? p.accent : p.borderStrong;
    box.style.borderRadius = rad;
    box.style.boxShadow = p.ct.surfaceStyle === 'neon'
      ? ('0 0 18px ' + p.accent + '44')
      : (p.ct.ambientGlow > 0 ? ('inset 0 0 28px ' + p.accent + '28') : 'none');
    const card = box.querySelector('[data-prev-card]');
    if (card) {
      card.style.background = p.bgSurface;
      card.style.borderColor = p.border;
      card.style.borderRadius = rad;
    }
    const btn = box.querySelector('[data-prev-btn]');
    if (btn) {
      btn.style.background = p.accent;
      btn.style.color = p.onAccent;
      btn.style.borderRadius = rad;
    }
  }

  function renderThemeCardHtml(t, curTheme) {
    const unlocked = isRuleUnlocked(t.unlock, t.id);
    const eq = curTheme === t.id;
    return '<div class="rw-item-card' + (eq ? ' is-equipped' : '') + (!unlocked ? ' is-locked' : '') + '">' +
      '<div class="rw-theme-banner" style="background:' + t.bannerBg + ';">' +
        '<div class="rw-theme-mini-card" style="background:' + t.bannerCard + ';">' +
          '<span class="rw-theme-mini-dot" style="background:' + t.bannerAccent + ';"></span>' +
          '<span class="rw-theme-mini-bar" style="background:' + t.bannerAccent2 + ';"></span>' +
        '</div>' +
        '<span class="rw-theme-sig-pill">' + esc(t.tag || 'Tema') + '</span>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.45rem;">' +
        '<strong style="font-size:0.88rem;line-height:1.25;">' + esc(t.label) + '</strong>' +
        '<span class="rw-swatches">' + t.swatches.map(function (s) { return '<span class="rw-swatch" style="background:' + s + '"></span>'; }).join('') + '</span>' +
      '</div>' +
      '<div style="font-size:0.75rem;color:var(--text-muted);line-height:1.38;">' + esc(t.desc) + '</div>' +
      '<button type="button" class="btn btn-sm ' + (eq ? 'btn-primary' : 'btn-outline') + '" data-equip-theme="' + t.id + '"' + (!unlocked ? ' disabled' : '') + '>' + (eq ? (t.id === 'none' ? 'Ativo (Padrão) ✓' : 'Equipado ✓ · Desequipar') : (unlocked ? 'Aplicar' : ('🔒 ' + getRuleLabel(t.unlock)))) + '</button>' +
    '</div>';
  }

  function renderRewardsModal() {
    ensureModalDom();
    const prefs = readPrefs();
    const pts = Number(standing.points) || 0;
    const rank = Number(standing.rank) || null;
    const rankTxt = rank === 1 ? '🥇 1.º Lugar · Acesso Total' : rank === 2 ? '🥈 2.º Lugar · Tier Prata' : rank === 3 ? '🥉 3.º Lugar · Tier Bronze' : (rank ? (rank + '.º Lugar · Marcos Permanentes') : 'Sem classificação no Pódio');

    document.querySelectorAll('#rw-tabs [data-rw-tab]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-rw-tab') === activeModalTab);
    });

    const body = document.getElementById('rw-body');

    /* ==================== ABA 1: PROGRESSO (HIGH DOPAMINE) ==================== */
    if (activeModalTab === 'progress') {
      const nextMs = MILESTONES.find(function (m) { return pts < m.pts; });
      const pctBar = Math.min(100, Math.round((pts / 100) * 100));
      const secCount = getSecretUnlocks().length;
      const totalSec = TITLES.filter(function (t) { return t.cat === 'secret'; }).length;

      renderSideIndex([
        { id: 'rw-sec-status', label: 'Estado Atual', count: pts + ' pts', color: '#38bdf8' },
        { id: 'rw-sec-track', label: 'Barra 0 → 100', count: pctBar + '%', color: '#10b981' },
        { id: 'rw-sec-milestones', label: '7 Marcos', count: MILESTONES.filter(function (m) { return pts >= m.pts; }).length + '/7', color: '#a855f7' },
        { id: 'rw-sec-top3', label: 'Perks Top 3', count: '3', color: '#f59e0b' },
      ]);

      body.innerHTML =
        '<section id="rw-sec-status" class="rw-sec-block">' +
          '<div class="rw-status-banner">' +
            '<div style="min-width:0;flex:1;">' +
              '<strong style="font-size:1.05rem;">' + esc(rankTxt) + '</strong>' +
              '<div style="font-size:0.82rem;color:var(--text-secondary,#c9d0e4);margin-top:0.18rem;">Tens <strong>' + pts + ' pontos</strong> lifetime no Pódio · <strong>' + secCount + '/' + totalSec + '</strong> títulos secretos' + (nextMs ? (' · faltam <strong>' + (nextMs.pts - pts) + ' pts</strong> para "' + esc(nextMs.label) + '" (' + nextMs.pts + ' pts)') : ' · todos os 7 marcos permanentes desbloqueados!') + '</div>' +
            '</div>' +
            '<div style="display:flex;gap:0.45rem;flex-wrap:wrap;align-items:center;flex-shrink:0;">' +
              '<button id="rw-test-cel-ms" type="button" class="btn btn-outline btn-sm">🎉 Testar Marco</button>' +
              '<button id="rw-test-cel-sec" type="button" class="btn btn-outline btn-sm">🔮 Testar Secreto</button>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section id="rw-sec-track" class="rw-sec-block">' +
          '<div class="rw-track-bar-wrap">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;font-size:0.82rem;">' +
              '<strong>Caminho dos 7 Marcos Permanentes (0 → 100 pts)</strong>' +
              '<span><strong>' + pts + ' / 100 pts</strong> (' + pctBar + '%)</span>' +
            '</div>' +
            '<div class="rw-progress-rail"><div class="rw-progress-fill" style="width:' + pctBar + '%;"></div></div>' +
            '<div style="display:flex;justify-content:space-between;font-size:0.72rem;color:var(--text-muted);font-variant-numeric:tabular-nums;">' +
              '<span>0</span><span>10 🌱</span><span>20 🚆</span><span>35 ⚡</span><span>50 🔥</span><span style="color:#fbbf24;font-weight:800;">67 ✨</span><span>80 🏎️</span><span>100 👑</span>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section id="rw-sec-milestones" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong>Marcos Permanentes (nunca se perdem · clica num prémio ativo para equipar)</strong><span class="rw-sec-sub">🎨 Tema · 🖼️ Moldura · ✨ Efeito · 🏷️ Título · 🔊 Som</span></div>' +
          '<div class="rw-milestone-grid">' +
            MILESTONES.map(function (m) {
              const ok = pts >= m.pts;
              const isNext = nextMs && nextMs.pts === m.pts;
              const diff = Math.max(0, m.pts - pts);
              const localPct = Math.min(100, Math.round((pts / m.pts) * 100));
              const chipsHtml = (m.lootItems || []).map(function (li) {
                return '<button type="button" class="rw-loot-chip" data-lt="' + li.lt + '" ' + (ok ? ('data-loot-tab="' + li.tab + '" data-loot-sec="' + li.sec + '" title="Ir equipar ' + esc(li.label) + '"') : 'disabled') + '>' +
                  '<span>' + li.ic + '</span><span>' + esc(li.label) + '</span>' +
                '</button>';
              }).join('');
              return '<div class="rw-ms-card' + (ok ? ' is-unlocked' : ' is-locked-ms') + (isNext ? ' is-next' : '') + (m.aura67 ? ' is-aura67' : '') + '" data-ms="' + m.pts + '">' +
                '<div class="rw-ms-head">' +
                  '<div class="rw-ms-id">' +
                    '<span class="rw-ms-icon">' + m.icon + '</span>' +
                    '<div style="min-width:0;">' +
                      '<div class="rw-ms-pts-lbl">' + m.pts + ' pts</div>' +
                      '<div style="font-size:0.78rem;color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(m.label) + '</div>' +
                    '</div>' +
                  '</div>' +
                  '<span class="rw-ms-status ' + (ok ? 'is-ok' : (isNext ? 'is-next' : '')) + '">' + (ok ? '✓ Ativo' : (isNext ? ('Faltam ' + diff + ' pts') : ('🔒 ' + m.pts + ' pts'))) + '</span>' +
                '</div>' +
                (!ok ? ('<div class="rw-progress-rail" style="height:5px;"><div class="rw-progress-fill" style="width:' + localPct + '%;"></div></div>') : '') +
                '<div class="rw-loot-chips">' + chipsHtml + '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +

        '<section id="rw-sec-top3" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong>Perks Dinâmicos do Top 3</strong><span class="rw-sec-sub">Ativos enquanto mantiveres o teu lugar no Pódio</span></div>' +
          '<div class="rw-item-grid is-podium-grid">' +
            '<div class="rw-item-card' + (rank === 1 ? ' is-equipped' : '') + '">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;"><strong>🥇 1.º Lugar · Campeão</strong>' + (rank === 1 ? '<span class="rw-ms-status is-ok">O teu lugar</span>' : '') + '</div>' +
              '<div class="rw-loot-chips">' +
                '<span class="rw-loot-chip" data-lt="theme">💎 Todos os 14 Temas</span>' +
                '<span class="rw-loot-chip" data-lt="studio">🛠️ Estúdio Custom v2</span>' +
                '<span class="rw-loot-chip" data-lt="frame">🥇 Moldura Ouro</span>' +
                '<span class="rw-loot-chip" data-lt="title">🏷️ Exclusivos 1.º Lugar</span>' +
              '</div>' +
            '</div>' +
            '<div class="rw-item-card' + (rank === 2 ? ' is-equipped' : '') + '">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;"><strong>🥈 2.º Lugar · Vice-Líder</strong>' + (rank === 2 ? '<span class="rw-ms-status is-ok">O teu lugar</span>' : '') + '</div>' +
              '<div class="rw-loot-chips">' +
                '<span class="rw-loot-chip" data-lt="theme">🎨 Temas até 80 pts</span>' +
                '<span class="rw-loot-chip" data-lt="studio">🛠️ Estúdio Base</span>' +
                '<span class="rw-loot-chip" data-lt="frame">🥈 Moldura Prata</span>' +
                '<span class="rw-loot-chip" data-lt="title">🏷️ Exclusivo Vice-Líder</span>' +
              '</div>' +
            '</div>' +
            '<div class="rw-item-card' + (rank === 3 ? ' is-equipped' : '') + '">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;"><strong>🥉 3.º Lugar · Pódio</strong>' + (rank === 3 ? '<span class="rw-ms-status is-ok">O teu lugar</span>' : '') + '</div>' +
              '<div class="rw-loot-chips">' +
                '<span class="rw-loot-chip" data-lt="theme">🌆 Synthwave & Mocha</span>' +
                '<span class="rw-loot-chip" data-lt="audio">🚆 Comboio da CP</span>' +
                '<span class="rw-loot-chip" data-lt="frame">🥉 Moldura Bronze</span>' +
                '<span class="rw-loot-chip" data-lt="title">🏷️ Exclusivo 3.º Lugar</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>';
      return;
    }

    /* ==================== ABA 2: TEMAS (CRIATIVOS ASSINATURA + CLÁSSICOS) ==================== */
    if (activeModalTab === 'themes') {
      const curTheme = prefs.rewardTheme || 'none';
      const sigThemes = REWARD_THEMES.filter(function (t) { return t.group === 'signature'; });
      const clsThemes = REWARD_THEMES.filter(function (t) { return t.group !== 'signature'; });

      renderSideIndex([
        { id: 'rw-sec-themes-sig', label: 'Temas Exclusivos ★', count: sigThemes.length, color: '#a855f7' },
        { id: 'rw-sec-themes-classic', label: 'Clássicos & Curados', count: clsThemes.length, color: '#38bdf8' },
      ]);

      body.innerHTML =
        '<div class="rw-status-banner">' +
          '<div style="min-width:0;flex:1;"><strong>Temas Exclusivos (Hub + Ultimate Guia)</strong><div style="font-size:0.79rem;color:var(--text-secondary);">Os 8 Temas Exclusivos trazem fundos especiais (estrelas, grelha CAD, fibra carbono, néon retro, reflexo ouro e aurora).</div></div>' +
          '<div style="display:flex;gap:0.45rem;flex-wrap:wrap;align-items:center;">' +
            (curTheme !== 'none' ? '<button id="rw-unequip-theme" type="button" class="btn btn-outline btn-sm">↩ Desequipar tema atual</button>' : '') +
            '<button type="button" class="btn btn-primary btn-sm" data-rw-tab="studio">Abrir Estúdio Custom →</button>' +
          '</div>' +
        '</div>' +
        '<section id="rw-sec-themes-sig" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong>✨ Temas Exclusivos · Fundos & Visuais Especiais (8)</strong><span class="rw-sec-sub">Clica no botão do tema ativo para desequipar e voltar ao teu tema anterior</span></div>' +
          '<div class="rw-item-grid">' + sigThemes.map(function (t) { return renderThemeCardHtml(t, curTheme); }).join('') + '</div>' +
        '</section>' +
        '<section id="rw-sec-themes-classic" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong>🎨 Temas Clássicos & Curados</strong><span class="rw-sec-sub">Paletas limpas para estudo diário</span></div>' +
          '<div class="rw-item-grid">' + clsThemes.map(function (t) { return renderThemeCardHtml(t, curTheme); }).join('') + '</div>' +
        '</section>';
      return;
    }

    /* ==================== ABA 3: PERFIL & ESTILO (STICKY PREVIEW + 8 EFEITOS + PÓDIO EXATO) ==================== */
    if (activeModalTab === 'profile') {
      const curFrame = prefs.avatarFrame || 'none';
      const curEffect = prefs.nameEffect || 'none';
      const curTitle = prefs.userTitle || 'none';
      const av = getUserAvatarSnippet();
      const frObj = AVATAR_FRAMES.find(function (f) { return f.id === curFrame; }) || AVATAR_FRAMES[0];
      const efObj = NAME_EFFECTS.find(function (e) { return e.id === curEffect; }) || NAME_EFFECTS[0];
      const tiObj = TITLES.find(function (t) { return t.id === curTitle; }) || TITLES[0];
      const tiCatCls = tiObj.cat === 'secret' ? ' is-secret' : (tiObj.cat === 'podium' ? ' is-podium' : '');

      const msTitles = TITLES.filter(function (t) { return t.cat === 'milestone'; });
      const podTitles = TITLES.filter(function (t) { return t.cat === 'podium'; });
      const secTitles = TITLES.filter(function (t) { return t.cat === 'secret'; });
      const secUnlockedCount = getSecretUnlocks().length;

      renderSideIndex([
        { id: 'rw-sec-frames', label: 'Molduras', count: AVATAR_FRAMES.length, color: '#10b981' },
        { id: 'rw-sec-effects', label: 'Efeitos de Nome', count: NAME_EFFECTS.length, color: '#38bdf8' },
        { id: 'rw-sec-titles-ms', label: 'Títulos Marcos', count: msTitles.length, color: '#6366f1' },
        { id: 'rw-sec-titles-pod', label: 'Títulos Pódio', count: podTitles.length, color: '#f59e0b' },
        { id: 'rw-sec-titles-sec', label: 'Títulos Secretos', count: secUnlockedCount + '/' + secTitles.length, color: '#d946ef', glitch: true },
      ]);

      const renderTitleCards = function (list) {
        return list.map(function (t) {
          const isSec = t.cat === 'secret';
          const unlocked = isRuleUnlocked(t.unlock, t.id);
          const eq = curTitle === t.id;
          const catCls = isSec ? ' is-secret' : (t.cat === 'podium' ? ' is-podium' : '');
          const labelTxt = isSec && !unlocked ? '🔒 Título Secreto (???)' : ((isSec ? '✦ ' : '') + t.label);
          return '<div class="rw-item-card' + (eq ? ' is-equipped' : '') + (isSec && unlocked ? ' is-secret-unlocked' : '') + (!unlocked ? ' is-locked' : '') + '">' +
            '<div style="min-width:0;">' +
              '<span class="rw-title-badge' + catCls + '" title="' + esc(labelTxt) + '">' + esc(labelTxt) + '</span>' +
              (isSec ? ('<div style="font-size:0.72rem;color:var(--text-muted);margin-top:0.38rem;line-height:1.35;">' + esc(unlocked ? ('✓ ' + (t.hint || 'Desbloqueado!')) : ('Pista: ' + (t.hint || 'Descobre jogando no Hub.'))) + '</div>') : '') +
            '</div>' +
            '<button type="button" class="btn btn-sm ' + (eq ? 'btn-primary' : 'btn-outline') + '" data-equip-title="' + t.id + '"' + (!unlocked ? ' disabled' : '') + '>' + (eq ? (t.id === 'none' ? 'Ativo ✓' : 'Equipado ✓ · Tirar') : (unlocked ? 'Equipar' : ('🔒 ' + getRuleLabel(t.unlock)))) + '</button>' +
          '</div>';
        }).join('');
      };

      body.innerHTML =
        '<div class="rw-live-card-preview">' +
          '<div style="display:flex;align-items:center;gap:0.8rem;min-width:0;flex:1;">' +
            '<span class="rw-preview-avatar ' + frObj.cls + '" style="width:46px;height:46px;background:' + esc(av.bgCss) + ';">' + av.inner + '</span>' +
            '<div style="display:flex;flex-direction:column;gap:0.2rem;min-width:0;">' +
              '<div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">' +
                '<strong class="' + efObj.cls + '" style="font-size:1.02rem;">' + esc(av.nameTxt) + '</strong>' +
                (tiObj.id !== 'none' ? ('<span class="rw-title-badge' + tiCatCls + '">' + (tiObj.cat === 'secret' ? '✦ ' : '') + esc(tiObj.label) + '</span>') : '') +
              '</div>' +
              '<span style="font-size:0.73rem;color:var(--text-muted);">Pré-visualização pública fixa · toda a turma vê isto no Pódio, Chat e Pista</span>' +
            '</div>' +
          '</div>' +
          '<div class="rw-live-meta-pills">' +
            '<span class="rw-mini-tag">🖼️ ' + esc(frObj.label) + '</span>' +
            '<span class="rw-mini-tag">✨ ' + esc(efObj.label) + '</span>' +
          '</div>' +
        '</div>' +

        '<section id="rw-sec-frames" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong>Molduras de Avatar (60fps)</strong><span class="rw-sec-sub">Pré-visualização com o teu avatar real</span></div>' +
          '<div class="rw-item-grid">' +
            AVATAR_FRAMES.map(function (f) {
              const unlocked = isRuleUnlocked(f.unlock, f.id);
              const eq = curFrame === f.id;
              return '<div class="rw-item-card' + (eq ? ' is-equipped' : '') + (!unlocked ? ' is-locked' : '') + '">' +
                '<div style="display:flex;align-items:center;gap:0.7rem;min-width:0;">' +
                  '<span class="rw-preview-avatar ' + f.cls + '" style="background:' + esc(av.bgCss) + ';">' + av.inner + '</span>' +
                  '<strong style="font-size:0.86rem;line-height:1.25;min-width:0;overflow:hidden;text-overflow:ellipsis;">' + esc(f.label) + '</strong>' +
                '</div>' +
                '<button type="button" class="btn btn-sm ' + (eq ? 'btn-primary' : 'btn-outline') + '" data-equip-frame="' + f.id + '"' + (!unlocked ? ' disabled' : '') + '>' + (eq ? (f.id === 'none' ? 'Ativa ✓' : 'Equipada ✓ · Tirar') : (unlocked ? 'Equipar' : ('🔒 ' + getRuleLabel(f.unlock)))) + '</button>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +

        '<section id="rw-sec-effects" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong>Efeitos de Nome (8 estilos · Pódio, Chat & Sidebar)</strong><span class="rw-sec-sub">Animações GPU 60fps visíveis para toda a turma</span></div>' +
          '<div class="rw-item-grid">' +
            NAME_EFFECTS.map(function (ef) {
              const unlocked = isRuleUnlocked(ef.unlock, ef.id);
              const eq = curEffect === ef.id;
              return '<div class="rw-item-card' + (eq ? ' is-equipped' : '') + (!unlocked ? ' is-locked' : '') + '">' +
                '<div style="min-width:0;">' +
                  '<strong class="' + ef.cls + '" style="font-size:0.98rem;display:inline-block;">' + esc(av.nameTxt) + '</strong>' +
                  '<div style="font-size:0.74rem;color:var(--text-muted);margin-top:0.2rem;line-height:1.35;"><strong>' + esc(ef.label) + '</strong> — ' + esc(ef.desc) + '</div>' +
                '</div>' +
                '<button type="button" class="btn btn-sm ' + (eq ? 'btn-primary' : 'btn-outline') + '" data-equip-effect="' + ef.id + '"' + (!unlocked ? ' disabled' : '') + '>' + (eq ? (ef.id === 'none' ? 'Ativo ✓' : 'Equipado ✓ · Tirar') : (unlocked ? 'Equipar' : ('🔒 ' + getRuleLabel(ef.unlock)))) + '</button>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +

        '<section id="rw-sec-titles-ms" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong>Títulos de Marcos Permanentes (0 → 100 pts)</strong><span class="rw-sec-sub">Desbloqueados para sempre</span></div>' +
          '<div class="rw-item-grid">' + renderTitleCards(msTitles) + '</div>' +
        '</section>' +

        '<section id="rw-sec-titles-pod" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong>Títulos Dinâmicos do Pódio (Top 3 / Top 2 / Top 1)</strong><span class="rw-sec-sub">Medalhas exclusivas do teu lugar exato</span></div>' +
          '<div class="rw-item-grid">' + renderTitleCards(podTitles) + '</div>' +
        '</section>' +

        '<section id="rw-sec-titles-sec" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong class="rw-secret-glitch-heading">✦ Títulos Secretos (' + secUnlockedCount + '/' + secTitles.length + ' descobertos)</strong><span class="rw-sec-sub">Conquistas ocultas com cutscene cinematográfica</span></div>' +
          '<div class="rw-item-grid">' + renderTitleCards(secTitles) + '</div>' +
        '</section>';
      return;
    }

    /* ==================== ABA 4: SONS ==================== */
    if (activeModalTab === 'audio') {
      const fa = window.PortalFocusAudio;
      const curBell = prefs.pomoSound || 'soft';
      const curAmb = prefs.pomoAmbient || 'off';
      const curVol = Math.round((Number(prefs.pomoVolume) || 0.35) * 100);
      const bells = fa ? fa.BELLS : [];
      const ambs = fa ? fa.AMBIENTS : [];

      renderSideIndex([
        { id: 'rw-sec-vol', label: 'Volume', count: curVol + '%', color: '#38bdf8' },
        { id: 'rw-sec-bells', label: 'Sinos Fim de Bloco', count: bells.length, color: '#f59e0b' },
        { id: 'rw-sec-amb', label: 'Sons Ambiente', count: ambs.length, color: '#ec4899' },
      ]);

      body.innerHTML =
        '<section id="rw-sec-vol" class="rw-sec-block">' +
          '<div class="rw-control-box">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">' +
              '<strong>Volume dos sons Pomodoro (<span id="rw-vol-val">' + curVol + '%</span>)</strong>' +
              '<button id="rw-stop-preview" type="button" class="btn btn-outline btn-sm">Parar prévia</button>' +
            '</div>' +
            '<input id="rw-vol-range" type="range" min="5" max="100" value="' + curVol + '">' +
          '</div>' +
        '</section>' +
        '<section id="rw-sec-bells" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong>Sino de Fim de Bloco (Web Audio · 0 KB)</strong></div>' +
          '<div class="rw-item-grid">' +
            bells.map(function (b) {
              const unlocked = isRuleUnlocked(b.unlock, b.id);
              const eq = curBell === b.id;
              return '<div class="rw-item-card' + (eq ? ' is-equipped' : '') + (!unlocked ? ' is-locked' : '') + '">' +
                '<div><strong>' + esc(b.label) + '</strong><div style="font-size:0.75rem;color:var(--text-muted);margin-top:0.15rem;">' + esc(b.desc) + '</div></div>' +
                '<div class="rw-btn-row">' +
                  '<button type="button" class="btn btn-sm btn-outline" data-test-bell="' + b.id + '">Ouvir</button>' +
                  '<button type="button" class="btn btn-sm ' + (eq ? 'btn-primary' : 'btn-outline') + '" style="flex:1;" data-equip-bell="' + b.id + '"' + (!unlocked ? ' disabled' : '') + '>' + (eq ? 'Ativo ✓' : (unlocked ? 'Escolher' : ('🔒 ' + getRuleLabel(b.unlock)))) + '</button>' +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +
        '<section id="rw-sec-amb" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong>Som Ambiente Durante Foco (50 min)</strong></div>' +
          '<div class="rw-item-grid">' +
            ambs.map(function (a) {
              const unlocked = isRuleUnlocked(a.unlock, a.id);
              const eq = curAmb === a.id;
              const isLiveHere = Boolean(fa && fa.isPlaying() && fa.getCurrentAmbient() === a.id && a.id !== 'off');
              return '<div class="rw-item-card' + (eq ? ' is-equipped' : '') + (!unlocked ? ' is-locked' : '') + '">' +
                '<div><strong>' + esc(a.label) + (isLiveHere ? ' <span style="font-size:0.7rem;color:#4ade80;">♪ A tocar</span>' : '') + '</strong><div style="font-size:0.75rem;color:var(--text-muted);margin-top:0.15rem;">' + esc(a.desc) + '</div></div>' +
                (a.id === 'off'
                  ? '<button type="button" class="btn btn-sm ' + (eq ? 'btn-primary' : 'btn-outline') + '" data-equip-amb="off">' + (eq ? 'Selecionado ✓' : 'Silenciar') + '</button>'
                  : '<div class="rw-btn-row">' +
                      '<button type="button" class="btn btn-sm btn-outline" data-preview-amb="' + a.id + '">' + (isLiveHere ? '⏹ Parar' : '▶ Ouvir') + '</button>' +
                      '<button type="button" class="btn btn-sm ' + (eq ? 'btn-primary' : 'btn-outline') + '" style="flex:1;" data-equip-amb="' + a.id + '"' + (!unlocked ? ' disabled' : '') + '>' + (eq ? 'Selecionado ✓' : (unlocked ? 'Escolher' : ('🔒 ' + getRuleLabel(a.unlock)))) + '</button>' +
                    '</div>') +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>';
      return;
    }

    /* ==================== ABA 5: ESTÚDIO CUSTOM v2 ==================== */
    const canBase = isRuleUnlocked('m100_or_top2');
    const canFull = hasFullCustomStudio();
    if (!canBase) {
      renderSideIndex([]);
      body.innerHTML =
        '<div class="rw-status-banner">' +
          '<div><strong>🔒 Estúdio de Tema Custom v2 bloqueado</strong>' +
          '<div style="font-size:0.8rem;color:var(--text-secondary);">Desbloqueia no <strong>2.º Lugar</strong> (Modo Base), no <strong>1.º Lugar</strong> (Modo Completo) ou para sempre ao atingir <strong>100 pontos</strong> no Pódio.</div></div>' +
        '</div>';
      return;
    }

    if (!draftCustomTheme) {
      draftCustomTheme = Object.assign({}, DEFAULT_CUSTOM_THEME, prefs.customTheme || {});
    }
    const ct = draftCustomTheme;

    renderSideIndex([
      { id: 'rw-sec-studio-prev', label: 'Pré-visualização', color: '#22d3ee' },
      { id: 'rw-sec-studio-presets', label: 'Presets Rápidos', count: '4', color: '#a855f7' },
      { id: 'rw-sec-studio-controls', label: 'Cores & Estilo', count: '4', color: '#f59e0b' },
    ]);

    body.innerHTML =
      '<section id="rw-sec-studio-prev" class="rw-sec-block">' +
        '<div id="rw-studio-preview" class="rw-mini-preview">' +
          '<div data-prev-card style="padding:0.65rem 0.9rem;border:1px solid;flex:1;min-width:220px;">' +
            '<strong style="font-size:0.9rem;display:block;">Pré-visualização ao vivo do teu Tema Custom</strong>' +
            '<span style="font-size:0.75rem;opacity:0.78;">Experimenta à vontade: o teu tema atual só muda quando clicares em "Aplicar Tema Custom".</span>' +
          '</div>' +
          '<div style="display:flex;gap:0.45rem;align-items:center;flex-wrap:wrap;">' +
            '<span data-prev-btn style="padding:0.34rem 0.78rem;font-size:0.76rem;font-weight:750;">Botão Exemplo</span>' +
            '<button id="rw-ct-apply" type="button" class="btn btn-primary btn-sm">✓ Aplicar Tema Custom</button>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section id="rw-sec-studio-presets" class="rw-sec-block">' +
        '<div class="rw-control-box">' +
          '<strong>Presets rápidos de arranque</strong>' +
          '<div class="rw-preset-row">' +
            '<button type="button" class="rw-chip-btn" data-ct-preset="oled">AMOLED Ciano Neon</button>' +
            '<button type="button" class="rw-chip-btn" data-ct-preset="purple">Vidro Roxo</button>' +
            '<button type="button" class="rw-chip-btn" data-ct-preset="matrix">Matrix Contraste</button>' +
            '<button type="button" class="rw-chip-btn" data-ct-preset="paper">Clássico Papel</button>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section id="rw-sec-studio-controls" class="rw-sec-block">' +
        '<div class="rw-studio-grid">' +
          '<div class="rw-control-box">' +
            '<strong>1. Base & Fundo (contraste WCAG automático)</strong>' +
            '<div style="display:flex;align-items:center;gap:0.6rem;">' +
              '<input id="rw-ct-bg-picker" type="color" value="' + esc(ct.bgBase) + '" style="width:44px;height:34px;border:0;background:transparent;cursor:pointer;">' +
              '<code id="rw-ct-bg-hex" style="font-size:0.84rem;">' + esc(ct.bgBase.toUpperCase()) + '</code>' +
            '</div>' +
            '<div class="rw-preset-row">' +
              '<button type="button" class="rw-chip-btn" data-ct-bg="#000000">AMOLED #000</button>' +
              '<button type="button" class="rw-chip-btn" data-ct-bg="#0b0e17">Obsidian</button>' +
              '<button type="button" class="rw-chip-btn" data-ct-bg="#111827">Slate</button>' +
              '<button type="button" class="rw-chip-btn" data-ct-bg="#f4efe6">Papel</button>' +
            '</div>' +
          '</div>' +
          '<div class="rw-control-box">' +
            '<strong>2. Elevação, Acento & Cantos</strong>' +
            '<label style="font-size:0.78rem;display:flex;flex-direction:column;gap:0.25rem;"><span>Contraste das superfícies (<span id="rw-ct-step-val">' + ct.surfaceStep + '%</span>)</span>' +
              '<input id="rw-ct-surface-step" type="range" min="4" max="24" value="' + ct.surfaceStep + '">' +
            '</label>' +
            '<div style="display:flex;align-items:center;gap:0.6rem;">' +
              '<input id="rw-ct-accent-picker" type="color" value="' + esc(ct.accent) + '" style="width:44px;height:34px;border:0;background:transparent;cursor:pointer;">' +
              '<span style="font-size:0.82rem;">Acento: <code id="rw-ct-accent-hex">' + esc(ct.accent.toUpperCase()) + '</code></span>' +
            '</div>' +
            '<div class="rw-preset-row">' +
              [{ id: 'sharp', l: 'Reto' }, { id: 'normal', l: 'Médio' }, { id: 'round', l: 'Redondo' }].map(function (r) {
                return '<button type="button" class="rw-chip-btn' + ((ct.radius || 'normal') === r.id ? ' is-active' : '') + '" data-ct-radius="' + r.id + '">' + r.l + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="rw-control-box">' +
            '<strong>3. Estilo Visual & Brilho ' + (canFull ? '' : '(Exclusivo 1.º Lugar / 100 pts)') + '</strong>' +
            '<div class="rw-preset-row">' +
              [{ id: 'flat', l: 'Plano' }, { id: 'neon', l: 'Bordas Neon' }, { id: 'glass', l: 'Vidro / Blur' }, { id: 'contrast', l: 'Alto Contraste' }].map(function (st) {
                return '<button type="button" class="rw-chip-btn' + (ct.surfaceStyle === st.id ? ' is-active' : '') + '" data-ct-style="' + st.id + '"' + (!canFull && st.id !== 'flat' ? ' disabled' : '') + '>' + st.l + '</button>';
              }).join('') +
            '</div>' +
            '<label style="font-size:0.78rem;display:flex;flex-direction:column;gap:0.25rem;"><span>Brilho Ambiente (<span id="rw-ct-glow-val">' + (canFull ? ct.ambientGlow : 0) + '%</span>)</span>' +
              '<input id="rw-ct-glow" type="range" min="0" max="40" value="' + (canFull ? ct.ambientGlow : 0) + '"' + (!canFull ? ' disabled' : '') + '>' +
            '</label>' +
          '</div>' +
          '<div class="rw-control-box">' +
            '<strong>4. Partilhar, Importar ou Repor</strong>' +
            '<input id="rw-code-input" type="text" class="control-input" placeholder="Cola aqui um código LTDIA-T1-...">' +
            '<div style="display:flex;gap:0.4rem;flex-wrap:wrap;">' +
              '<button id="rw-export-code" type="button" class="btn btn-outline btn-sm">Copiar código</button>' +
              '<button id="rw-import-code" type="button" class="btn btn-primary btn-sm">Importar</button>' +
              '<button id="rw-ct-reset" type="button" class="btn btn-outline btn-sm">Repor rascunho</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>';

    updateStudioMiniPreview();
  }

  function openRewardsModal(tab) {
    if (tab) {
      activeModalTab = (tab === 'overview') ? 'progress' : ((tab === 'cosmetics') ? 'profile' : tab);
    }
    if (activeModalTab === 'studio') {
      draftCustomTheme = Object.assign({}, DEFAULT_CUSTOM_THEME, readPrefs().customTheme || {});
    }
    ensureModalDom();
    renderRewardsModal();
    document.getElementById('rewards-studio-modal').classList.remove('hidden');
  }

  function hookPortalPrefs() {
    if (!window.PortalPrefs || window.PortalPrefs._rewardsHooked) return;
    window.PortalPrefs._rewardsHooked = true;

    const origApply = window.PortalPrefs.applyPrefs;
    window.PortalPrefs.applyPrefs = function (p) {
      const res = origApply(p);
      applyActiveRewards(res);
      return res;
    };

    const origUpdate = window.PortalPrefs.updatePrefs;
    window.PortalPrefs.updatePrefs = function (patch, onApplied) {
      const nextPatch = Object.assign({}, patch || {});
      if (
        !_internalPrefsApply &&
        (Object.prototype.hasOwnProperty.call(nextPatch, 'theme') ||
          Object.prototype.hasOwnProperty.call(nextPatch, 'accent') ||
          Object.prototype.hasOwnProperty.call(nextPatch, 'customAccent')) &&
        !Object.prototype.hasOwnProperty.call(nextPatch, 'rewardTheme')
      ) {
        nextPatch.rewardTheme = 'none';
      }
      return origUpdate(nextPatch, onApplied);
    };
  }

  function injectHubShortcut() {
    const podiumBtn = document.getElementById('hub-podium-btn');
    if (podiumBtn && !document.getElementById('hub-rewards-btn')) {
      const btn = document.createElement('button');
      btn.id = 'hub-rewards-btn';
      btn.type = 'button';
      btn.className = 'btn btn-outline btn-sm';
      btn.title = 'Recompensas da Turma & Estúdio de Tema';
      btn.textContent = '★ Recompensas';
      btn.addEventListener('click', function () { openRewardsModal('progress'); });
      podiumBtn.insertAdjacentElement('afterend', btn);
    }
  }

  function init() {
    hookPortalPrefs();
    applyActiveRewards(readPrefs());
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        injectHubShortcut();
        applyActiveRewards(readPrefs());
      });
    } else {
      injectHubShortcut();
    }
  }

  window.PortalRewards = {
    MILESTONES: MILESTONES,
    REWARD_THEMES: REWARD_THEMES,
    AVATAR_FRAMES: AVATAR_FRAMES,
    NAME_EFFECTS: NAME_EFFECTS,
    TITLES: TITLES,
    getStanding: function () { return Object.assign({}, standing); },
    isRuleUnlocked: isRuleUnlocked,
    getRuleLabel: getRuleLabel,
    syncFromLeaderboard: syncFromLeaderboard,
    initForUser: initForUser,
    fetchPublicCosmetics: fetchPublicCosmetics,
    getCosmeticsFor: getCosmeticsFor,
    getFrameClassFor: getFrameClassFor,
    getNameEffectClassFor: getNameEffectClassFor,
    getTitleBadgeHtml: getTitleBadgeHtml,
    decorateAvatarHtml: decorateAvatarHtml,
    applyActiveRewards: applyActiveRewards,
    openRewardsModal: openRewardsModal,
    unlockSecret: unlockSecret,
    trackCourseVisit: trackCourseVisit,
    trackGuideFocusComplete: trackGuideFocusComplete,
    trackGuide100: trackGuide100,
    trackSimulatorAttempt: trackSimulatorAttempt,
    celebrate: enqueueCelebration,
    encodeThemeCode: encodeThemeCode,
    decodeThemeCode: decodeThemeCode,
  };

  init();
})();
