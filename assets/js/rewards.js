// assets/js/rewards.js — LTDIA Hub v5.8.0 · Cutscenes Progressivas Sol's RNG, Raridade Unificada, Banners Públicos, Inspeção de Colegas (Zero Spoilers), Chat Top 3, 15 Secretos, FX dos 8 Temas Exclusivos & Micro-sons UI
(function () {
  'use strict';

  const LAST_USER_KEY = 'ltdia_rewards_last_uid_v1';
  const STANDING_PREFIX = 'ltdia_rewards_standing_v4_';
  const UNLOCKS_PREFIX = 'ltdia_rw_unlocks_v3_';
  const CELEBRATED_PREFIX = 'ltdia_rewards_celebrated_v3_';
  const STATS_PREFIX = 'ltdia_rewards_stats_v3_';
  const STREAK_PREFIX = 'ltdia_rewards_streak_v3_';
  const TIMELINE_CACHE_KEY = 'ltdia_timeline_cache_v1';
  const PUBLIC_COSMETICS_CACHE_KEY = 'ltdia_public_cosmetics_cache_v1';

  /* ==================== 1. SISTEMA DE RARIDADE UNIFICADO ==================== */

  function formatPtsRw(v) {
    if (window.PortalPodium && typeof window.PortalPodium.formatPts === 'function') {
      return window.PortalPodium.formatPts(v);
    }
    const r = Math.round((Number(v) || 0) * 100) / 100;
    return Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
  }

  const RARITIES = {
    spark: { label: 'Iniciação', cls: 'r-spark', color: '#38bdf8' },
    common: { label: 'Comum', cls: 'r-common', color: '#10b981' },
    uncommon: { label: 'Incomum', cls: 'r-uncommon', color: '#06b6d4' },
    rare: { label: 'Raro', cls: 'r-rare', color: '#6366f1' },
    epic: { label: 'Épico', cls: 'r-epic', color: '#d946ef' },
    mythic: { label: 'Mítico', cls: 'r-mythic', color: '#f59e0b' },
    legendary: { label: 'Lendário', cls: 'r-legendary', color: '#f97316' },
    transcendent: { label: 'Transcendente', cls: 'r-transcendent', color: '#a855f7' },
    podium: { label: 'Pódio', cls: 'r-podium', color: '#fbbf24' },
    secret: { label: 'Secreto', cls: 'r-secret', color: '#e879f9' },
  };

  function rarityPillHtml(rarityKey) {
    const r = RARITIES[rarityKey];
    if (!r) return '';
    return '<span class="rw-rarity-pill ' + r.cls + '">' + esc(r.label) + '</span>';
  }

  function unlockToRarity(rule) {
    switch (rule) {
      case 'm5_or_top3': return 'spark';
      case 'free':
      case 'm10_or_top3':
      case 'm15_or_top3': return 'common';
      case 'm20_or_top3':
      case 'm25_or_top3': return 'uncommon';
      case 'm35_or_top3':
      case 'm40_or_top3': return 'rare';
      case 'm50_or_top2':
      case 'm55_or_top2': return 'epic';
      case 'm67_or_top2':
      case 'm67_or_top1': return 'mythic';
      case 'm80_or_top2':
      case 'm80_or_top1':
      case 'm105_or_top2':
      case 'm105_or_top1': return 'legendary';
      case 'm100_or_top2':
      case 'm100_or_top1':
      case 'm100_only':
      case 'm150_or_top2':
      case 'm150_or_top1':
      case 'm150_only': return 'transcendent';
      case 'secret': return 'secret';
      default: return 'podium';
    }
  }

  /* ==================== 2. CATÁLOGO OFICIAL v5.5.8 ==================== */

  const MILESTONES = [
    {
      pts: 5, tier: 'm5', rarity: 'spark', label: '1.ª Faísca', icon: '⚡',
      loot: [
        'Moldura Subtil "Faísca Ciano" (animada)',
        'Título "1.ª Faísca · Em Jogo"',
        'Acesso desbloqueado aos 17 Títulos Secretos!',
      ],
      lootItems: [
        { lt: 'frame', ic: '⚡', label: 'Moldura Faísca Ciano', tab: 'profile', sec: 'rw-sec-frames' },
        { lt: 'title', ic: '🏷️', label: '1.ª Faísca · Em Jogo', tab: 'profile', sec: 'rw-sec-titles-ms' },
        { lt: 'effect', ic: '✦', label: 'Acesso aos 17 Secretos', tab: 'profile', sec: 'rw-sec-titles-sec' },
      ],
      howto: 'Bem-vindo ao jogo! Clica em "⚡ Equipar Novidades" ou abre ★ Recompensas → Perfil & Estilo para equipares a Moldura Faísca Ciano e começares a caçar os 17 Títulos Secretos.',
      defaultTab: 'profile',
      quickEquip: { avatarFrame: 'spark', userTitle: 'faisca' },
    },
    {
      pts: 15, tier: 'm15', rarity: 'common', label: 'Caloiro em Sintra', icon: '🌱',
      loot: [
        'Moldura Anel Esmeralda (animada)',
        'Ondas em Sintra (Praia Grande)',
        'Chuva em Sintra',
        'Títulos "Carbonara com Cebola" e "Já Consegui Ver..."',
      ],
      lootItems: [
        { lt: 'frame', ic: '🖼️', label: 'Anel Esmeralda', tab: 'profile', sec: 'rw-sec-frames' },
        { lt: 'audio', ic: '🔔', label: 'Ondas em Sintra (Praia Grande)', tab: 'audio', sec: 'rw-sec-bells' },
        { lt: 'audio', ic: '🌧️', label: 'Chuva em Sintra', tab: 'audio', sec: 'rw-sec-amb' },
        { lt: 'title', ic: '🏷️', label: 'Carbonara com Cebola', tab: 'profile', sec: 'rw-sec-titles-ms' },
        { lt: 'title', ic: '🏷️', label: 'Já Consegui Ver...', tab: 'profile', sec: 'rw-sec-titles-ms' },
      ],
      howto: 'Abre ★ Recompensas → "Perfil & Estilo" para equipar a moldura/título ou "Sons" para testar os novos sons.',
      defaultTab: 'profile',
      quickEquip: { avatarFrame: 'emerald', userTitle: 'carbonara' },
    },
    {
      pts: 25, tier: 'm25', rarity: 'uncommon', label: 'Pioneiro LTDIA', icon: '🚆',
      loot: [
        'Tema Catppuccin Mocha',
        'Moldura Radar Orbital HUD (animada)',
        'Banner Público "Constelação Cósmica"',
        'Efeito de Nome "Código Matrix"',
        'Som "Comboio da CP (Lo-Fi)" + Sino Acorde Piano',
        'Título "Baziado · Quadro de Ninais"',
      ],
      lootItems: [
        { lt: 'theme', ic: '🎨', label: 'Catppuccin Mocha', tab: 'themes', sec: 'rw-sec-themes-classic' },
        { lt: 'frame', ic: '🛸', label: 'Moldura Radar Orbital', tab: 'profile', sec: 'rw-sec-frames' },
        { lt: 'frame', ic: '🌌', label: 'Banner: Constelação', tab: 'profile', sec: 'rw-sec-banners' },
        { lt: 'effect', ic: '✨', label: 'Nome: Código Matrix', tab: 'profile', sec: 'rw-sec-effects' },
        { lt: 'audio', ic: '🚆', label: 'Comboio da CP', tab: 'audio', sec: 'rw-sec-amb' },
        { lt: 'audio', ic: '🎹', label: 'Acorde Piano', tab: 'audio', sec: 'rw-sec-bells' },
        { lt: 'title', ic: '🏷️', label: 'Baziado · Quadro de Ninais', tab: 'profile', sec: 'rw-sec-titles-ms' },
      ],
      howto: 'Abre ★ Recompensas → "Temas" para Mocha, "Perfil & Estilo" para o Banner, Código Matrix e título, ou "Sons" para o Comboio da CP.',
      defaultTab: 'profile',
      quickEquip: { nameEffect: 'matrix', userTitle: 'baziado', profileBanner: 'cosmic' },
    },
    {
      pts: 40, tier: 'm40', rarity: 'rare', label: 'Veterano do Hub', icon: '⚡',
      loot: [
        'Tema Exclusivo "Synthwave 84" + Tokyo Night',
        'Banner Público "Grelha Synthwave"',
        'Moldura Circuito PCB + Efeito "Brilho Neon"',
        'Café Ambiente + Binaural 14 Hz',
        'Título "A Certa é a Mais Comprida"',
      ],
      lootItems: [
        { lt: 'theme', ic: '🌆', label: 'Synthwave 84 ★', tab: 'themes', sec: 'rw-sec-themes-sig' },
        { lt: 'theme', ic: '🎨', label: 'Tokyo Night', tab: 'themes', sec: 'rw-sec-themes-classic' },
        { lt: 'frame', ic: '🖼️', label: 'PCB + Banner Synth', tab: 'profile', sec: 'rw-sec-banners' },
        { lt: 'effect', ic: '✨', label: 'Nome: Brilho Neon', tab: 'profile', sec: 'rw-sec-effects' },
        { lt: 'audio', ic: '☕', label: 'Café + Binaural 14 Hz', tab: 'audio', sec: 'rw-sec-amb' },
        { lt: 'title', ic: '🏷️', label: 'A Certa é a Mais Comprida', tab: 'profile', sec: 'rw-sec-titles-ms' },
      ],
      howto: 'Vai a ★ Recompensas → "Temas" para Synthwave 84 ou "Perfil & Estilo" para o Banner Synthwave, Brilho Neon e PCB.',
      defaultTab: 'themes',
      quickEquip: { avatarFrame: 'pcb', nameEffect: 'neon', userTitle: 'comprida', profileBanner: 'synthwave' },
    },
    {
      pts: 55, tier: 'm55', rarity: 'epic', label: 'Especialista', icon: '🔥',
      loot: [
        'Temas Exclusivos "Sakura Midnight" & "Constelação Cósmica" + Rosé Pine & Sebenta',
        'Banner Público "Planta CAD" + Moldura Aura Cósmica',
        'Efeito de Nome "Glitch Cyber"',
        'Som Lareira + Sino Acorde Zen',
        'Títulos "Acordei Cedo p/ Atrasar c/ Calma - Stefano" e "No Terminal Dá Erro"',
      ],
      lootItems: [
        { lt: 'theme', ic: '🌌', label: 'Constelação Cósmica ★', tab: 'themes', sec: 'rw-sec-themes-sig' },
        { lt: 'theme', ic: '🌸', label: 'Sakura Midnight ★', tab: 'themes', sec: 'rw-sec-themes-sig' },
        { lt: 'theme', ic: '🎨', label: 'Rosé Pine & Sebenta', tab: 'themes', sec: 'rw-sec-themes-classic' },
        { lt: 'frame', ic: '🖼️', label: 'Aura Cósmica + CAD', tab: 'profile', sec: 'rw-sec-frames' },
        { lt: 'effect', ic: '⚡', label: 'Nome: Glitch Cyber', tab: 'profile', sec: 'rw-sec-effects' },
        { lt: 'audio', ic: '🔥', label: 'Lareira + Acorde Zen', tab: 'audio', sec: 'rw-sec-amb' },
        { lt: 'title', ic: '🏷️', label: 'Acordei Cedo... - Stefano', tab: 'profile', sec: 'rw-sec-titles-ms' },
        { lt: 'title', ic: '🏷️', label: 'No Terminal Dá Erro', tab: 'profile', sec: 'rw-sec-titles-ms' },
      ],
      howto: 'Vai a ★ Recompensas → "Temas" para Sakura Midnight / Constelação ou "Perfil & Estilo" para Glitch Cyber e Aura Cósmica!',
      defaultTab: 'profile',
      quickEquip: { avatarFrame: 'cosmic', nameEffect: 'glitch', userTitle: 'acordeicedo', profileBanner: 'blueprint' },
    },
    {
      pts: 67, tier: 'm67', rarity: 'mythic', label: 'Aura do Stor 67', icon: '✨', aura67: true,
      loot: [
        'Temas Exclusivos "Aura 67" & "Blueprint Arquiteto"',
        'Banner Público "Aura Stor 67" + Moldura Aura 67',
        'Efeito de Nome "Aura Infinita"',
        'Binaural 40 Hz (Gamma)',
        'Títulos "Farmador de Aura" e "Ir p/ Lisboa Sem o Stor 67"',
      ],
      lootItems: [
        { lt: 'theme', ic: '✨', label: 'Aura 67 AMOLED ★', tab: 'themes', sec: 'rw-sec-themes-sig' },
        { lt: 'theme', ic: '📐', label: 'Blueprint Arquiteto ★', tab: 'themes', sec: 'rw-sec-themes-sig' },
        { lt: 'frame', ic: '🖼️', label: 'Moldura + Banner 67', tab: 'profile', sec: 'rw-sec-banners' },
        { lt: 'effect', ic: '🌈', label: 'Nome: Aura Infinita', tab: 'profile', sec: 'rw-sec-effects' },
        { lt: 'audio', ic: '🎧', label: 'Binaural 40 Hz', tab: 'audio', sec: 'rw-sec-amb' },
        { lt: 'title', ic: '🏷️', label: 'Farmador de Aura', tab: 'profile', sec: 'rw-sec-titles-ms' },
        { lt: 'title', ic: '🏷️', label: 'Ir p/ Lisboa Sem o Stor 67', tab: 'profile', sec: 'rw-sec-titles-ms' },
      ],
      howto: 'MÍTICO! Vai a ★ Recompensas → "Temas" para Aura 67 / Blueprint e "Perfil & Estilo" para o Banner e Aura Infinita!',
      defaultTab: 'profile',
      quickEquip: { avatarFrame: 'aura67', nameEffect: 'aura67', userTitle: 'aura', profileBanner: 'aura67' },
    },
    {
      pts: 105, tier: 'm105', rarity: 'legendary', label: 'Mestre da Turma', icon: '🏎️',
      loot: [
        'Temas Exclusivos "Ouro Real · VIP" & "Cyberpunk F1" + Terminal Fósforo',
        'Banners Públicos "Carbono F1" & "Ouro Real VIP"',
        'Moldura Carbono & Neon + Efeito "Gelo Ártico"',
        'Sino Campainha Clássica + Título "We Are Cozidos"',
      ],
      lootItems: [
        { lt: 'theme', ic: '👑', label: 'Ouro Real · VIP ★', tab: 'themes', sec: 'rw-sec-themes-sig' },
        { lt: 'theme', ic: '🏎️', label: 'Cyberpunk F1 ★', tab: 'themes', sec: 'rw-sec-themes-sig' },
        { lt: 'theme', ic: '💻', label: 'Terminal Fósforo', tab: 'themes', sec: 'rw-sec-themes-classic' },
        { lt: 'frame', ic: '🖼️', label: 'Carbono + Banners F1/VIP', tab: 'profile', sec: 'rw-sec-banners' },
        { lt: 'effect', ic: '❄️', label: 'Nome: Gelo Ártico', tab: 'profile', sec: 'rw-sec-effects' },
        { lt: 'title', ic: '🏷️', label: 'We Are Cozidos', tab: 'profile', sec: 'rw-sec-titles-ms' },
      ],
      howto: 'LENDÁRIO! Vai a ★ Recompensas → "Temas" para Ouro Real ou Cyberpunk F1 e "Perfil & Estilo" para Gelo Ártico e Banners.',
      defaultTab: 'themes',
      quickEquip: { avatarFrame: 'carbon', nameEffect: 'arctic', userTitle: 'cozidos', profileBanner: 'cyberf1' },
    },
    {
      pts: 150, tier: 'm150', rarity: 'transcendent', label: 'Lenda LTDIA', icon: '👑',
      loot: [
        'Tema Exclusivo "Prisma Holográfico" (foil interativo) + AMOLED Sintra',
        'Estúdio de Tema Custom v2 Completo (permanente)',
        'Banner Público "Prisma Holográfico" + Moldura Fogo F1 · Lenda 150+',
        'Efeitos de Nome "Chama Dourada" & "Prisma Lendário"',
        'Títulos "Almoço de Família VIP" e "Dono da Empresa"',
      ],
      lootItems: [
        { lt: 'theme', ic: '💎', label: 'Prisma Holográfico ★', tab: 'themes', sec: 'rw-sec-themes-sig' },
        { lt: 'studio', ic: '🛠️', label: 'Estúdio Custom v2', tab: 'studio', sec: 'rw-sec-studio-prev' },
        { lt: 'frame', ic: '🔥', label: 'Fogo F1 + Banner Prisma', tab: 'profile', sec: 'rw-sec-banners' },
        { lt: 'effect', ic: '🌈', label: 'Chama + Prisma Lendário', tab: 'profile', sec: 'rw-sec-effects' },
        { lt: 'title', ic: '🏷️', label: 'Almoço de Família VIP', tab: 'profile', sec: 'rw-sec-titles-ms' },
        { lt: 'title', ic: '🏷️', label: 'Dono da Empresa', tab: 'profile', sec: 'rw-sec-titles-ms' },
      ],
      howto: 'TRANSCENDENTE! Vai a ★ Recompensas → "Temas" para o Prisma Holográfico ou "Estúdio Custom" para criares o teu tema único!',
      defaultTab: 'themes',
      quickEquip: { avatarFrame: 'f1legend', nameEffect: 'prism', userTitle: 'almocovip', profileBanner: 'prism' },
    },
  ];

  const REWARD_THEMES = [
    // --- 8 TEMAS EXCLUSIVOS (COM DETALHES AMBIENTAIS ÚNICOS) ---
    {
      id: 'synthwave', group: 'signature', rarity: 'rare', tag: 'Horizonte 3D',
      label: 'Synthwave 84', desc: 'Violeta noite com horizonte 3D retro néon magenta e brilho ciano em hover',
      isDark: true, swatches: ['#0d081d', '#ff2a85', '#00f0ff'], unlock: 'm40_or_top3',
      bannerBg: 'linear-gradient(135deg, #0d081d 0%, #241142 58%, #3c1046 100%)',
      bannerCard: '#160e2e', bannerAccent: '#ff2a85', bannerAccent2: '#00f0ff',
    },
    {
      id: 'sakura', group: 'signature', rarity: 'epic', tag: 'Pétalas',
      label: 'Sakura Midnight', desc: 'Tinta escura quente com pétalas de cerejeira translúcidas a cair no fundo',
      isDark: true, swatches: ['#140d16', '#ff8fab', '#ffd166'], unlock: 'm55_or_top2',
      bannerBg: 'linear-gradient(135deg, #140d16 0%, #2b152a 60%, #3a1f28 100%)',
      bannerCard: '#1d1421', bannerAccent: '#ff8fab', bannerAccent2: '#ffd166',
    },
    {
      id: 'cosmic_starfield', group: 'signature', rarity: 'epic', tag: 'Estrelas',
      label: 'Constelação Cósmica', desc: 'Espaço estrelado com estrelas cadentes periódicas e nebulosa índigo-turquesa',
      isDark: true, swatches: ['#04050e', '#818cf8', '#2dd4bf'], unlock: 'm55_or_top2',
      bannerBg: 'radial-gradient(1.5px 1.5px at 18% 30%, #fff 50%, transparent 100%), radial-gradient(1.5px 1.5px at 52% 24%, #2dd4bf 50%, transparent 100%), radial-gradient(1.5px 1.5px at 80% 72%, #c7d2fe 50%, transparent 100%), radial-gradient(circle at 20% 20%, rgba(99,102,241,0.34), transparent 55%), radial-gradient(circle at 85% 85%, rgba(45,212,191,0.28), transparent 55%), #04050e',
      bannerCard: '#0b0e1f', bannerAccent: '#818cf8', bannerAccent2: '#2dd4bf',
    },
    {
      id: 'blueprint', group: 'signature', rarity: 'mythic', tag: 'Planta CAD',
      label: 'Blueprint Arquiteto', desc: 'Grelha milimétrica CAD, cantos técnicos nas cadeiras e marca d\'água ISCTE',
      isDark: true, swatches: ['#06152b', '#0b203f', '#38bdf8'], unlock: 'm67_or_top2',
      bannerBg: 'repeating-linear-gradient(0deg, rgba(125,211,252,0.16) 0 1px, transparent 1px 12px), repeating-linear-gradient(90deg, rgba(125,211,252,0.16) 0 1px, transparent 1px 12px), #06152b',
      bannerCard: '#0b203f', bannerAccent: '#38bdf8', bannerAccent2: '#7dd3fc',
    },
    {
      id: 'aura67', group: 'signature', rarity: 'mythic', tag: 'Stor 67',
      label: 'Aura 67 (AMOLED)', desc: 'Preto puro com linha animada ouro↔ciano e partículas douradas a subir',
      isDark: true, swatches: ['#000000', '#f59e0b', '#38bdf8'], unlock: 'm67_or_top1',
      bannerBg: 'radial-gradient(circle at 20% 20%, rgba(245,158,11,0.38), transparent 55%), radial-gradient(circle at 85% 85%, rgba(56,189,248,0.34), transparent 55%), #000000',
      bannerCard: '#0b0d14', bannerAccent: '#f59e0b', bannerAccent2: '#38bdf8',
    },
    {
      id: 'cyberf1', group: 'signature', rarity: 'legendary', tag: 'Telemetria F1',
      label: 'Cyberpunk F1', desc: 'Fibra de carbono diagonal, cantos chanfrados racing e faixa lateral vermelha',
      isDark: true, swatches: ['#09090d', '#ef4444', '#fbbf24'], unlock: 'm105_or_top2',
      bannerBg: 'repeating-linear-gradient(-45deg, rgba(255,255,255,0.06) 0 2px, transparent 2px 7px), linear-gradient(135deg, #09090d, #260d14)',
      bannerCard: '#151520', bannerAccent: '#ef4444', bannerAccent2: '#fbbf24',
    },
    {
      id: 'obsidian_gold', group: 'signature', rarity: 'legendary', tag: 'Luxo VIP',
      label: 'Ouro Real · VIP', desc: 'Obsidiana profunda com reflexo metálico dourado diagonal ao passar o rato',
      isDark: true, swatches: ['#050507', '#f59e0b', '#fde68a'], unlock: 'm105_or_top1',
      bannerBg: 'linear-gradient(135deg, #050507 0%, #1d1609 55%, #30220b 100%)',
      bannerCard: '#0e0d11', bannerAccent: '#f59e0b', bannerAccent2: '#fde68a',
    },
    {
      id: 'holo_prism', group: 'signature', rarity: 'transcendent', tag: 'Foil Raro',
      label: 'Prisma Holográfico', desc: 'AMOLED com efeito carta holográfica que reage ao movimento do teu rato',
      isDark: true, swatches: ['#03040a', '#a855f7', '#38bdf8'], unlock: 'm150_or_top1',
      bannerBg: 'linear-gradient(120deg, rgba(56,189,248,0.36), rgba(168,85,247,0.38), rgba(236,72,153,0.34)), #03040a',
      bannerCard: '#0b0d19', bannerAccent: '#a855f7', bannerAccent2: '#38bdf8',
    },

    // --- TEMAS CLÁSSICOS & CURADOS ---
    {
      id: 'none', group: 'classic', rarity: 'common', tag: 'Padrão',
      label: 'Tema Padrão do Hub', desc: 'Respeita o tema e a cor personalizados nas Definições',
      isDark: null, swatches: ['#080a12', '#141826', '#2563eb'], unlock: 'free',
      bannerBg: 'linear-gradient(135deg, #080a12, #141826)', bannerCard: '#161c2e', bannerAccent: '#2563eb', bannerAccent2: '#60a5fa',
    },
    {
      id: 'mocha', group: 'classic', rarity: 'uncommon', tag: 'Pastel',
      label: 'Catppuccin Mocha', desc: 'Pastéis suaves em fundo noite relaxante',
      isDark: true, swatches: ['#1e1e2e', '#252538', '#cba6f7'], unlock: 'm25_or_top3',
      bannerBg: 'linear-gradient(135deg, #1e1e2e, #2b2742)', bannerCard: '#252538', bannerAccent: '#cba6f7', bannerAccent2: '#f5c2e7',
    },
    {
      id: 'tokyo', group: 'classic', rarity: 'rare', tag: 'Estudo',
      label: 'Tokyo Night', desc: 'Azul néon equilibrado para longas sessões de código',
      isDark: true, swatches: ['#1a1b26', '#212333', '#7aa2f7'], unlock: 'm40_or_top3',
      bannerBg: 'linear-gradient(135deg, #1a1b26, #24283b)', bannerCard: '#212333', bannerAccent: '#7aa2f7', bannerAccent2: '#9ece6a',
    },
    {
      id: 'rosepine', group: 'classic', rarity: 'epic', tag: 'Quente',
      label: 'Rosé Pine', desc: 'Escuro elegante com tons quentes e suaves',
      isDark: true, swatches: ['#191724', '#26233a', '#ebbcba'], unlock: 'm55_or_top2',
      bannerBg: 'linear-gradient(135deg, #191724, #2b2640)', bannerCard: '#1f1d2e', bannerAccent: '#ebbcba', bannerAccent2: '#f6c177',
    },
    {
      id: 'sebenta', group: 'classic', rarity: 'epic', tag: 'Claro',
      label: 'Papel Sebenta', desc: 'Tema claro quente estilo caderno de apontamentos',
      isDark: false, swatches: ['#f2eadc', '#fbf7ef', '#9a3412'], unlock: 'm55_or_top2',
      bannerBg: 'linear-gradient(135deg, #efe5d3, #fbf7ef)', bannerCard: '#ffffff', bannerAccent: '#9a3412', bannerAccent2: '#b45309',
    },
    {
      id: 'phosphor', group: 'classic', rarity: 'legendary', tag: 'CRT',
      label: 'Terminal Fósforo', desc: 'Preto CRT com scanlines subtis e verde técnico',
      isDark: true, swatches: ['#040906', '#0a140d', '#22c55e'], unlock: 'm105_or_top2',
      bannerBg: 'repeating-linear-gradient(0deg, rgba(34,197,94,0.12) 0 1px, transparent 1px 4px), #040906',
      bannerCard: '#0a140d', bannerAccent: '#22c55e', bannerAccent2: '#4ade80',
    },
    {
      id: 'amoledsintra', group: 'classic', rarity: 'transcendent', tag: 'AMOLED',
      label: 'AMOLED Sintra', desc: 'Preto OLED puro com acento ciano e índigo limpo',
      isDark: true, swatches: ['#000000', '#0a0c12', '#38bdf8'], unlock: 'm150_or_top1',
      bannerBg: 'linear-gradient(135deg, #000000, #0b1526)', bannerCard: '#0a0c12', bannerAccent: '#38bdf8', bannerAccent2: '#818cf8',
    },
    {
      id: 'custom', group: 'classic', rarity: 'transcendent', tag: 'Teu Tema',
      label: 'Tema Customizável', desc: 'Paleta pessoal criada no Estúdio Custom v2',
      isDark: null, swatches: ['#000000', '#111827', '#22d3ee'], unlock: 'm150_or_top2',
      bannerBg: 'linear-gradient(135deg, #000000, #111827, #0e3a52)', bannerCard: '#0e1420', bannerAccent: '#22d3ee', bannerAccent2: '#a855f7',
    },
  ];

  const PROFILE_BANNERS = [
    { id: 'none', label: 'Padrão Escuro', cls: 'rw-banner-none', rarity: 'common', unlock: 'free' },
    { id: 'cosmic', label: 'Constelação Cósmica', cls: 'rw-banner-cosmic', rarity: 'uncommon', unlock: 'm25_or_top3' },
    { id: 'synthwave', label: 'Grelha Synthwave', cls: 'rw-banner-synthwave', rarity: 'rare', unlock: 'm40_or_top3' },
    { id: 'blueprint', label: 'Planta CAD ISCTE', cls: 'rw-banner-blueprint', rarity: 'epic', unlock: 'm55_or_top2' },
    { id: 'aura67', label: 'Aura Stor 67', cls: 'rw-banner-aura67', rarity: 'mythic', unlock: 'm67_or_top1' },
    { id: 'cyberf1', label: 'Carbono F1', cls: 'rw-banner-cyberf1', rarity: 'legendary', unlock: 'm105_or_top2' },
    { id: 'goldvip', label: 'Ouro Real · VIP', cls: 'rw-banner-goldvip', rarity: 'legendary', unlock: 'm105_or_top1' },
    { id: 'prism', label: 'Prisma Holográfico', cls: 'rw-banner-prism', rarity: 'transcendent', unlock: 'm150_or_top1' },
  ];

  const CHAT_ACCENTS = [
    { id: 'none', label: 'Bolha Padrão', cls: '', desc: 'Visual normal no Chat', rarity: 'common', unlock: 'free' },
    { id: 'gold', label: 'Faixa Ouro Pódio', cls: 'rw-chat-accent-gold', desc: 'Linha lateral dourada subtil', rarity: 'podium', unlock: 'top3_only' },
    { id: 'cyan', label: 'Faixa Ciano Neon', cls: 'rw-chat-accent-cyan', desc: 'Linha lateral ciano elétrica', rarity: 'podium', unlock: 'top3_only' },
    { id: 'emerald', label: 'Faixa Esmeralda', cls: 'rw-chat-accent-emerald', desc: 'Linha lateral verde esmeralda', rarity: 'podium', unlock: 'top3_only' },
    { id: 'crimson', label: 'Faixa F1 Rubi', cls: 'rw-chat-accent-crimson', desc: 'Linha lateral vermelho racing', rarity: 'podium', unlock: 'top3_only' },
    { id: 'violet', label: 'Faixa Violeta', cls: 'rw-chat-accent-violet', desc: 'Linha lateral violeta cósmico', rarity: 'podium', unlock: 'top3_only' },
    { id: 'prism', label: 'Faixa Prisma', cls: 'rw-chat-accent-prism', desc: 'Realce iridescente ciano/violeta', rarity: 'podium', unlock: 'top3_only' },
    { id: 'hud', label: 'Cantos HUD', cls: 'rw-chat-accent-hud', desc: 'Cantos técnicos discretos nos 4 vértices', rarity: 'podium', unlock: 'top3_only' },
  ];

  const AVATAR_FRAMES = [
    { id: 'none', label: 'Sem moldura', cls: '', rarity: 'common', unlock: 'free' },
    { id: 'spark', label: 'Faísca Ciano', cls: 'rw-frame-spark', rarity: 'spark', unlock: 'm5_or_top3' },
    { id: 'emerald', label: 'Anel Esmeralda', cls: 'rw-frame-emerald', rarity: 'common', unlock: 'm15_or_top3' },
    { id: 'orbital', label: 'Radar Orbital HUD', cls: 'rw-frame-orbital', rarity: 'uncommon', unlock: 'm25_or_top3' },
    { id: 'pcb', label: 'Circuito PCB', cls: 'rw-frame-pcb', rarity: 'rare', unlock: 'm40_or_top3' },
    { id: 'cosmic', label: 'Aura Cósmica', cls: 'rw-frame-cosmic', rarity: 'epic', unlock: 'm55_or_top2' },
    { id: 'aura67', label: 'Aura 67', cls: 'rw-frame-aura67', rarity: 'mythic', unlock: 'm67_or_top1' },
    { id: 'carbon', label: 'Carbono & Neon', cls: 'rw-frame-carbon', rarity: 'legendary', unlock: 'm105_or_top2' },
    { id: 'bronze', label: 'Bronze Pódio', cls: 'rw-frame-bronze', rarity: 'podium', unlock: 'exact_rank_3' },
    { id: 'silver', label: 'Prata Pódio', cls: 'rw-frame-silver', rarity: 'podium', unlock: 'exact_rank_2' },
    { id: 'gold', label: 'Ouro Campeão', cls: 'rw-frame-gold', rarity: 'podium', unlock: 'top1_only' },
    { id: 'f1legend', label: 'Fogo F1 · Lenda 150+', cls: 'rw-frame-f1legend', rarity: 'transcendent', unlock: 'm150_or_top1' },
  ];

  const NAME_EFFECTS = [
    { id: 'none', label: 'Padrão', cls: '', rarity: 'common', desc: 'Sem efeito especial no nome', unlock: 'free' },
    { id: 'matrix', label: 'Código Matrix', cls: 'rw-name-matrix', rarity: 'uncommon', desc: 'Verde fósforo terminal animado (25 pts)', unlock: 'm25_or_top3' },
    { id: 'neon', label: 'Brilho Neon', cls: 'rw-name-neon', rarity: 'rare', desc: 'Acento luminoso no teu nome (40 pts)', unlock: 'm40_or_top3' },
    { id: 'glitch', label: 'Glitch Cyber', cls: 'rw-name-glitch', rarity: 'epic', desc: 'Pulso cromático ciano & magenta (55 pts)', unlock: 'm55_or_top2' },
    { id: 'aura67', label: 'Aura Infinita', cls: 'rw-name-aura67', rarity: 'mythic', desc: 'Gradiente dourado/ciano animado (67 pts)', unlock: 'm67_or_top1' },
    { id: 'arctic', label: 'Gelo Ártico', cls: 'rw-name-arctic', rarity: 'legendary', desc: 'Brilho glacial prateado & índigo (105 pts)', unlock: 'm105_or_top2' },
    { id: 'goldfire', label: 'Chama Dourada', cls: 'rw-name-goldfire', rarity: 'transcendent', desc: 'Gradiente chama ouro/rubi animado', unlock: 'm150_or_top1' },
    { id: 'prism', label: 'Prisma Lendário', cls: 'rw-name-prism', rarity: 'transcendent', desc: 'Holográfico multicolorido fluido (Lenda)', unlock: 'm150_or_top1' },
  ];

  const TITLES = [
    { id: 'none', label: 'Sem título', cat: 'milestone', rarity: 'common', unlock: 'free' },
    { id: 'cp', label: 'Sobrevivente da CP', cat: 'milestone', rarity: 'common', unlock: 'free' },
    { id: 'faisca', label: '1.ª Faísca · Em Jogo', cat: 'milestone', rarity: 'spark', unlock: 'm5_or_top3' },

    // Marcos permanentes exatos: 10 / 20 / 35 / 50 / 67 / 80 / 100
    { id: 'carbonara', label: 'Carbonara com Cebola', cat: 'milestone', rarity: 'common', unlock: 'm15_or_top3' },
    { id: 'verfalta', label: 'Já Consegui Ver, Agr Falta Perceber', cat: 'milestone', rarity: 'common', unlock: 'm15_or_top3' },
    { id: 'baziado', label: 'Baziado · Quadro de Ninais', cat: 'milestone', rarity: 'uncommon', unlock: 'm25_or_top3' },
    { id: 'comprida', label: 'A Certa é a Mais Comprida', cat: 'milestone', rarity: 'rare', unlock: 'm40_or_top3' },
    { id: 'acordeicedo', label: 'Acordei Cedo p/ Atrasar c/ Calma - Stefano', cat: 'milestone', rarity: 'epic', unlock: 'm55_or_top2' },
    { id: 'terminalerro', label: 'No Terminal Dá Erro', cat: 'milestone', rarity: 'epic', unlock: 'm55_or_top2' },
    { id: 'aura', label: 'Farmador de Aura', cat: 'milestone', rarity: 'mythic', unlock: 'm67_or_top1' },
    { id: 'semstor67', label: 'Ir p/ Lisboa Sem o Stor 67', cat: 'milestone', rarity: 'mythic', unlock: 'm67_or_top1' },
    { id: 'cozidos', label: 'We Are Cozidos', cat: 'milestone', rarity: 'legendary', unlock: 'm105_or_top2' },
    { id: 'almocovip', label: 'Almoço de Família VIP', cat: 'milestone', rarity: 'transcendent', unlock: 'm150_only' },
    { id: 'donoempresa', label: 'Dono da Empresa', cat: 'milestone', rarity: 'transcendent', unlock: 'm150_only' },

    // Títulos dinâmicos do Pódio
    { id: 'top3', label: '🥉 Pódio · Achar ≠ Certeza', cat: 'podium', rarity: 'podium', unlock: 'exact_rank_3' },
    { id: 'quartas', label: 'Faltas às Quartas', cat: 'podium', rarity: 'podium', unlock: 'top3_only' },
    { id: 'grupotda', label: 'Grupo Errado (TDA)', cat: 'podium', rarity: 'podium', unlock: 'top3_only' },
    { id: 'top2', label: '🥈 Vice-Líder · Duplamente Aprendido', cat: 'podium', rarity: 'podium', unlock: 'exact_rank_2' },
    { id: 'testeparado', label: 'O Teste Estava Parado', cat: 'podium', rarity: 'podium', unlock: 'top2_only' },
    { id: 'carapapel', label: 'Tenho Cara de Quem Tem Papel?', cat: 'podium', rarity: 'podium', unlock: 'top2_only' },
    { id: 'top1', label: '🥇 N.º 1 · O Chefe é Que Sabe', cat: 'podium', rarity: 'podium', unlock: 'top1_only' },
    { id: 'semcalc', label: 'Sem Calculadora, Sem Formulário', cat: 'podium', rarity: 'podium', unlock: 'top1_only' },
    { id: 'notagit', label: 'Fatal: Not a Git Repository', cat: 'podium', rarity: 'podium', unlock: 'top1_only' },

    // 17 Títulos Secretos (15 anteriores + 2 novos da Temporada 2)
    { id: 'sec_noturno', label: 'Noturno das 03:00', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: 'Estuda ou conclui um teste/bloco de madrugada (01:00–05:00).' },
    { id: 'sec_anomalias', label: 'Rei das Anomalias', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: 'Conclui 3 ou mais simuladores diferentes de F.A.D.' },
    { id: 'sec_ic19', label: '200 km/h na IC19', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: 'Termina um simulador com ≥ 90% em menos de 3 minutos.' },
    { id: 'sec_maratonista', label: 'Maratonista 50-10', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: 'Conclui o teu primeiro Ultimate Guia a 100%.' },
    { id: 'sec_teve20', label: 'O Bro Teve 20', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: 'Tira 100% (20/20) num simulador com ≥ 15 perguntas.' },
    { id: 'sec_confirmei4', label: 'Confirmei 4 Vezes', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: 'Conclui o mesmo simulador 4 vezes.' },
    { id: 'sec_manha', label: 'De Manhã Não Funciono', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: 'Abre o LTDIA Hub bem cedo entre as 06:00 e as 08:30.' },
    { id: 'sec_range1000', label: 'For i in range(1000)', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: 'Acumula 100+ perguntas respondidas em simuladores de PROG.' },
    { id: 'sec_dora', label: 'Dora Esploradora', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: 'Visita todas as 5 cadeiras (MAT, PROG, F.A.D, TOT, APTT) na mesma sessão.' },
    { id: 'sec_gemini', label: 'O Gemini Ainda Está a Pensar', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: 'Completa um bloco de foco contínuo de 50+ minutos no Ultimate Guia.' },
    { id: 'sec_conversa', label: 'Rei da Conversa', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: 'Envia 25 mensagens no Chat da Turma.' },
    { id: 'sec_vespera', label: 'Estudo de Véspera', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: 'Conclui um simulador nas 24 horas antes de uma avaliação na Timeline.' },
    { id: 'sec_fielhub', label: 'Fiel ao Hub (agr qual hub)', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: 'Abre o LTDIA Hub em 5 dias seguidos.' },
    { id: 'sec_cacador', label: 'Caçador de Segredos', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: 'Desbloqueia 5 títulos secretos diferentes.' },
    { id: 'sec_humblebrag', label: 'Humblebrag do 18', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: 'Tira ≥ 90% (18/20 ou mais) logo na 1.ª tentativa de um simulador (≥ 10 perguntas).' },
    { id: 'sec_onepiece', label: 'O One Piece Existe', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: 'Conclui finalmente um Ultimate Guia ou simulador começado há mais de 3 dias.' },
    { id: 'sec_stor67', label: 'Discípulo do Stor 67', cat: 'secret', rarity: 'secret', unlock: 'secret', hint: '??? (Pista: o número lendário do prof enquanto tens este menu aberto...)' },
  ];

  const DEFAULT_CUSTOM_THEME = {
    bgBase: '#000000',
    surfaceStep: 12,
    accent: '#1fa1db',
    surfaceStyle: 'flat',
    ambientGlow: 14,
    radius: 'normal',
  };

  /* ==================== 3. ESTADO & CACHES ==================== */

  let standing = { rank: null, points: 0, updatedAt: 0 };
  let activeModalTab = 'progress';
  let modalMounted = false;
  let celebrateMounted = false;
  let inspectMounted = false;
  let _internalPrefsApply = false;
  let _authListenerBound = false;
  let _standingRefreshHook = null;
  let currentUserId = null;
  let currentProfileObj = null;

  function activeScopeUid() {
    if (currentUserId) return String(currentUserId).toLowerCase();
    try {
      const last = localStorage.getItem(LAST_USER_KEY);
      if (last) return String(last).toLowerCase();
    } catch (e) {}
    return 'anon';
  }
  function standingKeyFor(uid) { return STANDING_PREFIX + (uid || activeScopeUid()); }
  function secretsKeyFor(uid) { return UNLOCKS_PREFIX + (uid || activeScopeUid()); }
  function celebratedKeyFor(uid) { return CELEBRATED_PREFIX + (uid || activeScopeUid()); }
  function statsKeyFor(uid) { return STATS_PREFIX + (uid || activeScopeUid()); }
  function streakKeyFor(uid) { return STREAK_PREFIX + (uid || activeScopeUid()); }
  let knownPublicProfiles = [];
  let latestBoardCache = null;
  let draftCustomTheme = null;
  let keyBuffer67 = '';
  let sessionCoursesVisited = new Set();
  let activeFxTheme = '';
  let holoBound = false;

  let publicCosmeticsMap = new Map();
  let publicCosmeticsLoaded = false;
  let publicCosmeticsPromise = null;

  const celebrationQueue = [];
  let celebrationActive = false;
  let confettiRaf = null;
  let rngRaf = null;
  let rngTimers = [];

  function loadStandingForScope(uid) {
    const fresh = { rank: null, points: 0, updatedAt: 0 };
    try {
      const cached = JSON.parse(localStorage.getItem(standingKeyFor(uid)) || 'null');
      if (cached && typeof cached === 'object' && (!cached.userId || String(cached.userId).toLowerCase() === String(uid || activeScopeUid()).toLowerCase())) {
        return Object.assign(fresh, cached);
      }
    } catch (e) {}
    return fresh;
  }

  standing = loadStandingForScope(activeScopeUid());

  try {
    const cachedCos = JSON.parse(localStorage.getItem(PUBLIC_COSMETICS_CACHE_KEY) || 'null');
    if (Array.isArray(cachedCos)) {
      cachedCos.forEach(function (row) {
        if (!row) return;
        if (row.user_id) publicCosmeticsMap.set('uid:' + String(row.user_id).toLowerCase(), row);
        const uk = String(row.username || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
        const dk = String(row.display_name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
        if (uk) publicCosmeticsMap.set('u:' + uk, row);
        if (dk) publicCosmeticsMap.set('d:' + dk, row);
      });
    }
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
    const arr = readJsonLS(secretsKeyFor(), []);
    return Array.isArray(arr) ? arr : [];
  }

  function hasSecret(id) { return getSecretUnlocks().includes(id); }

  function getCelebratedState() {
    const st = readJsonLS(celebratedKeyFor(), null);
    if (st && typeof st === 'object') return st;
    return { seeded: true, maxMilestone: 0, bestRank: 999, secrets: [], perfectSims: [] };
  }

  function saveCelebratedState(st) { writeJsonLS(celebratedKeyFor(), st); }

  function readPrefs() {
    if (window.PortalPrefs && typeof window.PortalPrefs.loadPrefs === 'function') {
      return window.PortalPrefs.loadPrefs();
    }
    return readJsonLS('portal_prefs', {}) || {};
  }

  function isUiSoundsEnabled() {
    const p = readPrefs();
    return p.uiSounds !== false;
  }

  function playUiSound(kind) {
    if (!isUiSoundsEnabled()) return;
    if (window.PortalFocusAudio && typeof window.PortalFocusAudio.playUiSound === 'function') {
      window.PortalFocusAudio.playUiSound(kind);
    }
  }

  function writePrefsPatch(patch, opts) {
    const skipCloud = Boolean(opts && opts.skipCloud);
    let next;
    if (window.PortalPrefs && typeof window.PortalPrefs.updatePrefs === 'function') {
      _internalPrefsApply = true;
      try {
        next = window.PortalPrefs.updatePrefs(patch);
        applyActiveRewards(next);
        if (!skipCloud) syncPrefsToCloudIfAvailable(next);
      } finally {
        _internalPrefsApply = false;
      }
    } else {
      next = Object.assign({}, readPrefs(), patch);
      writeJsonLS('portal_prefs', next);
      applyActiveRewards(next);
    }
    if (
      !skipCloud &&
      patch &&
      (Object.prototype.hasOwnProperty.call(patch, 'avatarFrame') ||
        Object.prototype.hasOwnProperty.call(patch, 'userTitle') ||
        Object.prototype.hasOwnProperty.call(patch, 'nameEffect') ||
        Object.prototype.hasOwnProperty.call(patch, 'profileBanner') ||
        Object.prototype.hasOwnProperty.call(patch, 'chatAccent'))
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

  /* ==================== 4. REGRAS DE DESBLOQUEIO ==================== */

  function isRuleUnlocked(rule, itemId) {
    const pts = Number(standing.points) || 0;
    const rank = Number(standing.rank) || 999;
    switch (rule) {
      case 'free': return true;
      case 'secret': return Boolean(itemId && hasSecret(itemId));
      case 'm5_or_top3': return pts >= 5 || (rank >= 1 && rank <= 3);
      case 'm10_or_top3':
      case 'm15_or_top3': return pts >= 15 || (rank >= 1 && rank <= 3);
      case 'm20_or_top3':
      case 'm25_or_top3': return pts >= 25 || (rank >= 1 && rank <= 3);
      case 'm35_or_top3':
      case 'm40_or_top3': return pts >= 40 || (rank >= 1 && rank <= 3);
      case 'm50_or_top2':
      case 'm55_or_top2': return pts >= 55 || (rank >= 1 && rank <= 2);
      case 'm67_or_top2': return pts >= 67 || (rank >= 1 && rank <= 2);
      case 'm67_or_top1': return pts >= 67 || rank === 1;
      case 'm80_or_top2':
      case 'm105_or_top2': return pts >= 105 || (rank >= 1 && rank <= 2);
      case 'm80_or_top1':
      case 'm105_or_top1': return pts >= 105 || rank === 1;
      case 'm100_or_top2':
      case 'm150_or_top2': return pts >= 150 || (rank >= 1 && rank <= 2);
      case 'm100_or_top1':
      case 'm150_or_top1': return pts >= 150 || rank === 1;
      case 'exact_rank_3': return rank === 3;
      case 'exact_rank_2': return rank === 2;
      case 'top3_only': return rank >= 1 && rank <= 3;
      case 'top2_only': return rank >= 1 && rank <= 2;
      case 'top1_only': return rank === 1;
      case 'm100_only':
      case 'm150_only': return pts >= 150;
      default: return false;
    }
  }

  function getRuleLabel(rule) {
    switch (rule) {
      case 'free': return 'Livre';
      case 'secret': return 'Título Secreto';
      case 'm5_or_top3': return '5 pts (1.ª Faísca)';
      case 'm10_or_top3':
      case 'm15_or_top3': return '15 pts ou Top 3';
      case 'm20_or_top3':
      case 'm25_or_top3': return '25 pts ou Top 3';
      case 'm35_or_top3':
      case 'm40_or_top3': return '40 pts ou Top 3';
      case 'm50_or_top2':
      case 'm55_or_top2': return '55 pts ou Top 2';
      case 'm67_or_top2': return '67 pts ou Top 2';
      case 'm67_or_top1': return '67 pts ou 1.º Lugar';
      case 'm80_or_top2':
      case 'm105_or_top2': return '105 pts ou Top 2';
      case 'm80_or_top1':
      case 'm105_or_top1': return '105 pts ou 1.º Lugar';
      case 'm100_or_top2':
      case 'm150_or_top2': return '150 pts ou Top 2';
      case 'm100_or_top1':
      case 'm150_or_top1': return '150 pts ou 1.º Lugar';
      case 'exact_rank_3': return 'Exclusivo 3.º Lugar';
      case 'exact_rank_2': return 'Exclusivo 2.º Lugar';
      case 'top3_only': return 'Exclusivo Top 3';
      case 'top2_only': return 'Ativo no Top 2';
      case 'top1_only': return 'Exclusivo 1.º Lugar';
      case 'm100_only':
      case 'm150_only': return '150 pts (permanente)';
      default: return 'Bloqueado';
    }
  }

  function hasFullCustomStudio() { return isRuleUnlocked('m150_or_top1'); }

  function isAdminUser() {
    return Boolean(currentProfileObj && String(currentProfileObj.role || '').toLowerCase() === 'admin');
  }

  function getCutsceneEntries() {
    const pts = Number(standing.points) || 0;
    const rank = Number(standing.rank) || null;
    const cel = getCelebratedState();
    const secs = getSecretUnlocks();
    const hasNormalSecret = secs.some(function (id) { return id !== 'sec_stor67'; });
    const has67Secret = secs.includes('sec_stor67');
    const isMod = isAdminUser();

    const list = [
      { id: 'm5', tag: '5 pts', name: '1.ª Faísca', color: '#38bdf8', rarity: 'spark', unlocked: pts >= 5 },
      { id: 'm15', tag: '15 pts', name: 'Caloiro em Sintra', color: '#10b981', rarity: 'common', unlocked: pts >= 15 },
      { id: 'm25', tag: '25 pts', name: 'Pioneiro LTDIA', color: '#06b6d4', rarity: 'uncommon', unlocked: pts >= 25 },
      { id: 'm40', tag: '40 pts', name: 'Veterano do Hub', color: '#6366f1', rarity: 'rare', unlocked: pts >= 40 },
      { id: 'm55', tag: '55 pts', name: 'Especialista', color: '#d946ef', rarity: 'epic', unlocked: pts >= 55 },
      { id: 'm67', tag: '67 pts', name: 'Aura do Stor 67', color: '#f59e0b', rarity: 'mythic', unlocked: pts >= 67 },
      { id: 'm105', tag: '105 pts', name: 'Mestre da Turma', color: '#f97316', rarity: 'legendary', unlocked: pts >= 105 },
      { id: 'm150', tag: '150 pts', name: 'Lenda LTDIA', color: '#a855f7', rarity: 'transcendent', unlocked: pts >= 150 },
      { id: 'champion', tag: '1.º Lugar', name: 'Novo Campeão', color: '#fbbf24', rarity: 'podium', unlocked: rank === 1 || Number(cel.bestRank) === 1 },
      { id: 'perfect20', tag: '20/20', name: 'Perfeito 20/20', color: '#34d399', rarity: 'common', unlocked: Array.isArray(cel.perfectSims) && cel.perfectSims.length > 0 },
      { id: 'secret', tag: 'Secreto', name: 'Conquista Secreta', color: '#e879f9', rarity: 'secret', unlocked: hasNormalSecret },
    ];
    if (isMod || has67Secret) {
      list.push({ id: 'aura67', tag: 'Secreto 67', name: 'Easter Egg Stor 67', color: '#fbbf24', rarity: 'secret', unlocked: has67Secret });
    }
    return list;
  }

  /* ==================== 5. COSMÉTICOS PÚBLICOS (SUPABASE + CACHE) ==================== */

  function indexPublicCosmeticRow(row) {
    if (!row) return;
    const entry = {
      user_id: row.user_id || null,
      username: row.username || '',
      display_name: row.display_name || '',
      avatar_frame: row.avatar_frame || 'none',
      user_title: row.user_title || 'none',
      name_effect: row.name_effect || 'none',
      profile_banner: row.profile_banner || 'none',
      chat_accent: row.chat_accent || 'none',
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
      profile_banner: p.profileBanner || 'none',
      chat_accent: p.chatAccent || 'none',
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
          writeJsonLS(PUBLIC_COSMETICS_CACHE_KEY, res.data);
          if (currentUserId) {
            const uidLow = String(currentUserId).toLowerCase();
            const mine = publicCosmeticsMap.get('uid:' + uidLow);
            if (mine) {
              const cloudSecs = Array.isArray(mine.secret_unlocks) ? mine.secret_unlocks : [];
              const localSecs = getSecretUnlocks();
              const merged = Array.from(new Set(localSecs.concat(cloudSecs)));
              writeJsonLS(secretsKeyFor(uidLow), merged);

              // Sincronizar cosméticos públicos do perfil ativo a partir da cloud (sem vazar entre contas!)
              const curP = readPrefs();
              const hydratePatch = {};
              let needHydrate = false;
              const pairs = [
                ['avatarFrame', mine.avatar_frame || 'none'],
                ['userTitle', mine.user_title || 'none'],
                ['nameEffect', mine.name_effect || 'none'],
                ['profileBanner', mine.profile_banner || 'none'],
                ['chatAccent', mine.chat_accent || 'none'],
              ];
              pairs.forEach(function (pr) {
                if ((curP[pr[0]] || 'none') !== pr[1]) {
                  hydratePatch[pr[0]] = pr[1];
                  needHydrate = true;
                }
              });
              if (needHydrate) {
                writePrefsPatch(hydratePatch, { skipCloud: true });
              } else {
                applyActiveRewards(curP);
              }
            }
            try { window.dispatchEvent(new CustomEvent('ltdia:cosmetics-updated')); } catch (e) {}
          }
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
      const r = await window.PortalDB.client.rpc('set_my_cosmetics', {
        p_avatar_frame: p.avatarFrame || 'none',
        p_user_title: p.userTitle || 'none',
        p_name_effect: p.nameEffect || 'none',
        p_secret_unlocks: getSecretUnlocks(),
        p_profile_banner: p.profileBanner || 'none',
        p_chat_accent: p.chatAccent || 'none',
      });
      if (r && r.error && /function|argument|does not exist|schema cache/i.test(r.error.message || '')) {
        await window.PortalDB.client.rpc('set_my_cosmetics', {
          p_avatar_frame: p.avatarFrame || 'none',
          p_user_title: p.userTitle || 'none',
          p_name_effect: p.nameEffect || 'none',
          p_secret_unlocks: getSecretUnlocks(),
        });
      }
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
    const bannerId = (raw && raw.profile_banner) || 'none';
    const chatId = (raw && raw.chat_accent) || 'none';
    const frameObj = AVATAR_FRAMES.find(function (f) { return f.id === frameId; }) || AVATAR_FRAMES[0];
    const titleObj = TITLES.find(function (t) { return t.id === titleId; }) || TITLES[0];
    const effectObj = NAME_EFFECTS.find(function (e) { return e.id === effectId; }) || NAME_EFFECTS[0];
    const bannerObj = PROFILE_BANNERS.find(function (b) { return b.id === bannerId; }) || PROFILE_BANNERS[0];
    const chatObj = CHAT_ACCENTS.find(function (c) { return c.id === chatId; }) || CHAT_ACCENTS[0];
    return {
      frameId: frameObj.id,
      frameCls: frameObj.cls || '',
      frameLabel: frameObj.label,
      titleId: titleObj.id,
      titleLabel: titleObj.id !== 'none' ? titleObj.label : '',
      titleCat: titleObj.cat || 'milestone',
      effectId: effectObj.id,
      effectCls: effectObj.cls || '',
      effectLabel: effectObj.label,
      bannerId: bannerObj.id,
      bannerCls: bannerObj.cls || 'rw-banner-none',
      bannerLabel: bannerObj.label,
      chatAccentId: chatObj.id,
      chatAccentCls: chatObj.cls || '',
      secretsCount: raw && Array.isArray(raw.secret_unlocks) ? raw.secret_unlocks.length : 0,
    };
  }

  function getFrameClassFor(person) { return getCosmeticsFor(person).frameCls; }
  function getNameEffectClassFor(person) { return getCosmeticsFor(person).effectCls; }
  function getBannerClassFor(person) { return getCosmeticsFor(person).bannerCls; }
  function getChatAccentClassFor(person) { return getCosmeticsFor(person).chatAccentCls; }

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

  /* ==================== 6. CARTÃO DE INSPEÇÃO DE COLEGA (ZERO SPOILERS) ==================== */

  function ensureInspectDom() {
    if (inspectMounted) return;
    inspectMounted = true;
    const wrap = document.createElement('div');
    wrap.id = 'rw-inspect-backdrop';
    wrap.className = 'rw-inspect-backdrop hidden';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.innerHTML = '<div id="rw-inspect-card" class="rw-inspect-card"></div>';
    document.body.appendChild(wrap);

    wrap.addEventListener('click', function (e) {
      if (e.target === wrap || e.target.closest('#rw-inspect-close')) {
        wrap.classList.add('hidden');
        return;
      }
      if (e.target.closest('#rw-inspect-edit-me')) {
        wrap.classList.add('hidden');
        openRewardsModal('profile');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !wrap.classList.contains('hidden')) {
        wrap.classList.add('hidden');
      }
    });
  }

  function findPersonBoardRow(person) {
    if (!latestBoardCache || !Array.isArray(latestBoardCache.overall)) return { row: null, rank: null };
    const dk = normKey(person.display_name || person.name || person.author_name);
    const uk = normKey(person.username);
    const idx = latestBoardCache.overall.findIndex(function (r) {
      return (dk && (r.key === dk || normKey(r.display_name) === dk)) || (uk && normKey(r.username) === uk);
    });
    if (idx >= 0) {
      const row = latestBoardCache.overall[idx];
      return { row: row, rank: row.totalPoints > 0 ? (idx + 1) : null };
    }
    return { row: null, rank: null };
  }

  function findPublicProfile(person) {
    if (!person) return null;
    const uid = person.user_id || person.id;
    const dk = normKey(person.display_name || person.name || person.author_name);
    const uk = normKey(person.username);
    if (currentProfileObj) {
      if ((uid && currentProfileObj.id === uid) || (dk && normKey(currentProfileObj.display_name) === dk) || (uk && normKey(currentProfileObj.username) === uk)) {
        return currentProfileObj;
      }
    }
    for (let i = 0; i < knownPublicProfiles.length; i++) {
      const p = knownPublicProfiles[i];
      if ((uid && p.id === uid) || (dk && normKey(p.display_name) === dk) || (uk && normKey(p.username) === uk)) {
        return p;
      }
    }
    return null;
  }

  function openInspectModal(personInput) {
    if (!personInput) return;
    ensureInspectDom();
    playUiSound('inspect');

    const person = typeof personInput === 'string' ? { display_name: personInput } : Object.assign({}, personInput);
    const prof = findPublicProfile(person) || person;
    const cos = getCosmeticsFor(Object.assign({}, prof, person));
    const boardHit = findPersonBoardRow(Object.assign({}, prof, person));

    const name = prof.display_name || person.display_name || person.name || 'Colega';
    const handle = prof.username ? ('@' + prof.username) : '';
    const isMe = Boolean(
      (currentUserId && (prof.id === currentUserId || person.user_id === currentUserId)) ||
      (currentProfileObj && normKey(currentProfileObj.display_name) === normKey(name))
    );

    const pts = boardHit.row ? Number(boardHit.row.totalPoints) || 0 : (isMe ? (Number(standing.points) || 0) : null);
    const rank = boardHit.rank != null ? boardHit.rank : (isMe ? standing.rank : null);
    const rankLabel = rank === 1 ? '🥇 1.º' : (rank === 2 ? '🥈 2.º' : (rank === 3 ? '🥉 3.º' : (rank ? (rank + '.º') : '—')));

    const totalSecrets = TITLES.filter(function (t) { return t.cat === 'secret'; }).length;
    const secCount = isMe ? getSecretUnlocks().length : (Number(cos.secretsCount) || 0);

    const unlockedMs = pts != null ? MILESTONES.filter(function (m) { return pts >= m.pts; }) : [];

    const avBg = prof.avatar_bg || person.avatar_bg || '#2563eb';
    const avInner = prof.avatar_img
      ? ('<img src="' + esc(prof.avatar_img) + '" alt="">')
      : esc(prof.avatar_emoji || name.charAt(0).toUpperCase());

    const titleHtml = cos.titleLabel
      ? ('<span class="rw-title-badge' + (cos.titleCat === 'secret' ? ' is-secret' : (cos.titleCat === 'podium' ? ' is-podium' : '')) + '">' + (cos.titleCat === 'secret' ? '✦ ' : '') + esc(cos.titleLabel) + '</span>')
      : '';

    const msHtml = pts == null
      ? '<span style="font-size:0.75rem;color:var(--text-muted);">Abre o Pódio uma vez para sincronizar os pontos da turma.</span>'
      : (unlockedMs.length === 0
        ? '<span style="font-size:0.75rem;color:var(--text-muted);">Ainda a caminho da 1.ª Faísca (5 pts).</span>'
        : '<div class="rw-loot-chips">' + unlockedMs.map(function (m) {
            return '<span class="rw-loot-chip" style="cursor:default;"><span>' + m.icon + '</span><span>' + m.pts + ' pts · ' + esc(m.label) + '</span></span>';
          }).join('') + '</div>');

    // ZERO SPOILERS: nunca mostrar nomes de títulos secretos do colega!
    let secretsHtml = '';
    if (secCount === 0) {
      secretsHtml = '<span style="font-size:0.75rem;color:var(--text-muted);">Ainda sem títulos secretos descobertos.</span>';
    } else {
      const emblems = [];
      for (let i = 1; i <= secCount; i++) {
        emblems.push('<span class="rw-sealed-secret">✦ Secreto #' + i + '</span>');
      }
      secretsHtml =
        '<div class="rw-loot-chips">' + emblems.join('') + '</div>' +
        '<div style="font-size:0.71rem;color:var(--text-muted);">Nomes ocultos para não dar spoilers — descobre-os no Hub!</div>';
    }

    const card = document.getElementById('rw-inspect-card');
    card.innerHTML =
      '<div class="rw-inspect-hero ' + esc(cos.bannerCls) + '">' +
        '<button id="rw-inspect-close" type="button" class="rw-inspect-close" aria-label="Fechar">✕</button>' +
      '</div>' +
      '<div class="rw-inspect-body">' +
        '<div class="rw-inspect-identity">' +
          '<div class="rw-inspect-avatar ' + esc(cos.frameCls) + '" style="background:' + esc(avBg) + ';">' + avInner + '</div>' +
          '<div style="display:flex;gap:0.4rem;align-items:center;flex-wrap:wrap;padding-bottom:0.2rem;">' +
            (rank ? ('<span class="rw-rarity-pill r-podium">' + esc(rankLabel) + ' no Pódio</span>') : '') +
            (isMe ? '<button id="rw-inspect-edit-me" type="button" class="btn btn-primary btn-xs">★ Personalizar</button>' : '') +
          '</div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:0.24rem;">' +
          '<div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">' +
            '<strong class="' + esc(cos.effectCls) + '" style="font-size:1.18rem;font-weight:840;">' + esc(name) + '</strong>' +
            (handle ? ('<span style="font-size:0.78rem;color:var(--text-muted);">' + esc(handle) + '</span>') : '') +
          '</div>' +
          (titleHtml ? ('<div>' + titleHtml + '</div>') : '') +
        '</div>' +
        '<div class="rw-inspect-stats">' +
          '<div class="rw-inspect-stat"><strong>' + (pts != null ? formatPtsRw(pts) : '—') + '</strong><span>Pontos</span></div>' +
          '<div class="rw-inspect-stat"><strong>' + esc(rankLabel) + '</strong><span>Lugar</span></div>' +
          '<div class="rw-inspect-stat"><strong>' + (pts != null ? (unlockedMs.length + '/8') : '—') + '</strong><span>Marcos</span></div>' +
          '<div class="rw-inspect-stat"><strong style="color:#e879f9;">' + secCount + '/' + totalSecrets + '</strong><span>Secretos</span></div>' +
        '</div>' +
        '<div class="rw-inspect-section">' +
          '<strong style="font-size:0.78rem;">Marcos Conquistados</strong>' +
          msHtml +
        '</div>' +
        '<div class="rw-inspect-section">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">' +
            '<strong style="font-size:0.78rem;color:#f0abfc;">✦ Títulos Secretos</strong>' +
            '<span class="rw-rarity-pill r-secret">' + secCount + ' / ' + totalSecrets + '</span>' +
          '</div>' +
          secretsHtml +
        '</div>' +
      '</div>';

    document.getElementById('rw-inspect-backdrop').classList.remove('hidden');
  }

  /* ==================== 7. CUTSCENES PROGRESSIVAS SOL'S RNG + CONFETTI ==================== */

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
          try { writePrefsPatch(JSON.parse(patchStr)); playUiSound('equip'); } catch (err) {}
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
    for (let i = 0; i < 120; i++) {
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

  function playEpicSecretCutscene(ov, ev, isGold, finish) {
    const tier = isGold ? 'aura67' : 'secret';
    ov.className = 'rw-rng-overlay tier-' + tier + (isGold ? ' is-gold' : '');
    ov.style.removeProperty('--rng-c');
    ov.style.removeProperty('--rng-c2');

    const kickerTxt = ev.cutsceneKicker || (isGold ? '✦ EASTER EGG LENDÁRIO · STOR 67 ✦' : '✦ CONQUISTA SECRETA DESBLOQUEADA ✦');
    ov.innerHTML =
      '<canvas id="rw-rng-canvas" class="rw-rng-canvas"></canvas>' +
      '<div id="rw-sec-godrays" class="rw-sec-godrays"></div>' +
      '<div id="rw-sec-slash" class="rw-sec-slash"></div>' +
      '<div class="rw-rng-stage">' +
        '<div id="rw-sec-seal" class="rw-sec-seal-wrap">' +
          '<div class="rw-sec-oct-outer"></div>' +
          '<div class="rw-sec-oct-inner"></div>' +
          '<div class="rw-sec-diamond"></div>' +
          '<div class="rw-sec-emblem">' + (isGold ? '67' : '✦') + '</div>' +
        '</div>' +
      '</div>' +
      '<div id="rw-sec-status" class="rw-sec-status">A DETETAR ANOMALIA...</div>' +
      '<div id="rw-rng-flash" class="rw-rng-flash"></div>' +
      '<div id="rw-rng-reveal" class="rw-rng-reveal">' +
        '<div class="rw-rng-reveal-kicker">' + esc(kickerTxt) + '</div>' +
        '<div class="rw-rng-reveal-title">' + esc(ev.title || 'SECRETO DESCOBERTO') + '</div>' +
        '<div class="rw-rng-reveal-sub">' + esc(ev.subtitle || '') + '</div>' +
      '</div>' +
      '<button id="rw-rng-skip" type="button" class="rw-rng-skip">Saltar ⏭</button>';

    ov.onclick = function (e) {
      if (e.target.closest('#rw-rng-skip')) finish();
    };

    // Áudio cinematográfico 3 Atos (6.8s)
    if (window.PortalFocusAudio && typeof window.PortalFocusAudio.playSecretCutsceneAudio === 'function') {
      window.PortalFocusAudio.playSecretCutsceneAudio(isGold);
    }

    // Motor Canvas 60fps dedicado: Runas em espiral + Raios elétricos + Estilhaços + Explosão Supernova!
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

      const pal = isGold
        ? ['#fbbf24', '#fde047', '#38bdf8', '#f59e0b', '#ffffff']
        : ['#e879f9', '#c084fc', '#38bdf8', '#f472b6', '#ffffff'];
      const runeChars = isGold
        ? ['6', '7', '✦', '◈', '⟐', '⚡', '★']
        : ['✦', '◈', '⟐', '⬡', 'Ω', '§', '❖', '?'];

      let phase = 1; // 1 = vortex+runes, 2 = cracks+lightning, 3 = collapse, 4 = burst+slowmo
      const dust = [];
      for (let i = 0; i < 130; i++) {
        dust.push({
          ang: Math.random() * Math.PI * 2,
          dist: 50 + Math.random() * maxR,
          spd: 2.2 + Math.random() * 5.2,
          sz: 1.2 + Math.random() * 2.5,
          col: pal[i % pal.length],
        });
      }
      const runes = [];
      for (let i = 0; i < 24; i++) {
        runes.push({
          ang: (i / 24) * Math.PI * 2 + Math.random() * 0.3,
          dist: 120 + Math.random() * (maxR * 0.85),
          spd: 1.5 + Math.random() * 2.6,
          ch: runeChars[i % runeChars.length],
          sz: 13 + Math.random() * 14,
          col: pal[i % pal.length],
        });
      }
      const shards = [];
      const rings = [];

      function spawnShockwave(intensity) {
        rings.push({ r: 24, max: maxR * (0.45 + intensity * 0.25), alpha: 0.95, lw: 3 + intensity * 2, col: pal[intensity % pal.length] });
        const nShards = 18 + intensity * 12;
        for (let i = 0; i < nShards; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 6 + Math.random() * (9 + intensity * 4);
          shards.push({
            x: cx, y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            sz: 4 + Math.random() * 7,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.3,
            alpha: 1,
            col: pal[i % pal.length],
            drag: 0.96,
          });
        }
      }

      function spawnGrandBurst() {
        rings.push({ r: 16, max: maxR * 1.25, alpha: 1, lw: 8, col: '#ffffff' });
        rings.push({ r: 10, max: maxR * 1.1, alpha: 0.9, lw: 5, col: pal[0] });
        for (let i = 0; i < 180; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 4 + Math.random() * 22;
          shards.push({
            x: cx, y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            sz: 2.2 + Math.random() * 6.5,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.22,
            alpha: 1,
            col: pal[i % pal.length],
            drag: 0.955,
            isStreak: i % 3 === 0,
          });
        }
      }

      function drawLightningBolt(angle, length, col) {
        c2.save();
        c2.strokeStyle = col;
        c2.lineWidth = 1.6;
        c2.shadowColor = col;
        c2.shadowBlur = 14;
        c2.beginPath();
        let px = cx + Math.cos(angle) * 42;
        let py = cy + Math.sin(angle) * 42;
        c2.moveTo(px, py);
        const steps = 7;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const jitter = (Math.random() - 0.5) * 34;
          const nx = cx + Math.cos(angle) * (42 + length * t) - Math.sin(angle) * jitter;
          const ny = cy + Math.sin(angle) * (42 + length * t) + Math.cos(angle) * jitter;
          c2.lineTo(nx, ny);
        }
        c2.stroke();
        c2.restore();
      }

      let frameTick = 0;
      function tickSecretCanvas() {
        frameTick++;
        c2.clearRect(0, 0, w, h);

        if (phase <= 3) {
          const spin = phase === 3 ? 0.085 : (phase === 2 ? 0.042 : 0.022);
          const pullMul = phase === 3 ? 3.2 : (phase === 2 ? 1.65 : 1.0);
          for (let i = 0; i < dust.length; i++) {
            const d = dust[i];
            d.dist -= d.spd * pullMul;
            d.ang += spin;
            if (d.dist < 12) {
              d.dist = maxR * (0.65 + Math.random() * 0.35);
              d.ang = Math.random() * Math.PI * 2;
            }
            const x = cx + Math.cos(d.ang) * d.dist;
            const y = cy + Math.sin(d.ang) * d.dist;
            c2.globalAlpha = Math.min(1, d.dist / 150) * 0.9;
            c2.fillStyle = d.col;
            c2.beginPath();
            c2.arc(x, y, d.sz, 0, Math.PI * 2);
            c2.fill();
          }

          // Runas arcanas a rodar para o selo
          c2.textAlign = 'center';
          c2.textBaseline = 'middle';
          for (let i = 0; i < runes.length; i++) {
            const r = runes[i];
            r.dist -= r.spd * pullMul;
            r.ang -= spin * 0.72;
            if (r.dist < 28) {
              r.dist = maxR * (0.68 + Math.random() * 0.32);
              r.ang = Math.random() * Math.PI * 2;
            }
            const x = cx + Math.cos(r.ang) * r.dist;
            const y = cy + Math.sin(r.ang) * r.dist;
            c2.globalAlpha = Math.min(0.82, r.dist / 220);
            c2.fillStyle = r.col;
            c2.font = '700 ' + Math.round(r.sz) + 'px ui-monospace, monospace';
            c2.fillText(r.ch, x, y);
          }

          // Raios elétricos dimensionais intermitentes
          const boltChance = phase === 2 ? 0.45 : (phase === 3 ? 0.75 : 0.16);
          if (Math.random() < boltChance) {
            const bolts = phase === 2 ? 2 : (phase === 3 ? 3 : 1);
            for (let b = 0; b < bolts; b++) {
              c2.globalAlpha = 0.75;
              drawLightningBolt(Math.random() * Math.PI * 2, 160 + Math.random() * (maxR * 0.55), pal[(frameTick + b) % pal.length]);
            }
          }
        }

        // Ondas de choque expansivas
        for (let i = rings.length - 1; i >= 0; i--) {
          const rg = rings[i];
          rg.r += (rg.max - rg.r) * 0.14 + 7;
          rg.alpha -= 0.028;
          if (rg.alpha <= 0) { rings.splice(i, 1); continue; }
          c2.save();
          c2.globalAlpha = rg.alpha;
          c2.strokeStyle = rg.col;
          c2.lineWidth = rg.lw;
          c2.shadowColor = rg.col;
          c2.shadowBlur = 18;
          c2.beginPath();
          c2.arc(cx, cy, rg.r, 0, Math.PI * 2);
          c2.stroke();
          c2.restore();
        }

        // Estilhaços cristalinos & partículas da explosão final (câmara lenta)
        for (let i = shards.length - 1; i >= 0; i--) {
          const s = shards[i];
          s.x += s.vx;
          s.y += s.vy;
          s.vx *= s.drag;
          s.vy *= s.drag;
          s.rot += s.vrot;
          s.alpha -= (phase === 4 ? 0.0055 : 0.018);
          if (s.alpha <= 0) { shards.splice(i, 1); continue; }
          c2.save();
          c2.globalAlpha = Math.max(0, s.alpha);
          c2.translate(s.x, s.y);
          c2.rotate(s.rot);
          c2.fillStyle = s.col;
          if (s.isStreak) {
            c2.fillRect(-s.sz * 1.8, -1.2, s.sz * 3.6, 2.4);
          } else {
            // Losango cristalino
            c2.beginPath();
            c2.moveTo(0, -s.sz);
            c2.lineTo(s.sz * 0.65, 0);
            c2.lineTo(0, s.sz);
            c2.lineTo(-s.sz * 0.65, 0);
            c2.closePath();
            c2.fill();
          }
          c2.restore();
        }

        c2.globalAlpha = 1;
        rngRaf = requestAnimationFrame(tickSecretCanvas);
      }
      rngRaf = requestAnimationFrame(tickSecretCanvas);

      // Coreografia temporal sincronizada com o Áudio 3 Atos
      const statusEl = function () { return document.getElementById('rw-sec-status'); };
      const sealEl = function () { return document.getElementById('rw-sec-seal'); };

      rngTimers.push(setTimeout(function () {
        const st = statusEl();
        if (st) st.textContent = isGold ? 'ASSINATURA 0x67 DETETADA...' : 'ARQUIVO CLASSIFICADO ENCONTRADO';
      }, 950));

      // Impacto 1 (1.90s)
      rngTimers.push(setTimeout(function () {
        phase = 2;
        spawnShockwave(1);
        const s = sealEl();
        if (s) s.classList.add('is-crack-1');
        const st = statusEl();
        if (st) st.textContent = 'A QUEBRAR SELO · [ 1 / 3 ]';
        ov.classList.remove('is-micro-shake'); void ov.offsetWidth; ov.classList.add('is-micro-shake');
      }, 1900));

      // Impacto 2 (2.45s)
      rngTimers.push(setTimeout(function () {
        spawnShockwave(2);
        const s = sealEl();
        if (s) s.classList.add('is-crack-2');
        const st = statusEl();
        if (st) st.textContent = 'A QUEBRAR SELO · [ 2 / 3 ]';
        ov.classList.remove('is-micro-shake'); void ov.offsetWidth; ov.classList.add('is-micro-shake');
      }, 2450));

      // Impacto 3 (2.95s) + Slash dimensional
      rngTimers.push(setTimeout(function () {
        spawnShockwave(3);
        const s = sealEl();
        if (s) s.classList.add('is-crack-3');
        const sl = document.getElementById('rw-sec-slash');
        if (sl) sl.classList.add('is-go');
        const st = statusEl();
        if (st) st.textContent = 'SELO ROMPIDO · RUPTURA DIMENSIONAL!';
        ov.classList.remove('is-micro-shake'); void ov.offsetWidth; ov.classList.add('is-micro-shake');
      }, 2950));

      // Implosão para o ponto de silêncio (3.28s)
      rngTimers.push(setTimeout(function () {
        phase = 3;
        const s = sealEl();
        if (s) s.classList.add('is-implode');
      }, 3280));

      // ATO 3: EXPLOSÃO SUPER-RARA + REVELAÇÃO DO TÍTULO SECRETO (3.55s -> 6.85s = 3.3s de leitura!)
      rngTimers.push(setTimeout(function () {
        phase = 4;
        spawnGrandBurst();
        const s = sealEl();
        if (s) s.classList.add('is-gone');
        const st = statusEl();
        if (st) st.classList.add('is-hide');
        const gr = document.getElementById('rw-sec-godrays');
        if (gr) gr.classList.add('is-go');
        const fl = document.getElementById('rw-rng-flash');
        if (fl) fl.classList.add('is-go');
        const rev = document.getElementById('rw-rng-reveal');
        if (rev) rev.classList.add('is-show');
        ov.classList.remove('is-micro-shake', 'is-heavy-shake');
        void ov.offsetWidth;
        ov.classList.add('is-heavy-shake');
      }, 3550));

      rngTimers.push(setTimeout(finish, 6850));
    } else {
      rngTimers.push(setTimeout(finish, 2400));
    }
  }

  function playCinematicCutscene(ev, onComplete) {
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
    const tier = ev.cutsceneTier || (ev.kind === 'aura67' ? 'aura67' : 'secret');
    if (tier === 'secret' || tier === 'aura67') {
      let finishedSec = false;
      const finishSec = function () {
        if (finishedSec) return;
        finishedSec = true;
        stopRngCutscene();
        onComplete();
      };
      playEpicSecretCutscene(ov, ev, tier === 'aura67', finishSec);
      return;
    }

    // Tempos progressivos v2: build-up diferenciado + 2.2s a 3.2s de leitura confortável do título!
    const cfgMap = {
      m5: { flashAt: 720, endAt: 2650, count: 40, shake: false, kicker: '⚡ INICIAÇÃO · 1.ª FAÍSCA · 5 PTS ⚡' },
      m15: { flashAt: 920, endAt: 3250, count: 44, shake: false, kicker: '✦ COMUM · MARCO 15 PTS ✦' },
      m25: { flashAt: 1560, endAt: 4150, count: 65, shake: false, kicker: '✦ INCOMUM · EXPRESSO DA CP · 25 PTS ✦' },
      m40: { flashAt: 2020, endAt: 4750, count: 82, shake: false, kicker: '✦ RARO · HORIZONTE SYNTHWAVE · 40 PTS ✦' },
      m55: { flashAt: 2580, endAt: 5450, count: 115, shake: true, kicker: '✦ ÉPICO · SUPERNOVA · 55 PTS ✦' },
      m67: { flashAt: 2880, endAt: 6450, count: 135, shake: true, kicker: '✦ MÍTICO · AURA DO STOR 67 ✦' },
      m105: { flashAt: 3450, endAt: 6750, count: 145, shake: true, kicker: '✦ LENDÁRIO · LIGHTS OUT F1 · 105 PTS ✦' },
      m150: { flashAt: 4180, endAt: 7950, count: 185, shake: true, kicker: '✦ TRANSCENDENTE · ECLIPSE LENDA 150 PTS ✦' },
      champion: { flashAt: 1180, endAt: 3750, count: 95, shake: true, kicker: '👑 NOVO CAMPEÃO · 1.º LUGAR 👑' },
      perfect20: { flashAt: 760, endAt: 2950, count: 80, shake: false, kicker: '⚡ PERFEITO · 20 / 20 ⚡' },
      aura67: { flashAt: 1850, endAt: 4350, count: 105, shake: true, kicker: '✦ EASTER EGG LENDÁRIO ✦' },
      secret: { flashAt: 1850, endAt: 4250, count: 88, shake: false, kicker: '✦ TÍTULO SECRETO DESCOBERTO ✦' },
    };
    const cfg = cfgMap[tier] || cfgMap.secret;
    const isGold = tier === 'aura67' || tier === 'm67' || tier === 'champion';

    let extraBg = '';
    if (tier === 'm25' || tier === 'm105') {
      extraBg += '<div class="rw-rng-speed-wrap">';
      for (let s = 0; s < 14; s++) {
        extraBg += '<div class="rw-rng-speedline" style="top:' + (5 + s * 7) + '%;animation-delay:' + (s * 0.065).toFixed(2) + 's;"></div>';
      }
      extraBg += '</div>';
    }
    if (tier === 'm40') {
      extraBg += '<div class="rw-rng-grid-floor"></div>';
    }
    if (tier === 'm67') {
      extraBg += '<div id="rw-rng-67-ghost" class="rw-rng-67-ghost">67</div>';
      extraBg += '<div id="rw-rng-glitch-code" class="rw-rng-glitch-code">ERR://AURA_OVERFLOW · 0x67 · OVERRIDE</div>';
    }
    if (tier === 'm105') {
      extraBg += '<div id="rw-rng-f1-checkers" class="rw-rng-f1-checkers"></div>';
      extraBg += '<div id="rw-rng-f1-gantry" class="rw-rng-f1-gantry">' +
        '<span class="rw-rng-f1-light" data-f1="1"></span>' +
        '<span class="rw-rng-f1-light" data-f1="2"></span>' +
        '<span class="rw-rng-f1-light" data-f1="3"></span>' +
        '<span class="rw-rng-f1-light" data-f1="4"></span>' +
        '<span class="rw-rng-f1-light" data-f1="5"></span>' +
      '</div>';
    }
    if (tier === 'm150') {
      extraBg += '<div class="rw-rng-godrays"></div>';
    }

    let stageInner = '';
    if (tier === 'champion') {
      stageInner = '<div class="rw-rng-crown">👑</div><div class="rw-rng-ring r1"></div><div class="rw-rng-ring r2"></div>';
    } else if (tier === 'm25') {
      // Comboio da CP: faróis gémeos a aproximar-se no túnel
      stageInner =
        '<div class="rw-rng-ring r1"></div><div class="rw-rng-ring r2"></div>' +
        '<div class="rw-rng-train-lights"><span class="rw-rng-train-lamp"></span><span class="rw-rng-train-lamp"></span></div>';
    } else if (tier === 'm40') {
      // Synthwave 84: sol retro partido + anéis giroscópicos
      stageInner =
        '<div class="rw-rng-gyro-a"></div><div class="rw-rng-gyro-b"></div>' +
        '<div class="rw-rng-synth-sun"></div>';
    } else if (tier === 'm55') {
      // Supernova: buraco negro que colapsa e explode
      stageInner =
        '<div class="rw-rng-ring r1"></div><div class="rw-rng-ring r2"></div><div class="rw-rng-ring r3"></div>' +
        '<div class="rw-rng-gyro-a"></div>' +
        '<div class="rw-rng-blackhole"></div>';
    } else if (tier === 'm150') {
      // Eclipse Transcendente em 3 Atos
      stageInner =
        '<div class="rw-rng-ring r1"></div><div class="rw-rng-ring r2"></div><div class="rw-rng-ring r3"></div>' +
        '<div class="rw-rng-gyro-a"></div><div class="rw-rng-gyro-b"></div>' +
        '<div class="rw-rng-eclipse" style="animation-duration:4.25s;"></div>';
    } else {
      // Estrela Sol's RNG (m10, m67 fakeout, m80 F1, perfect20, secret, aura67)
      const need8pt = tier === 'm67' || tier === 'm105';
      const needGyro = tier === 'm67';
      stageInner =
        '<div class="rw-rng-ring r1"></div>' +
        (tier !== 'm15' && tier !== 'm5' ? '<div class="rw-rng-ring r2"></div>' : '') +
        (need8pt || tier === 'secret' || tier === 'aura67' ? '<div class="rw-rng-ring r3"></div>' : '') +
        (needGyro ? '<div class="rw-rng-gyro-a"></div><div class="rw-rng-gyro-b"></div>' : '') +
        '<div class="rw-rng-star-wrap" style="animation-duration:' + ((cfg.flashAt + 220) / 1000).toFixed(2) + 's;">' +
          '<div class="rw-rng-halo"></div>' +
          '<div class="rw-rng-ray-h"></div>' +
          '<div class="rw-rng-ray-v"></div>' +
          (need8pt ? '<div class="rw-rng-star-diag-a"></div><div class="rw-rng-star-diag-b"></div>' : '') +
          '<div class="rw-rng-core"></div>' +
        '</div>';
    }

    const cssTierMap = { m15: 'm10', m25: 'm20', m40: 'm35', m55: 'm50', m105: 'm80', m150: 'm100' };
    ov.className = 'rw-rng-overlay tier-' + (cssTierMap[tier] || tier) + (isGold ? ' is-gold' : '');
    if (tier === 'm67') {
      // Arranca disfarçado de marco Comum ciano (fake-out!)
      ov.style.setProperty('--rng-c', '#06b6d4');
      ov.style.setProperty('--rng-c2', '#38bdf8');
    } else {
      ov.style.removeProperty('--rng-c');
      ov.style.removeProperty('--rng-c2');
    }

    ov.innerHTML =
      '<canvas id="rw-rng-canvas" class="rw-rng-canvas"></canvas>' +
      extraBg +
      '<div class="rw-rng-stage">' + stageInner + '</div>' +
      '<div id="rw-rng-flash" class="rw-rng-flash"></div>' +
      '<div id="rw-rng-reveal" class="rw-rng-reveal">' +
        '<div class="rw-rng-reveal-kicker">' + esc(ev.cutsceneKicker || cfg.kicker) + '</div>' +
        '<div class="rw-rng-reveal-title">' + esc(ev.title || 'DESBLOQUEADO') + '</div>' +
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
      const colorSets = {
        m5: ['#38bdf8', '#22d3ee', '#bae6fd', '#ffffff'],
        m15: ['#10b981', '#34d399', '#a7f3d0', '#ffffff'],
        m25: ['#06b6d4', '#38bdf8', '#bae6fd', '#ffffff'],
        m40: ['#6366f1', '#ff2a85', '#00f0ff', '#fde047'],
        m55: ['#d946ef', '#a855f7', '#f472b6', '#ffffff'],
        m67: ['#fbbf24', '#38bdf8', '#fde047', '#ffffff'],
        m105: ['#ef4444', '#f97316', '#fbbf24', '#ffffff'],
        m150: ['#38bdf8', '#a855f7', '#ec4899', '#fbbf24', '#34d399', '#ffffff'],
        champion: ['#fbbf24', '#fde047', '#f97316', '#ffffff'],
        perfect20: ['#10b981', '#fde047', '#ffffff'],
        aura67: ['#fbbf24', '#38bdf8', '#ffffff'],
        secret: ['#c084fc', '#38bdf8', '#f0abfc', '#ffffff'],
      };
      const pal = colorSets[tier] || colorSets.secret;
      const spiralSpin = (tier === 'm55' || tier === 'm150') ? 0.036 : (tier === 'm67' ? 0.018 : 0.009);
      const dots = [];
      for (let i = 0; i < cfg.count; i++) {
        dots.push({
          ang: Math.random() * Math.PI * 2,
          dist: 55 + Math.random() * maxR,
          speed: 2.4 + Math.random() * (tier === 'm150' ? 8.2 : 5.6),
          size: 1.3 + Math.random() * 2.8,
          col: pal[i % pal.length],
        });
      }
      function tickStars() {
        c2.clearRect(0, 0, w, h);
        for (let i = 0; i < dots.length; i++) {
          const d = dots[i];
          d.dist -= d.speed;
          d.ang += spiralSpin;
          if (d.dist < 10) {
            d.dist = maxR * (0.65 + Math.random() * 0.35);
            d.ang = Math.random() * Math.PI * 2;
          }
          const x = cx + Math.cos(d.ang) * d.dist;
          const y = cy + Math.sin(d.ang) * d.dist;
          c2.globalAlpha = Math.min(1, d.dist / 160) * 0.88;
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

    if (window.PortalFocusAudio) {
      if (tier === 'secret' || tier === 'aura67') {
        if (typeof window.PortalFocusAudio.playSecretCutsceneAudio === 'function') {
          window.PortalFocusAudio.playSecretCutsceneAudio(tier === 'aura67');
        }
      } else if (typeof window.PortalFocusAudio.playMilestoneCutsceneAudio === 'function') {
        window.PortalFocusAudio.playMilestoneCutsceneAudio(tier);
      }
    }

    // Coreografia especial Fake-out 67 (glitch longo 1.12s -> 2.65s para máximo suspense!)
    if (tier === 'm67') {
      rngTimers.push(setTimeout(function () {
        ov.classList.add('is-fakeout-glitch');
        const gc = document.getElementById('rw-rng-glitch-code');
        if (gc) gc.classList.add('is-show');
      }, 1120));
      rngTimers.push(setTimeout(function () {
        ov.classList.remove('is-fakeout-glitch');
        const gc = document.getElementById('rw-rng-glitch-code');
        if (gc) gc.classList.remove('is-show');
        ov.style.setProperty('--rng-c', '#f59e0b');
        ov.style.setProperty('--rng-c2', '#38bdf8');
        const g67 = document.getElementById('rw-rng-67-ghost');
        if (g67) g67.classList.add('is-show');
      }, 2660));
    }

    // Coreografia especial 5 luzes F1 + pausa de partida + bandeira axadrezada (Marco 80)
    if (tier === 'm105') {
      [250, 780, 1310, 1840, 2370].forEach(function (ms, idx) {
        rngTimers.push(setTimeout(function () {
          const l = ov.querySelector('[data-f1="' + (idx + 1) + '"]');
          if (l) l.classList.add('is-lit');
        }, ms));
      });
      rngTimers.push(setTimeout(function () {
        const g = document.getElementById('rw-rng-f1-gantry');
        const ck = document.getElementById('rw-rng-f1-checkers');
        if (g) g.classList.add('is-go');
        if (ck) ck.classList.add('is-go');
      }, 3250));
    }

    // Flash + Shake + Revelação do Título (com 2.2s a 3.2s de leitura confortável!)
    rngTimers.push(setTimeout(function () {
      const fl = document.getElementById('rw-rng-flash');
      const rev = document.getElementById('rw-rng-reveal');
      if (fl) fl.classList.add('is-go');
      if (rev) rev.classList.add('is-show');
      if (cfg.shake) {
        ov.classList.remove('is-shaking');
        void ov.offsetWidth;
        ov.classList.add('is-shaking');
      }
    }, cfg.flashAt));

    rngTimers.push(setTimeout(finish, cfg.endAt));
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
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">' +
        '<span class="rw-cel-kicker">' + esc(ev.kicker || 'NOVA RECOMPENSA!') + '</span>' +
        (ev.rarity ? rarityPillHtml(ev.rarity) : '') +
      '</div>' +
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
    if (ev.cutscene || ev.cutsceneTier || ev.kind === 'secret') {
      playCinematicCutscene(ev, function () {
        if (ev.cutsceneOnly) {
          celebrationActive = false;
          if (celebrationQueue.length > 0) setTimeout(showNextCelebration, 220);
        } else {
          presentCelebrationCard(ev, true);
        }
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

  function replayMilestoneCutscene(pts) {
    const m = MILESTONES.find(function (x) { return x.pts === Number(pts); });
    if (!m) return;
    if (!isAdminUser() && (Number(standing.points) || 0) < m.pts) return;
    enqueueCelebration({
      kind: m.aura67 ? 'aura67' : 'milestone',
      cutscene: true,
      cutsceneTier: m.tier,
      rarity: m.rarity,
      kicker: '▶ REVER MARCO · ' + m.pts + ' PTS',
      icon: m.icon,
      title: 'Marco "' + m.label + '" (' + m.pts + ' pts)',
      subtitle: 'Recompensas permanentes desbloqueadas neste marco:',
      loot: m.loot,
      howto: m.howto,
      defaultTab: m.defaultTab || 'profile',
      quickEquip: null,
    });
  }

  function replaySecretCutscene(secretId) {
    const meta = TITLES.find(function (t) { return t.id === secretId && t.cat === 'secret'; });
    if (!meta) return;
    if (!isAdminUser() && !hasSecret(secretId)) return;
    const is67 = secretId === 'sec_stor67';
    enqueueCelebration({
      kind: is67 ? 'aura67' : 'secret',
      cutscene: true,
      cutsceneTier: is67 ? 'aura67' : 'secret',
      rarity: 'secret',
      kicker: is67 ? '▶ REVER · EASTER EGG DO STOR 67' : '▶ REVER · TÍTULO SECRETO',
      icon: is67 ? '✨' : '🔮',
      title: '"' + meta.label + '"',
      subtitle: meta.hint || 'Conquista secreta desbloqueada!',
      loot: ['Título Secreto Permanente: ' + meta.label],
      howto: 'Equipa em ★ Recompensas → Perfil & Estilo → Títulos Secretos.',
      defaultTab: 'profile',
      quickEquip: { userTitle: secretId },
      equipLabel: '⚡ Equipar Agora',
    });
  }

  /* ==================== 8. MOTOR DE TÍTULOS SECRETOS (15 SECRETOS) ==================== */

  function unlockSecret(secretId, reasonText) {
    // Títulos Secretos desbloqueiam a partir da 1.ª Faísca (5 pontos no Pódio)
    if ((Number(standing.points) || 0) < 5) return false;
    const meta = TITLES.find(function (t) { return t.id === secretId && t.cat === 'secret'; });
    if (!meta) return false;
    const list = getSecretUnlocks();
    if (list.includes(secretId)) return false;

    list.push(secretId);
    writeJsonLS(secretsKeyFor(), list);

    const cel = getCelebratedState();
    if (!Array.isArray(cel.secrets)) cel.secrets = [];
    if (!cel.secrets.includes(secretId)) cel.secrets.push(secretId);
    saveCelebratedState(cel);
    saveMyCosmeticsToCloud(readPrefs());

    const is67 = secretId === 'sec_stor67';
    enqueueCelebration({
      kind: is67 ? 'aura67' : 'secret',
      cutscene: true,
      cutsceneTier: is67 ? 'aura67' : 'secret',
      rarity: 'secret',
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

    // Meta-secreto: "Caçador de Segredos" ao atingir 5 secretos diferentes!
    if (secretId !== 'sec_cacador' && list.length >= 5 && !list.includes('sec_cacador')) {
      setTimeout(function () {
        unlockSecret('sec_cacador', 'Desbloqueaste 5 títulos secretos diferentes no LTDIA Hub!');
      }, 300);
    }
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

  function trackDailyStreak() {
    try {
      const d = new Date();
      const today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      const y = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
      const yesterday = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
      const st = readJsonLS(streakKeyFor(), { lastDay: '', count: 0 });
      if (st.lastDay === today) return;
      if (st.lastDay === yesterday) st.count = (Number(st.count) || 0) + 1;
      else st.count = 1;
      st.lastDay = today;
      writeJsonLS(streakKeyFor(), st);
      if (st.count >= 5) {
        unlockSecret('sec_fielhub', 'Abriste o LTDIA Hub em ' + st.count + ' dias seguidos!');
      }
    } catch (e) {}
  }

  function trackChatMessage() {
    const stats = readJsonLS(statsKeyFor(), { simCounts: {}, fadSims: [], progQs: 0, chatMsgs: 0 });
    stats.chatMsgs = (Number(stats.chatMsgs) || 0) + 1;
    writeJsonLS(statsKeyFor(), stats);
    if (stats.chatMsgs >= 25) {
      unlockSecret('sec_conversa', 'Enviaste ' + stats.chatMsgs + ' mensagens no Chat da Turma!');
    }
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

  function trackGuide100(guideId, meta) {
    checkNightOwlSecret();
    if (guideId && guideId !== 'template' && guideId !== '_template') {
      unlockSecret('sec_maratonista', 'Concluíste um Ultimate Guia a 100% (+5 pts no Pódio)!');
      if (meta && Number(meta.spanHours) >= 72) {
        unlockSecret('sec_onepiece', 'Concluíste finalmente um Ultimate Guia começado há mais de 3 dias — o One Piece existe!');
      }
    }
  }

  function hasAssessmentWithin24h() {
    const list = readJsonLS(TIMELINE_CACHE_KEY, []);
    if (!Array.isArray(list) || !list.length) return false;
    const now = Date.now();
    const horizon = 24 * 60 * 60 * 1000;
    return list.some(function (ms) {
      const t = Number(ms);
      return Number.isFinite(t) && t >= now && (t - now) <= horizon;
    });
  }

  function trackSimulatorAttempt(info) {
    if (!info || typeof info !== 'object') return;
    checkNightOwlSecret();
    const stats = readJsonLS(statsKeyFor(), { simCounts: {}, fadSims: [], progQs: 0, chatMsgs: 0 });
    const sid = String(info.simId || info.storageKey || 'sim');
    const course = String(info.courseId || '').toLowerCase();
    const pct = Number(info.pct);
    const totalQ = Number(info.totalQuestions) || 0;
    const durationSec = Number(info.durationSec) || 0;

    stats.simCounts[sid] = (Number(stats.simCounts[sid]) || 0) + 1;
    if (course === 'fad' && !stats.fadSims.includes(sid)) stats.fadSims.push(sid);
    if (course === 'prog' && totalQ > 0) stats.progQs = (Number(stats.progQs) || 0) + totalQ;
    writeJsonLS(statsKeyFor(), stats);

    // Cutscene rápida "PERFEITO · 20/20" na 1.ª vez que tira 100% num simulador (>= 10 perguntas)
    if (Number.isFinite(pct) && pct >= 100 && totalQ >= 10) {
      const cel = getCelebratedState();
      if (!Array.isArray(cel.perfectSims)) cel.perfectSims = [];
      if (!cel.perfectSims.includes(sid)) {
        cel.perfectSims.push(sid);
        saveCelebratedState(cel);
        if (window.PortalDB && typeof window.PortalDB.logPulseEvent === 'function') {
          window.PortalDB.logPulseEvent({
            actionType: 'perfeito',
            summary: 'tirou 20/20 (' + totalQ + '/' + totalQ + ') num simulador' + (course ? (' de ' + course.toUpperCase()) : '') + '!',
            courseId: course || null,
            courseSigla: course ? course.toUpperCase() : null,
            section: 'testes',
            contextLabel: 'p20_' + sid,
          });
        }
        enqueueCelebration({
          kind: 'milestone',
          cutscene: true,
          cutsceneOnly: true,
          cutsceneTier: 'perfect20',
          title: 'PERFEITO · 20 / 20!',
          subtitle: '100% de precisão (' + totalQ + '/' + totalQ + ' perguntas) — impecável!',
        });
      }
    }

    if (Number.isFinite(pct) && pct >= 100 && totalQ >= 15) unlockSecret('sec_teve20', 'Tiraste 100% (20/20) num simulador com ' + totalQ + ' perguntas!');
    if (Boolean(info.isFirstAttempt) && Number.isFinite(pct) && pct >= 90 && totalQ >= 10) {
      unlockSecret('sec_humblebrag', 'Juravas que ia correr mal e sacaste ' + Math.round(pct) + '% logo na 1.ª tentativa!');
    }
    if (Number(info.firstAttemptAgeHours) >= 72 && Number.isFinite(pct) && pct >= 50) {
      unlockSecret('sec_onepiece', 'Voltaste para fechar um simulador começado há mais de 3 dias — o One Piece existe!');
    }
    if (Number.isFinite(pct) && pct >= 90 && durationSec > 0 && durationSec <= 180) unlockSecret('sec_ic19', 'Fechaste um simulador com ' + Math.round(pct) + '% em menos de 3 minutos!');
    if (stats.simCounts[sid] >= 4) unlockSecret('sec_confirmei4', 'Concluíste o mesmo simulador 4 vezes — confirmado e reconfirmado!');
    if (stats.fadSims.length >= 3) unlockSecret('sec_anomalias', 'Concluíste ' + stats.fadSims.length + ' simuladores diferentes de F.A.D!');
    if (stats.progQs >= 100) unlockSecret('sec_range1000', 'Acumulaste ' + stats.progQs + ' perguntas respondidas em simuladores de PROG!');
    if (hasAssessmentWithin24h()) unlockSecret('sec_vespera', 'Concluíste um simulador a menos de 24 horas de uma avaliação na Timeline!');
  }

  /* ==================== 9. MOTOR DE CORES, TEMAS & FX AMBIENTAIS ==================== */

  function syncThemeFxLayer(themeId) {
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = reduced ? 'none' : (themeId || 'none');

    if (t === 'holo_prism' && !holoBound) {
      holoBound = true;
      document.addEventListener('pointermove', function (e) {
        if (document.documentElement.getAttribute('data-reward-theme') !== 'holo_prism') return;
        const tile = e.target && e.target.closest ? e.target.closest('.course-tile-box') : null;
        if (!tile) return;
        const rect = tile.getBoundingClientRect();
        tile.style.setProperty('--holo-x', Math.round(e.clientX - rect.left) + 'px');
        tile.style.setProperty('--holo-y', Math.round(e.clientY - rect.top) + 'px');
      }, { passive: true });
    }

    if (activeFxTheme === t) return;
    activeFxTheme = t;

    const existing = document.getElementById('rw-theme-fx-layer');
    if (existing) existing.remove();
    if (!document.body) return;

    if (t !== 'sakura' && t !== 'cosmic_starfield' && t !== 'aura67') return;

    const layer = document.createElement('div');
    layer.id = 'rw-theme-fx-layer';
    layer.className = 'rw-theme-fx-layer';
    layer.setAttribute('aria-hidden', 'true');

    let html = '';
    if (t === 'sakura') {
      for (let i = 0; i < 12; i++) {
        const left = (i * 8.5 + 3) % 98;
        const dur = (11 + (i % 5) * 2.4).toFixed(1);
        const del = (-(i * 1.9)).toFixed(1);
        html += '<span class="rw-fx-petal" style="left:' + left + '%;animation-duration:' + dur + 's;animation-delay:' + del + 's;"></span>';
      }
    } else if (t === 'cosmic_starfield') {
      for (let i = 0; i < 3; i++) {
        html += '<span class="rw-fx-meteor" style="top:' + (10 + i * 24) + '%;left:' + (68 + i * 11) + '%;animation-duration:' + (11 + i * 4) + 's;animation-delay:' + (i * 4.2) + 's;"></span>';
      }
    } else if (t === 'aura67') {
      for (let i = 0; i < 12; i++) {
        const left = (i * 8.3 + 4) % 96;
        const dur = (9 + (i % 4) * 2.5).toFixed(1);
        const del = (-(i * 1.4)).toFixed(1);
        const isCyan = i % 3 === 0;
        html += '<span class="rw-fx-mote" style="left:' + left + '%;' + (isCyan ? 'background:#38bdf8;box-shadow:0 0 10px #38bdf8;' : '') + 'animation-duration:' + dur + 's;animation-delay:' + del + 's;"></span>';
      }
    }
    layer.innerHTML = html;
    document.body.appendChild(layer);
  }

  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    if (!/^[0-9a-f]{6}$/i.test(clean)) return { r: 10, g: 14, b: 24 };
    return { r: parseInt(clean.slice(0, 2), 16), g: parseInt(clean.slice(2, 4), 16), b: parseInt(clean.slice(4, 6), 16) };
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
        hubBadge.className = 'rw-title-badge rw-live-title-slot rw-hub-title-slot is-compact' + catCls;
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

    syncThemeFxLayer(rt);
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

    const bn = PROFILE_BANNERS.find(function (b) { return b.id === (prefs.profileBanner || 'none'); });
    if (bn && bn.id !== 'none' && !isRuleUnlocked(bn.unlock, bn.id)) { patch.profileBanner = 'none'; changed = true; }

    const ca = CHAT_ACCENTS.find(function (c) { return c.id === (prefs.chatAccent || 'none'); });
    if (ca && ca.id !== 'none' && !isRuleUnlocked(ca.unlock, ca.id)) { patch.chatAccent = 'none'; changed = true; }

    if (window.PortalFocusAudio) {
      const bell = window.PortalFocusAudio.BELLS.find(function (b) { return b.id === (prefs.pomoSound || 'soft'); });
      if (prefs.pomoSound === 'tibetan' || !bell || !isRuleUnlocked(bell.unlock, bell.id)) { if ((prefs.pomoSound || 'soft') !== 'soft') { patch.pomoSound = 'soft'; changed = true; } }
      const amb = window.PortalFocusAudio.AMBIENTS.find(function (a) { return a.id === (prefs.pomoAmbient || 'off'); });
      if (amb && !isRuleUnlocked(amb.unlock, amb.id)) { patch.pomoAmbient = 'off'; changed = true; }
    }

    if (changed) writePrefsPatch(patch);
    else applyActiveRewards(prefs);
  }

  /* ==================== 10. SINCRONIZAÇÃO COM O PÓDIO + CUTSCENES AUTOMÁTICAS ==================== */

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
        if (window.PortalDB && typeof window.PortalDB.logPulseEvent === 'function') {
          window.PortalDB.logPulseEvent({
            actionType: 'marco',
            summary: 'atingiu o marco "' + m.label + '" (' + m.pts + ' pts)!',
            contextLabel: 'ms_' + m.pts,
          });
        }
        enqueueCelebration({
          kind: m.aura67 ? 'aura67' : 'milestone',
          cutscene: true,
          cutsceneTier: m.tier,
          rarity: m.rarity,
          kicker: m.aura67 ? '✨ MARCO MÍTICO 67 PTS!' : ('🎉 YES! MARCO ' + m.pts + ' PTS DESBLOQUEADO!'),
          icon: m.icon || '🏆',
          title: 'Marco "' + m.label + '" (' + m.pts + ' pts)',
          subtitle: 'Chegaste aos ' + formatPtsRw(newPts) + ' pontos no Pódio — estes perks ficam contigo PARA SEMPRE!',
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
        ? { ic: '🥇', t: '1.º Lugar no Pódio!', tier: 'champion', loot: ['Moldura Ouro Campeão (animada)', 'Acesso Total a todos os 8 Temas Exclusivos, Sons e Estúdio Custom v2', 'Personalização Subtil no Chat + Títulos exclusivos do 1.º Lugar'], eq: { avatarFrame: 'gold', userTitle: 'top1', chatAccent: 'gold' } }
        : (newRank === 2
          ? { ic: '🥈', t: 'Subiste ao 2.º Lugar!', tier: null, loot: ['Moldura Prata Pódio', 'Estúdio Custom Base + Temas até 105 pts', 'Personalização Subtil no Chat + Título exclusivo Vice-Líder'], eq: { avatarFrame: 'silver', userTitle: 'top2', chatAccent: 'cyan' } }
          : { ic: '🥉', t: 'Entraste no Top 3 do Pódio!', tier: null, loot: ['Moldura Bronze Pódio', 'Acesso antecipado a Temas e Sons até 40 pts', 'Personalização Subtil no Chat + Título exclusivo 3.º Lugar'], eq: { avatarFrame: 'bronze', userTitle: 'top3', chatAccent: 'emerald' } });
      enqueueCelebration({
        kind: 'podium',
        cutscene: Boolean(rInfo.tier),
        cutsceneTier: rInfo.tier,
        rarity: 'podium',
        kicker: '🏆 SUBISTE NO PÓDIO DA TURMA!',
        icon: rInfo.ic,
        title: rInfo.t,
        subtitle: 'Enquanto mantiveres este lugar, toda a turma vê os teus perks exclusivos no Pódio e no Chat!',
        loot: rInfo.loot,
        howto: 'Clica em "⚡ Equipar Agora" ou vai a ★ Recompensas → Perfil & Estilo para equipares a moldura, título e faixa de Chat.',
        defaultTab: 'profile',
        quickEquip: rInfo.eq,
        equipLabel: '⚡ Equipar Perk do Pódio',
      });
    }
  }

  function syncFromLeaderboard(board, currentProfile, publicProfilesList) {
    if (Array.isArray(publicProfilesList) && publicProfilesList.length) knownPublicProfiles = publicProfilesList;
    if (!board || !Array.isArray(board.overall)) return standing;
    latestBoardCache = board;
    if (!currentProfile) return standing;
    currentProfileObj = currentProfile;
    if (currentProfile.id) currentUserId = currentProfile.id;

    const myName = normKey(currentProfile.display_name);
    const myUser = normKey(currentProfile.username);
    const idx = board.overall.findIndex(function (r) {
      return (myName && r.key === myName) || (myUser && normKey(r.username) === myUser);
    });
    const uidLow = currentUserId ? String(currentUserId).toLowerCase() : activeScopeUid();
    if (idx >= 0) {
      const row = board.overall[idx];
      standing = {
        userId: uidLow,
        rank: row.totalPoints > 0 ? (idx + 1) : null,
        points: Number(row.totalPoints) || 0,
        updatedAt: Date.now(),
      };
    } else {
      standing = { userId: uidLow, rank: null, points: 0, updatedAt: Date.now() };
    }
    writeJsonLS(standingKeyFor(uidLow), standing);
    reconcileEquippedPrefs();
    updateLocalSelfInPublicMap(readPrefs());
    checkMilestoneAndPodiumCelebrations(standing.points, standing.rank);
    const modalEl = document.getElementById('rewards-studio-modal');
    if (modalEl && !modalEl.classList.contains('hidden')) renderRewardsModal();
    return standing;
  }

  function resetOnSignOut() {
    currentUserId = null;
    currentProfileObj = null;
    standing = { rank: null, points: 0, updatedAt: 0 };
    draftCustomTheme = null;
    sessionCoursesVisited = new Set();
    celebrationQueue.length = 0;
    celebrationActive = false;
    stopRngCutscene();
    document.querySelectorAll('.rw-live-title-slot').forEach(function (n) { n.remove(); });
  }

  function bindAuthSignOutOnce() {
    if (_authListenerBound) return;
    if (window.PortalDB && window.PortalDB.client && window.PortalDB.client.auth && typeof window.PortalDB.client.auth.onAuthStateChange === 'function') {
      _authListenerBound = true;
      try {
        window.PortalDB.client.auth.onAuthStateChange(function (ev) {
          if (ev === 'SIGNED_OUT') resetOnSignOut();
        });
      } catch (e) {}
    }
  }

  function initForUser(user, profile, publicProfilesList, opts) {
    bindAuthSignOutOnce();
    const newUid = (user && user.id) ? String(user.id).toLowerCase() : ((profile && profile.id) ? String(profile.id).toLowerCase() : null);
    let prevStoredUid = null;
    try { prevStoredUid = localStorage.getItem(LAST_USER_KEY); } catch (e) {}
    const switchedAccount = Boolean(newUid && ((currentUserId && String(currentUserId).toLowerCase() !== newUid) || (prevStoredUid && prevStoredUid.toLowerCase() !== newUid)));

    currentUserId = newUid;
    currentProfileObj = profile || null;
    if (Array.isArray(publicProfilesList)) knownPublicProfiles = publicProfilesList;
    if (opts && typeof opts.refreshStanding === 'function') _standingRefreshHook = opts.refreshStanding;

    if (newUid) {
      try { localStorage.setItem(LAST_USER_KEY, newUid); } catch (e) {}
    }

    // Carregar APENAS os pontos pertencentes a este user_id (zero vazamento da conta anterior!)
    standing = loadStandingForScope(newUid);
    if (switchedAccount) {
      sessionCoursesVisited = new Set();
      draftCustomTheme = null;
      celebrationQueue.length = 0;
      celebrationActive = false;
      // Limpar cosméticos locais da conta anterior sem gravar na cloud antes de hidratar os reais desta conta
      writePrefsPatch({
        rewardTheme: 'none',
        avatarFrame: 'none',
        userTitle: 'none',
        nameEffect: 'none',
        profileBanner: 'none',
        chatAccent: 'none',
        pomoSound: 'soft',
        pomoAmbient: 'off',
      }, { skipCloud: true });
    } else {
      applyActiveRewards(readPrefs());
    }

    // Hidratar os cosméticos + secretos reais desta conta a partir do Supabase
    fetchPublicCosmetics(true).then(function () {
      if (standing.updatedAt > 0) reconcileEquippedPrefs();
      else applyActiveRewards(readPrefs());
    });

    // Se ainda temos hook de cálculo do Pódio, atualizar pontos reais em segundo plano imediatamente
    if (typeof _standingRefreshHook === 'function') {
      try { _standingRefreshHook(); } catch (e) {}
    }

    trackDailyStreak();
    setTimeout(checkTimeOfDaySecrets, 1400);
  }

  /* ==================== 11. CÓDIGOS DE TEMA CUSTOM ==================== */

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

  /* ==================== 12. MODAL DE RECOMPENSAS v5.5.8 ==================== */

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
        const fxCls = it.glitch ? ' is-secret-glitch' : (it.podiumGlow ? ' is-podium-glow' : '');
        return '<button type="button" class="rw-idx-btn' + (idx === 0 ? ' is-active' : '') + fxCls + '" data-rw-jump="' + esc(it.id) + '"' + colStyle + '>' +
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
      if ((sec.getBoundingClientRect().top - bodyRect.top) <= 135) activeId = id;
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
    body.scrollTo({ top: Math.max(0, sec.offsetTop - offset), behavior: 'smooth' });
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
              '<div style="font-size:0.8rem;color:var(--text-muted,#8f98b8);margin-top:0.15rem;">Sistema de Raridade · Banners Públicos · Cutscenes Sol\'s RNG · Marcos 5 · 15 · 25 · 40 · 55 · 67 · 105 · 150 pts.</div>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;"><button id="rw-open-s2-tour" type="button" class="btn btn-outline btn-sm" title="Ver guia rápido da Temporada 2">✨ Novidades T2</button><button id="rw-close" type="button" class="btn btn-outline btn-sm">Fechar ✕</button></div>' +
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
    if (bodyEl) bodyEl.addEventListener('scroll', updateSideIndexScrollSpy, { passive: true });

    div.addEventListener('click', function (e) {
      if (e.target === div || e.target.classList.contains('rw-modal-shell') || e.target.closest('#rw-close')) {
        div.classList.add('hidden');
        if (window.PortalFocusAudio) window.PortalFocusAudio.stopAmbient();
        return;
      }
      if (e.target.closest('#rw-open-s2-tour')) {
        div.classList.add('hidden');
        if (window.PortalSeasonWelcome) window.PortalSeasonWelcome.open(true, { id: currentUserId }, currentProfileObj);
        return;
      }
      const jumpBtn = e.target.closest('[data-rw-jump]');
      if (jumpBtn) {
        playUiSound('tab');
        jumpToSectionInModal(jumpBtn.getAttribute('data-rw-jump'));
        return;
      }
      const replayMs = e.target.closest('[data-replay-ms]');
      if (replayMs) {
        replayMilestoneCutscene(replayMs.getAttribute('data-replay-ms'));
        return;
      }
      const replaySec = e.target.closest('[data-replay-sec]');
      if (replaySec) {
        replaySecretCutscene(replaySec.getAttribute('data-replay-sec'));
        return;
      }
      const lootJump = e.target.closest('[data-loot-tab]');
      if (lootJump && !lootJump.disabled) {
        const tgtTab = lootJump.getAttribute('data-loot-tab');
        const tgtSec = lootJump.getAttribute('data-loot-sec');
        if (tgtTab) {
          playUiSound('tab');
          activeModalTab = tgtTab;
          if (activeModalTab === 'studio') draftCustomTheme = Object.assign({}, DEFAULT_CUSTOM_THEME, readPrefs().customTheme || {});
          renderRewardsModal();
          if (tgtSec) setTimeout(function () { jumpToSectionInModal(tgtSec); }, 40);
        }
        return;
      }
      const tabBtn = e.target.closest('[data-rw-tab]');
      if (tabBtn) {
        const nextTab = tabBtn.getAttribute('data-rw-tab');
        playUiSound('tab');
        if (activeModalTab === 'audio' && nextTab !== 'audio' && window.PortalFocusAudio) {
          window.PortalFocusAudio.stopAmbient();
        }
        activeModalTab = nextTab;
        if (activeModalTab === 'studio') draftCustomTheme = Object.assign({}, DEFAULT_CUSTOM_THEME, readPrefs().customTheme || {});
        renderRewardsModal();
        const b = document.getElementById('rw-body');
        if (b) b.scrollTop = 0;
        return;
      }

      const bScroll = document.getElementById('rw-body');
      const prevTop = bScroll ? bScroll.scrollTop : 0;

      if (e.target.closest('#rw-unequip-theme')) {
        playUiSound('unequip');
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
        playUiSound(nextT === 'none' ? 'unequip' : 'equip');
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
        playUiSound(nextF === 'none' ? 'unequip' : 'equip');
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
        playUiSound(nextE === 'none' ? 'unequip' : 'equip');
        writePrefsPatch({ nameEffect: nextE });
        renderRewardsModal();
        if (bScroll) bScroll.scrollTop = prevTop;
        return;
      }
      const eqBanner = e.target.closest('[data-equip-banner]');
      if (eqBanner && !eqBanner.disabled) {
        const targetB = eqBanner.getAttribute('data-equip-banner');
        const curB = readPrefs().profileBanner || 'none';
        const nextB = (targetB !== 'none' && curB === targetB) ? 'none' : targetB;
        playUiSound(nextB === 'none' ? 'unequip' : 'equip');
        writePrefsPatch({ profileBanner: nextB });
        renderRewardsModal();
        if (bScroll) bScroll.scrollTop = prevTop;
        return;
      }
      const eqChat = e.target.closest('[data-equip-chat]');
      if (eqChat && !eqChat.disabled) {
        const targetC = eqChat.getAttribute('data-equip-chat');
        const curC = readPrefs().chatAccent || 'none';
        const nextC = (targetC !== 'none' && curC === targetC) ? 'none' : targetC;
        playUiSound(nextC === 'none' ? 'unequip' : 'equip');
        writePrefsPatch({ chatAccent: nextC });
        renderRewardsModal();
        if (bScroll) bScroll.scrollTop = prevTop;
        return;
      }
      const eqTitle = e.target.closest('[data-equip-title]');
      if (eqTitle && !eqTitle.disabled) {
        const targetTi = eqTitle.getAttribute('data-equip-title');
        const curTi = readPrefs().userTitle || 'none';
        const nextTi = (targetTi !== 'none' && curTi === targetTi) ? 'none' : targetTi;
        playUiSound(nextTi === 'none' ? 'unequip' : 'equip');
        writePrefsPatch({ userTitle: nextTi });
        renderRewardsModal();
        if (bScroll) bScroll.scrollTop = prevTop;
        return;
      }
      if (e.target.closest('#rw-inspect-self-preview')) {
        if (currentProfileObj) openInspectModal(currentProfileObj);
        return;
      }
      if (e.target.closest('#rw-toggle-uisounds')) {
        const nextVal = !isUiSoundsEnabled();
        writePrefsPatch({ uiSounds: nextVal });
        if (nextVal) playUiSound('equip');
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
      const csTrig = e.target.closest('#rw-cs-trigger');
      if (csTrig) {
        const menu = document.getElementById('rw-cs-menu');
        if (menu) {
          playUiSound('tab');
          menu.classList.toggle('hidden');
        }
        return;
      }
      const csOpt = e.target.closest('[data-cs-play]');
      if (csOpt && !csOpt.disabled) {
        const tier = csOpt.getAttribute('data-cs-play');
        const menu = document.getElementById('rw-cs-menu');
        if (menu) menu.classList.add('hidden');
        const isMod = isAdminUser();
        const entry = getCutsceneEntries().find(function (x) { return x.id === tier; });
        if (!entry || (!isMod && !entry.unlocked)) return;

        if (tier.startsWith('m')) {
          replayMilestoneCutscene(Number(tier.slice(1)));
        } else if (tier === 'champion') {
          enqueueCelebration({
            kind: 'podium', cutscene: true, cutsceneTier: 'champion', rarity: 'podium',
            kicker: isMod ? '🏆 TESTE · NOVO CAMPEÃO!' : '▶ REVER · NOVO CAMPEÃO!', icon: '🥇', title: '1.º Lugar no Pódio!',
            subtitle: 'Cutscene exclusiva ao assumir a liderança da turma!',
            loot: ['Moldura Ouro Campeão', 'Personalização no Chat', 'Acesso Total aos 8 Temas Exclusivos'],
            howto: 'Equipa em ★ Recompensas → Perfil & Estilo.', defaultTab: 'profile', quickEquip: null,
          });
        } else if (tier === 'perfect20') {
          enqueueCelebration({
            kind: 'milestone', cutscene: true, cutsceneOnly: true, cutsceneTier: 'perfect20',
            title: 'PERFEITO · 20 / 20!', subtitle: '100% de precisão num simulador — impecável!',
          });
        } else if (tier === 'aura67') {
          enqueueCelebration({
            kind: 'aura67', cutscene: true, cutsceneTier: 'aura67', rarity: 'secret',
            kicker: isMod ? '⚡ TESTE · EASTER EGG DO STOR 67!' : '▶ REVER · EASTER EGG DO STOR 67!', icon: '✨',
            title: '"Discípulo do Stor 67"',
            subtitle: 'Stor 67: "Empenhem-se e farmem muita aura!"',
            loot: ['Título Secreto Permanente: Discípulo do Stor 67'],
            howto: 'Equipa em ★ Recompensas → Perfil & Estilo → Títulos Secretos.',
            defaultTab: 'profile', quickEquip: null,
          });
        } else {
          const mySecs = getSecretUnlocks().filter(function (id) { return id !== 'sec_stor67'; });
          const firstSecObj = mySecs.length ? TITLES.find(function (t) { return t.id === mySecs[0]; }) : null;
          if (firstSecObj && !isMod) {
            replaySecretCutscene(firstSecObj.id);
          } else {
            enqueueCelebration({
              kind: 'secret', cutscene: true, cutsceneTier: 'secret', rarity: 'secret',
              kicker: isMod ? '🕵️ TESTE · OH! TÍTULO SECRETO DESCOBERTO!' : '▶ REVER · CONQUISTA SECRETA!', icon: '🔮',
              title: firstSecObj ? ('"' + firstSecObj.label + '"') : '"200 km/h na IC19"',
              subtitle: 'Fenda dimensional quebrada — descobriste uma conquista secreta!',
              loot: ['Título Secreto Permanente (visível no Pódio e no Chat)'],
              howto: 'Equipa em ★ Recompensas → Perfil & Estilo → Títulos Secretos.',
              defaultTab: 'profile', quickEquip: null,
            });
          }
        }
        return;
      }
      // Fechar menu de cutscenes se clicou fora dentro do modal
      if (!e.target.closest('.rw-cs-picker')) {
        const openMenu = document.getElementById('rw-cs-menu');
        if (openMenu && !openMenu.classList.contains('hidden')) openMenu.classList.add('hidden');
      }

      const bgPreset = e.target.closest('[data-ct-bg]');
      if (bgPreset && draftCustomTheme) { draftCustomTheme.bgBase = bgPreset.getAttribute('data-ct-bg'); renderRewardsModal(); return; }
      const quickPreset = e.target.closest('[data-ct-preset]');
      if (quickPreset && draftCustomTheme) {
        const map = {
          oled: { bgBase: '#000000', surfaceStep: 10, accent: '#22d3ee', surfaceStyle: 'neon', ambientGlow: 14, radius: 'normal' },
          purple: { bgBase: '#090612', surfaceStep: 14, accent: '#a855f7', surfaceStyle: 'glass', ambientGlow: 20, radius: 'round' },
          matrix: { bgBase: '#020704', surfaceStep: 12, accent: '#22c55e', surfaceStyle: 'contrast', ambientGlow: 12, radius: 'sharp' },
          paper: { bgBase: '#f4efe6', surfaceStep: 10, accent: '#b45309', surfaceStyle: 'flat', ambientGlow: 0, radius: 'normal' },
        };
        const chosen = map[quickPreset.getAttribute('data-ct-preset')];
        if (chosen) { playUiSound('tab'); draftCustomTheme = Object.assign({}, draftCustomTheme, chosen); renderRewardsModal(); }
        return;
      }
      const styleBtn = e.target.closest('[data-ct-style]');
      if (styleBtn && !styleBtn.disabled && draftCustomTheme) { draftCustomTheme.surfaceStyle = styleBtn.getAttribute('data-ct-style'); renderRewardsModal(); return; }
      const radBtn = e.target.closest('[data-ct-radius]');
      if (radBtn && draftCustomTheme) { draftCustomTheme.radius = radBtn.getAttribute('data-ct-radius'); renderRewardsModal(); return; }
      if (e.target.closest('#rw-ct-apply') && draftCustomTheme) {
        playUiSound('equip');
        writePrefsPatch({ rewardTheme: 'custom', customTheme: Object.assign({}, draftCustomTheme) });
        renderRewardsModal();
        return;
      }
      if (e.target.closest('#rw-ct-reset')) { draftCustomTheme = Object.assign({}, DEFAULT_CUSTOM_THEME); renderRewardsModal(); return; }
      if (e.target.closest('#rw-export-code')) {
        const src = draftCustomTheme || Object.assign({}, DEFAULT_CUSTOM_THEME, readPrefs().customTheme || {});
        const code = encodeThemeCode(src);
        if (navigator.clipboard) navigator.clipboard.writeText(code).catch(function () {});
        const inp = document.getElementById('rw-code-input');
        if (inp) inp.value = code;
        playUiSound('equip');
        return;
      }
      if (e.target.closest('#rw-import-code')) {
        const inp = document.getElementById('rw-code-input');
        if (!inp || !inp.value.trim()) return;
        try {
          draftCustomTheme = decodeThemeCode(inp.value);
          writePrefsPatch({ rewardTheme: 'custom', customTheme: Object.assign({}, draftCustomTheme) });
          playUiSound('equip');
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
          if ((Number(standing.points) || 0) < 5) return;
          const newly = unlockSecret('sec_stor67', 'Stor 67: "Empenhem-se e farmem muita aura!" — desbloqueaste o Easter Egg secreto!');
          if (!newly) {
            enqueueCelebration({
              kind: 'aura67', cutscene: true, cutsceneTier: 'aura67', rarity: 'secret',
              kicker: '✨ STOR 67 APROVA!', icon: '✨',
              title: '"Empenhem-se e farmem muita aura!"',
              subtitle: 'Já tens o título secreto "Discípulo do Stor 67" desbloqueado — equipa-o em Perfil & Estilo!',
              loot: ['Título Secreto: Discípulo do Stor 67'],
              howto: 'Vai a ★ Recompensas → Perfil & Estilo → Títulos Secretos.',
              defaultTab: 'profile', quickEquip: { userTitle: 'sec_stor67' }, equipLabel: '⚡ Equipar Agora',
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
    if (card) { card.style.background = p.bgSurface; card.style.borderColor = p.border; card.style.borderRadius = rad; }
    const btn = box.querySelector('[data-prev-btn]');
    if (btn) { btn.style.background = p.accent; btn.style.color = p.onAccent; btn.style.borderRadius = rad; }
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
        '<div style="display:flex;flex-direction:column;gap:0.2rem;min-width:0;">' +
          '<strong style="font-size:0.88rem;line-height:1.25;">' + esc(t.label) + '</strong>' +
          '<div>' + rarityPillHtml(t.rarity) + '</div>' +
        '</div>' +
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

    /* ==================== ABA 1: PROGRESSO ==================== */
    if (activeModalTab === 'progress') {
      const nextMs = MILESTONES.find(function (m) { return pts < m.pts; });
      const pctBar = Math.min(100, Math.round((pts / 150) * 100));
      const secCount = getSecretUnlocks().length;
      const totalSec = TITLES.filter(function (t) { return t.cat === 'secret'; }).length;

      renderSideIndex([
        { id: 'rw-sec-status', label: 'Estado Atual', count: formatPtsRw(pts) + ' pts', color: '#38bdf8' },
        { id: 'rw-sec-track', label: 'Barra 0 → 150', count: pctBar + '%', color: '#10b981' },
        { id: 'rw-sec-milestones', label: '8 Marcos', count: MILESTONES.filter(function (m) { return pts >= m.pts; }).length + '/8', color: '#a855f7' },
        { id: 'rw-sec-top3', label: 'Perks Top 3', count: '3', color: '#f59e0b' },
      ]);

      body.innerHTML =
        '<section id="rw-sec-status" class="rw-sec-block">' +
          '<div class="rw-status-banner">' +
            '<div style="min-width:0;flex:1;">' +
              '<strong style="font-size:1.05rem;">' + esc(rankTxt) + '</strong>' +
              '<div style="font-size:0.82rem;color:var(--text-secondary,#c9d0e4);margin-top:0.18rem;">Tens <strong>' + formatPtsRw(pts) + ' pontos</strong> na Temporada 2 · <strong>' + secCount + '/' + totalSec + '</strong> títulos secretos' + (nextMs ? (' · faltam <strong>' + formatPtsRw(nextMs.pts - pts) + ' pts</strong> para "' + esc(nextMs.label) + '" (' + nextMs.pts + ' pts)') : ' · todos os 8 marcos permanentes desbloqueados!') + '</div>' +
            '</div>' +
            (function () {
              const isMod = isAdminUser();
              const entries = getCutsceneEntries();
              const unlockedCnt = entries.filter(function (x) { return x.unlocked; }).length;
              const optsHtml = entries.map(function (c) {
                const canPlay = isMod || c.unlocked;
                const displayName = canPlay ? c.name : '???';
                return '<button type="button" class="rw-cs-opt' + (!canPlay ? ' is-locked' : '') + '" style="--cs-c:' + esc(c.color) + ';" data-cs-play="' + esc(c.id) + '"' + (!canPlay ? ' disabled' : '') + '>' +
                  '<span class="rw-cs-opt-left">' +
                    '<span class="rw-cs-dot" aria-hidden="true"></span>' +
                    '<span class="rw-cs-tag">' + esc(c.tag) + '</span>' +
                    '<span class="rw-cs-name">' + esc(displayName) + '</span>' +
                  '</span>' +
                  '<span class="rw-cs-play">' + (canPlay ? '▶' : '🔒') + '</span>' +
                '</button>';
              }).join('');
              return '<div class="rw-cs-picker">' +
                '<button id="rw-cs-trigger" type="button" class="rw-cs-trigger" title="' + (isMod ? 'Testar qualquer cutscene (Modo MOD)' : 'Cutscenes descobertas (sem spoilers)') + '">' +
                  '<span>' + (isMod ? '🎬 Testar Cutscenes' : '🎬 Cutscenes') + '</span>' +
                  '<span class="rw-cs-count-pill">' + (isMod ? ('MOD · ' + entries.length) : (unlockedCnt + '/' + entries.length)) + '</span>' +
                  '<span aria-hidden="true">▾</span>' +
                '</button>' +
                '<div id="rw-cs-menu" class="rw-cs-menu hidden">' +
                  '<div class="rw-cs-menu-head">' +
                    '<span>' + (isMod ? 'Modo Moderador · Acesso Total' : 'Coleção de Cutscenes') + '</span>' +
                    '<span>' + (isMod ? 'Clica p/ testar' : (unlockedCnt + '/' + entries.length + ' descobertas')) + '</span>' +
                  '</div>' +
                  optsHtml +
                '</div>' +
              '</div>';
            })() +
          '</div>' +
        '</section>' +

        '<section id="rw-sec-track" class="rw-sec-block">' +
          '<div class="rw-track-bar-wrap">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;font-size:0.82rem;">' +
              '<strong>Caminho dos 8 Marcos Permanentes (0 → 150 pts)</strong>' +
              '<span><strong>' + formatPtsRw(pts) + ' / 150 pts</strong> (' + pctBar + '%)</span>' +
            '</div>' +
            '<div class="rw-progress-rail"><div class="rw-progress-fill" style="width:' + pctBar + '%;"></div></div>' +
            '<div style="display:flex;justify-content:space-between;font-size:0.72rem;color:var(--text-muted);font-variant-numeric:tabular-nums;">' +
              '<span>0</span><span style="color:#38bdf8;font-weight:750;">5 ⚡</span><span>15 🌱</span><span>25 🚆</span><span>40 ⚡</span><span>55 🔥</span><span style="color:#fbbf24;font-weight:800;">67 ✨</span><span>105 🏎️</span><span>150 👑</span>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section id="rw-sec-milestones" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong>Marcos Permanentes (clica num prémio para equipar ou em "▶ Rever" para a cutscene)</strong><span class="rw-sec-sub">🎨 Tema · 🖼️ Moldura/Banner · ✨ Efeito · 🏷️ Título · 🔊 Som</span></div>' +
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
                      '<div style="display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;"><span class="rw-ms-pts-lbl">' + m.pts + ' pts</span>' + rarityPillHtml(m.rarity) + '</div>' +
                      '<div style="font-size:0.78rem;color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(m.label) + '</div>' +
                    '</div>' +
                  '</div>' +
                  '<div style="display:flex;align-items:center;gap:0.3rem;flex-shrink:0;">' +
                    (ok ? ('<button type="button" class="rw-replay-btn" data-replay-ms="' + m.pts + '" title="Rever cutscene deste marco">▶ Rever</button>') : '') +
                    '<span class="rw-ms-status ' + (ok ? 'is-ok' : (isNext ? 'is-next' : '')) + '">' + (ok ? '✓ Ativo' : (isNext ? ('Faltam ' + formatPtsRw(diff) + ' pts') : ('🔒 ' + m.pts + ' pts'))) + '</span>' +
                  '</div>' +
                '</div>' +
                (!ok ? ('<div class="rw-progress-rail" style="height:5px;"><div class="rw-progress-fill" style="width:' + localPct + '%;"></div></div>') : '') +
                '<div class="rw-loot-chips">' + chipsHtml + '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +

        '<section id="rw-sec-top3" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong>Perks Dinâmicos do Top 3</strong><span class="rw-sec-sub">A tracejado enquanto inativos — acendem quando ocupas o lugar no Pódio</span></div>' +
          '<div class="rw-item-grid is-podium-grid">' +
            '<div class="rw-item-card rw-top3-card is-rank-1 ' + (rank === 1 ? 'is-active-rank' : 'is-locked-rank') + '">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;"><strong>🥇 1.º Lugar · Campeão</strong>' + (rank === 1 ? '<span class="rw-ms-status is-ok">✓ O teu lugar</span>' : '<span class="rw-ms-status">🔒 1.º Lugar</span>') + '</div>' +
              '<div class="rw-loot-chips">' +
                '<span class="rw-loot-chip" data-lt="theme">💎 Todos os 16 Temas</span>' +
                '<span class="rw-loot-chip" data-lt="studio">🛠️ Estúdio Custom v2</span>' +
                '<span class="rw-loot-chip" data-lt="effect">💬 Estilo no Chat</span>' +
                '<span class="rw-loot-chip" data-lt="frame">🥇 Moldura Ouro</span>' +
              '</div>' +
            '</div>' +
            '<div class="rw-item-card rw-top3-card is-rank-2 ' + (rank === 2 ? 'is-active-rank' : 'is-locked-rank') + '">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;"><strong>🥈 2.º Lugar · Vice-Líder</strong>' + (rank === 2 ? '<span class="rw-ms-status is-ok">✓ O teu lugar</span>' : '<span class="rw-ms-status">🔒 2.º Lugar</span>') + '</div>' +
              '<div class="rw-loot-chips">' +
                '<span class="rw-loot-chip" data-lt="theme">🎨 Temas até 105 pts</span>' +
                '<span class="rw-loot-chip" data-lt="studio">🛠️ Estúdio Base</span>' +
                '<span class="rw-loot-chip" data-lt="effect">💬 Estilo no Chat</span>' +
                '<span class="rw-loot-chip" data-lt="frame">🥈 Moldura Prata</span>' +
              '</div>' +
            '</div>' +
            '<div class="rw-item-card rw-top3-card is-rank-3 ' + (rank === 3 ? 'is-active-rank' : 'is-locked-rank') + '">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;"><strong>🥉 3.º Lugar · Pódio</strong>' + (rank === 3 ? '<span class="rw-ms-status is-ok">✓ O teu lugar</span>' : '<span class="rw-ms-status">🔒 3.º Lugar</span>') + '</div>' +
              '<div class="rw-loot-chips">' +
                '<span class="rw-loot-chip" data-lt="theme">🌆 Synthwave & Mocha</span>' +
                '<span class="rw-loot-chip" data-lt="audio">🚆 Comboio da CP</span>' +
                '<span class="rw-loot-chip" data-lt="effect">💬 Estilo no Chat</span>' +
                '<span class="rw-loot-chip" data-lt="frame">🥉 Moldura Bronze</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>';
      return;
    }

    /* ==================== ABA 2: TEMAS ==================== */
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
          '<div style="min-width:0;flex:1;"><strong>Temas Exclusivos (Hub + Ultimate Guia)</strong><div style="font-size:0.79rem;color:var(--text-secondary);">Os 8 Temas Exclusivos trazem efeitos ambientais únicos: pétalas, estrelas cadentes, foil interativo no rato, grelha 3D, CAD e carbono F1.</div></div>' +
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

    /* ==================== ABA 3: PERFIL & ESTILO ==================== */
    if (activeModalTab === 'profile') {
      const curFrame = prefs.avatarFrame || 'none';
      const curEffect = prefs.nameEffect || 'none';
      const curTitle = prefs.userTitle || 'none';
      const curBanner = prefs.profileBanner || 'none';
      const curChat = prefs.chatAccent || 'none';
      const av = getUserAvatarSnippet();
      const frObj = AVATAR_FRAMES.find(function (f) { return f.id === curFrame; }) || AVATAR_FRAMES[0];
      const efObj = NAME_EFFECTS.find(function (e) { return e.id === curEffect; }) || NAME_EFFECTS[0];
      const tiObj = TITLES.find(function (t) { return t.id === curTitle; }) || TITLES[0];
      const bnObj = PROFILE_BANNERS.find(function (b) { return b.id === curBanner; }) || PROFILE_BANNERS[0];
      const tiCatCls = tiObj.cat === 'secret' ? ' is-secret' : (tiObj.cat === 'podium' ? ' is-podium' : '');

      const msTitles = TITLES.filter(function (t) { return t.cat === 'milestone'; });
      const podTitles = TITLES.filter(function (t) { return t.cat === 'podium'; });
      const secTitles = TITLES.filter(function (t) { return t.cat === 'secret'; });
      const secUnlockedCount = getSecretUnlocks().length;

      renderSideIndex([
        { id: 'rw-sec-frames', label: 'Molduras', count: AVATAR_FRAMES.length, color: '#10b981' },
        { id: 'rw-sec-effects', label: 'Efeitos de Nome', count: NAME_EFFECTS.length, color: '#38bdf8' },
        { id: 'rw-sec-banners', label: 'Banners Perfil', count: PROFILE_BANNERS.length, color: '#a855f7' },
        { id: 'rw-sec-chat', label: 'Chat (Top 3)', count: CHAT_ACCENTS.length, color: '#22d3ee' },
        { id: 'rw-sec-titles-ms', label: 'Títulos Marcos', count: msTitles.length, color: '#6366f1' },
        { id: 'rw-sec-titles-pod', label: 'Títulos Pódio', count: podTitles.length, color: '#fbbf24', podiumGlow: true },
        { id: 'rw-sec-titles-sec', label: 'Títulos Secretos', count: secUnlockedCount + '/' + secTitles.length, color: '#d946ef', glitch: true },
      ]);

      const renderTitleCards = function (list) {
        return list.map(function (t) {
          const isSec = t.cat === 'secret';
          const unlocked = isRuleUnlocked(t.unlock, t.id);
          const eq = curTitle === t.id;
          const catCls = isSec ? ' is-secret' : (t.cat === 'podium' ? ' is-podium' : '');
          const labelTxt = isSec && !unlocked ? '🔒 Título Secreto (???)' : ((isSec ? '✦ ' : '') + t.label);
          const isPod = t.cat === 'podium';
          return '<div class="rw-item-card' + (eq ? ' is-equipped' : '') + (isSec && unlocked ? ' is-secret-unlocked' : '') + (isPod && unlocked ? ' is-podium-unlocked' : '') + (!unlocked ? ' is-locked' : '') + '">' +
            '<div style="min-width:0;display:flex;flex-direction:column;gap:0.32rem;">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.35rem;">' +
                rarityPillHtml(t.rarity) +
                (isSec && unlocked ? ('<button type="button" class="rw-replay-btn" data-replay-sec="' + t.id + '" title="Rever cutscene secreta">▶ Rever</button>') : '') +
              '</div>' +
              '<span class="rw-title-badge' + catCls + '" title="' + esc(labelTxt) + '">' + esc(labelTxt) + '</span>' +
              (isSec ? ('<div style="font-size:0.72rem;color:var(--text-muted);line-height:1.35;">' + esc(unlocked ? ('✓ ' + (t.hint || 'Desbloqueado!')) : ('Pista: ' + (t.hint || 'Descobre jogando no Hub.'))) + '</div>') : '') +
            '</div>' +
            '<button type="button" class="btn btn-sm ' + (eq ? 'btn-primary' : 'btn-outline') + '" data-equip-title="' + t.id + '"' + (!unlocked ? ' disabled' : '') + '>' + (eq ? (t.id === 'none' ? 'Ativo ✓' : 'Equipado ✓ · Tirar') : (unlocked ? 'Equipar' : ('🔒 ' + getRuleLabel(t.unlock)))) + '</button>' +
          '</div>';
        }).join('');
      };

      body.innerHTML =
        '<div class="rw-live-card-preview ' + (bnObj.id !== 'none' ? bnObj.cls : '') + '">' +
          '<div style="display:flex;align-items:center;gap:0.8rem;min-width:0;flex:1;">' +
            '<span class="rw-preview-avatar ' + frObj.cls + '" style="width:46px;height:46px;background:' + esc(av.bgCss) + ';">' + av.inner + '</span>' +
            '<div style="display:flex;flex-direction:column;gap:0.2rem;min-width:0;">' +
              '<div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">' +
                '<strong class="' + efObj.cls + '" style="font-size:1.02rem;">' + esc(av.nameTxt) + '</strong>' +
                (tiObj.id !== 'none' ? ('<span class="rw-title-badge' + tiCatCls + '">' + (tiObj.cat === 'secret' ? '✦ ' : '') + esc(tiObj.label) + '</span>') : '') +
              '</div>' +
              '<span class="rw-live-sub">Pré-visualização pública fixa · Pódio, Chat & Cartão de Inspeção</span>' +
            '</div>' +
          '</div>' +
          '<div class="rw-live-meta-pills">' +
            '<span class="rw-mini-tag">🖼️ ' + esc(frObj.label) + '</span>' +
            '<span class="rw-mini-tag">✨ ' + esc(efObj.label) + '</span>' +
            '<button id="rw-inspect-self-preview" type="button" class="btn btn-outline btn-xs">👁️ Ver meu Cartão</button>' +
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
                  '<div style="min-width:0;display:flex;flex-direction:column;gap:0.18rem;">' +
                    '<strong style="font-size:0.86rem;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(f.label) + '</strong>' +
                    '<div>' + rarityPillHtml(f.rarity) + '</div>' +
                  '</div>' +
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
                  '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;">' +
                    '<strong class="' + ef.cls + '" style="font-size:0.98rem;display:inline-block;">' + esc(av.nameTxt) + '</strong>' +
                    rarityPillHtml(ef.rarity) +
                  '</div>' +
                  '<div style="font-size:0.74rem;color:var(--text-muted);margin-top:0.22rem;line-height:1.35;"><strong>' + esc(ef.label) + '</strong> — ' + esc(ef.desc) + '</div>' +
                '</div>' +
                '<button type="button" class="btn btn-sm ' + (eq ? 'btn-primary' : 'btn-outline') + '" data-equip-effect="' + ef.id + '"' + (!unlocked ? ' disabled' : '') + '>' + (eq ? (ef.id === 'none' ? 'Ativo ✓' : 'Equipado ✓ · Tirar') : (unlocked ? 'Equipar' : ('🔒 ' + getRuleLabel(ef.unlock)))) + '</button>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +

        '<section id="rw-sec-banners" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong>Banners de Perfil Públicos (Cartão de Inspeção & Top 3 Pódio)</strong><span class="rw-sec-sub">Fundo público que aparece quando um colega clica no teu perfil</span></div>' +
          '<div class="rw-item-grid">' +
            PROFILE_BANNERS.map(function (bn) {
              const unlocked = isRuleUnlocked(bn.unlock, bn.id);
              const eq = curBanner === bn.id;
              return '<div class="rw-item-card' + (eq ? ' is-equipped' : '') + (!unlocked ? ' is-locked' : '') + '">' +
                '<div class="rw-banner-strip ' + bn.cls + '" style="height:42px;"></div>' +
                '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;">' +
                  '<strong style="font-size:0.85rem;">' + esc(bn.label) + '</strong>' +
                  rarityPillHtml(bn.rarity) +
                '</div>' +
                '<button type="button" class="btn btn-sm ' + (eq ? 'btn-primary' : 'btn-outline') + '" data-equip-banner="' + bn.id + '"' + (!unlocked ? ' disabled' : '') + '>' + (eq ? (bn.id === 'none' ? 'Ativo ✓' : 'Equipado ✓ · Tirar') : (unlocked ? 'Equipar' : ('🔒 ' + getRuleLabel(bn.unlock)))) + '</button>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +

        '<section id="rw-sec-chat" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong>Personalização Subtil no Chat (Exclusivo Top 3 do Pódio)</strong><span class="rw-sec-sub">Faixa lateral subtil nas tuas mensagens visível para toda a turma</span></div>' +
          '<div class="rw-item-grid">' +
            CHAT_ACCENTS.map(function (ca) {
              const unlocked = isRuleUnlocked(ca.unlock, ca.id);
              const eq = curChat === ca.id;
              return '<div class="rw-item-card' + (eq ? ' is-equipped' : '') + (!unlocked ? ' is-locked' : '') + '">' +
                '<div class="rw-chat-sample chat-bubble ' + ca.cls + '">' +
                  '<strong style="font-size:0.75rem;display:block;color:var(--text-primary);">' + esc(av.nameTxt) + '</strong>' +
                  '<span>Bora estudar p/ o teste!</span>' +
                '</div>' +
                '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;">' +
                  '<strong style="font-size:0.84rem;">' + esc(ca.label) + '</strong>' +
                  rarityPillHtml(ca.rarity) +
                '</div>' +
                '<button type="button" class="btn btn-sm ' + (eq ? 'btn-primary' : 'btn-outline') + '" data-equip-chat="' + ca.id + '"' + (!unlocked ? ' disabled' : '') + '>' + (eq ? (ca.id === 'none' ? 'Ativo ✓' : 'Equipado ✓ · Tirar') : (unlocked ? 'Equipar' : ('🔒 ' + getRuleLabel(ca.unlock)))) + '</button>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +

        '<section id="rw-sec-titles-ms" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong>Títulos de Marcos Permanentes (0 → 150 pts)</strong><span class="rw-sec-sub">Desbloqueados para sempre</span></div>' +
          '<div class="rw-item-grid">' + renderTitleCards(msTitles) + '</div>' +
        '</section>' +

        '<section id="rw-sec-titles-pod" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong class="rw-podium-glow-heading">🏆 Títulos Dinâmicos do Pódio (Top 3 / Top 2 / Top 1)</strong><span class="rw-sec-sub">Os títulos mais raros · Brilho dourado animado em todo o Hub</span></div>' +
          '<div class="rw-item-grid">' + renderTitleCards(podTitles) + '</div>' +
        '</section>' +

        '<section id="rw-sec-titles-sec" class="rw-sec-block">' +
          '<div class="rw-sec-heading"><strong class="rw-secret-glitch-heading">✦ Títulos Secretos (' + secUnlockedCount + '/' + secTitles.length + ' descobertos)</strong><span class="rw-sec-sub">' + (pts < 5 ? ('🔒 Desbloqueia o acesso aos secretos na 1.ª Faísca aos 5 pontos (faltam ' + formatPtsRw(5 - pts) + ' pts)') : 'Conquistas ocultas com cutscene cinematográfica · Requer 5+ pts') + '</span></div>' +
          (pts < 5 ? '<div class="rw-status-banner" style="padding:0.65rem 0.9rem;font-size:0.78rem;"><span>🔒 <strong>Títulos Secretos bloqueados:</strong> atinge a <strong>1.ª Faísca (5 pontos)</strong> para começares a desbloquear os 17 títulos secretos.</span></div>' : '') +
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
      const uiOn = isUiSoundsEnabled();
      const bells = fa ? fa.BELLS : [];
      const ambs = fa ? fa.AMBIENTS : [];

      renderSideIndex([
        { id: 'rw-sec-uisounds', label: 'Micro-sons UI', count: uiOn ? 'ON' : 'OFF', color: '#10b981' },
        { id: 'rw-sec-vol', label: 'Volume', count: curVol + '%', color: '#38bdf8' },
        { id: 'rw-sec-bells', label: 'Sinos Fim de Bloco', count: bells.length, color: '#f59e0b' },
        { id: 'rw-sec-amb', label: 'Sons Ambiente', count: ambs.length, color: '#ec4899' },
      ]);

      body.innerHTML =
        '<section id="rw-sec-uisounds" class="rw-sec-block">' +
          '<div class="rw-control-box">' +
            '<div class="rw-switch-row">' +
              '<div>' +
                '<strong>Micro-sons de Interface (Web Audio · 0 KB)</strong>' +
                '<div style="font-size:0.76rem;color:var(--text-muted);margin-top:0.12rem;">Cliques e chimes discretos ao equipar perks, trocar de aba, inspecionar colegas ou concluir blocos no Guia.</div>' +
              '</div>' +
              '<button id="rw-toggle-uisounds" type="button" class="rw-toggle-btn' + (uiOn ? ' is-on' : '') + '">' + (uiOn ? '🔊 Ativados ✓' : '🔇 Desativados') + '</button>' +
            '</div>' +
          '</div>' +
        '</section>' +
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
                '<div><div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;"><strong>' + esc(b.label) + '</strong>' + rarityPillHtml(unlockToRarity(b.unlock)) + '</div><div style="font-size:0.75rem;color:var(--text-muted);margin-top:0.2rem;">' + esc(b.desc) + '</div></div>' +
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
                '<div><div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;"><strong>' + esc(a.label) + (isLiveHere ? ' <span style="font-size:0.7rem;color:#4ade80;">♪ A tocar</span>' : '') + '</strong>' + rarityPillHtml(unlockToRarity(a.unlock)) + '</div><div style="font-size:0.75rem;color:var(--text-muted);margin-top:0.2rem;">' + esc(a.desc) + '</div></div>' +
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
    const canBase = isRuleUnlocked('m150_or_top2');
    const canFull = hasFullCustomStudio();
    if (!canBase) {
      renderSideIndex([]);
      body.innerHTML =
        '<div class="rw-status-banner">' +
          '<div><strong>🔒 Estúdio de Tema Custom v2 bloqueado</strong>' +
          '<div style="font-size:0.8rem;color:var(--text-secondary);">Desbloqueia no <strong>2.º Lugar</strong> (Modo Base), no <strong>1.º Lugar</strong> (Modo Completo) ou para sempre ao atingir <strong>150 pontos</strong> no Pódio.</div></div>' +
        '</div>';
      return;
    }

    if (!draftCustomTheme) draftCustomTheme = Object.assign({}, DEFAULT_CUSTOM_THEME, prefs.customTheme || {});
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
    if (window.PortalTelemetry) window.PortalTelemetry.track('ui_open', { targetId: 'rewards', targetLabel: 'Recompensas (' + activeModalTab + ')' });
    if (typeof _standingRefreshHook === 'function' && (!standing.updatedAt || (Date.now() - standing.updatedAt) > 20000)) {
      try { _standingRefreshHook(); } catch (e) {}
    }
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
      btn.addEventListener('click', function () { playUiSound('tab'); openRewardsModal('progress'); });
      podiumBtn.insertAdjacentElement('afterend', btn);
    }
    const sbRwBtn = document.getElementById('sidebar-rewards-btn');
    if (sbRwBtn && !sbRwBtn._rwBound) {
      sbRwBtn._rwBound = true;
      sbRwBtn.addEventListener('click', function () {
        playUiSound('tab');
        openRewardsModal('progress');
      });
    }
  }

  function init() {
    try {
      localStorage.removeItem('ltdia_rewards_standing_v2');
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('ltdia_rewards_standing_v3_') || k.startsWith('ltdia_rewards_celebrated_v2_') || k.startsWith('ltdia_rewards_secrets_v2_') || k.startsWith('ltdia_rewards_stats_v2_') || k.startsWith('ltdia_rewards_streak_v2_'))) {
          localStorage.removeItem(k);
        }
      }
    } catch (e) {}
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
    RARITIES: RARITIES,
    MILESTONES: MILESTONES,
    REWARD_THEMES: REWARD_THEMES,
    PROFILE_BANNERS: PROFILE_BANNERS,
    CHAT_ACCENTS: CHAT_ACCENTS,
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
    getBannerClassFor: getBannerClassFor,
    getChatAccentClassFor: getChatAccentClassFor,
    getTitleBadgeHtml: getTitleBadgeHtml,
    decorateAvatarHtml: decorateAvatarHtml,
    applyActiveRewards: applyActiveRewards,
    openRewardsModal: openRewardsModal,
    openInspectModal: openInspectModal,
    playUiSound: playUiSound,
    unlockSecret: unlockSecret,
    trackChatMessage: trackChatMessage,
    trackCourseVisit: trackCourseVisit,
    trackGuideFocusComplete: trackGuideFocusComplete,
    trackGuide100: trackGuide100,
    trackSimulatorAttempt: trackSimulatorAttempt,
    replayMilestoneCutscene: replayMilestoneCutscene,
    replaySecretCutscene: replaySecretCutscene,
    celebrate: enqueueCelebration,
    encodeThemeCode: encodeThemeCode,
    decodeThemeCode: decodeThemeCode,
  };

  init();
})();
