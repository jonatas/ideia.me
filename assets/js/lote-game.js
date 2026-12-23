/* Paradise Explorer (paradise-explorer)
 * Couch-friendly bilingual (EN/PT) nature discovery & organism shapeshifting game for /lote/.
 * Start as a gentle Ghost, morph into Maya, an Ant among giant kale, a Caterpillar, Butterfly,
 * Toad, or Toucan — camera height, speed, zoom, and near clipping adapt to every organism!
 * Zero backend, zero dependencies, 100% offline-first (localStorage + Web Audio API).
 * Compatible with both browser (window.LoteGame) and Node.js testing (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./lote-bio-edu.js'));
  } else {
    root.LoteGame = factory(root.LoteBioEdu || null);
  }
})(typeof self !== 'undefined' ? self : this, function (BioEdu) {
  'use strict';

  var STORAGE_KEY = 'paradise_explorer_state_v1';
  var DISCOVERY_RADIUS_M = 3.2;
  var DEFAULT_DAY_HOUR = 10.5;
  var DEFAULT_SUNSET_HOUR = 19.25;
  var DEFAULT_NIGHT_HOUR = 21.5;
  var GAME_MINUTES_PER_10_SEC = 15;
  var HOURS_PER_REAL_SEC = GAME_MINUTES_PER_10_SEC / 60 / 10; // 0.025 h/s (15 min per 10s, 24h in 16 min)
  var MAX_OBSERVATION_PHOTOS = 16;

  var I18N = {
    en: {
      gameTitle: 'Paradise Explorer',
      exitGame: 'Exit',
      album: 'Cards',
      guideTab: 'Guide',
      guideTitle: 'Biodiversity Field Guide',
      guideSubtitle: 'Discover the real job of every insect, spider, mushroom, and bird living on this land!',
      guideFilterAll: 'All',
      guideStarsLabel: '{stars} Stars',
      guideStudiedLabel: '{done}/{total} studied',
      guideQuizLabel: '{done}/{total} quizzes',
      guideNextRank: 'Next rank at {stars} ★',
      guideMaxRank: 'Top Explorer Rank!',
      guideRoleLabel: 'Eco Job:',
      guideSuperpowerLabel: 'Superpower',
      guideCuriosityLabel: 'Curiosity',
      guideTipLabel: 'Garden Tip',
      guideStudiedBadge: 'Studied',
      guideNewBadge: '+1 ★ New!',
      guideSpotBtn: 'Curiosity: {name}',
      quizTitle: 'Quick Curiosity Quiz (+2 ★)',
      quizSolvedBadge: 'Quiz Solved!',
      quizTryAgain: 'Almost! Try another answer — you’ve got this!',
      quizBonusMsg: 'Brilliant! +{bonus} Nature Stars earned!',
      starsEarnedMsg: '+{n} ★',
      menuBtn: 'Menu',
      menuTitle: 'Paradise Explorer Menu',
      domeBuilderLink: 'Open 7m Dome Builder App',
      drum: 'Drum',
      plantBtn: 'Plant',
      dioramaBtn: 'Diorama',
      walkBtn: 'Explore',
      buildBtn: 'Build',
      buildTitle: 'Finish the Tile Dome Roof!',
      buildSubtitle: 'Zoomed out in tabletop Diorama! Snap all 4 geodesic roof layers onto the old circular tile dome.',
      buildProgress: '{done} / {total} layers',
      buildDone: 'Roof Complete! Step inside to see the glowing skylight!',
      buildStepInside: 'Step Inside Dome',
      buildRebuild: 'Rebuild',
      timeline: 'Story',
      day: 'Day',
      night: 'Night',
      langToggle: 'EN / PT',
      soundOn: 'Sound',
      soundOff: 'Muted',
      mayaBtn: 'Maya',
      mayaTitle: 'Maya • Your Buddy',
      mayaHintLabel: 'Call Maya (key F)',
      goWithMaya: 'Follow to {name}',
      findMayaBtn: 'Find Maya',
      mayaDirLabel: 'Maya is {dist}m • {dir}',
      mayaRightHere: 'Maya is right beside you!',
      dirAhead: 'straight ahead',
      dirRight: 'to your right',
      dirLeft: 'to your left',
      dirBehind: 'behind you',
      mayaInviteTarget: 'Woof! Come find me first — then follow me to {name} ({dist}m)!',
      giantKaleBtn: 'Kale, Ants & Worms',
      nibbleBerryBtn: 'Nibble Berry!',
      berryNibbleMsg: 'Yum! Crunchy sweet strawberry under the kale! ({count} nibbles)',
      mosaicPill: 'Mosaic {found}/{total}',
      mosaicJumpBtn: 'Mosaic Hunt',
      inspectMosaicBtn: 'Find {name}!',
      mosaicFoundMsg: 'Found the {name} mosaic tile! ({found}/{total})',
      mosaicAllDone: 'All 5 dome mosaic treasures found! Master Ant Explorer!',
      visitFlowersBtn: 'Visit Flowers',
      pollenEmptyPill: 'Pollen {count}',
      pollenCarryPill: 'Carrying: {name} · {count}',
      collectPollenBtn: 'Gather Pollen: {name}',
      pollinateBtn: 'Pollinate {name}!',
      pollenCollectedMsg: 'Bzz! Golden pollen collected from {name}! Fly to another flower!',
      pollinatedMsg: 'Yay! {from} pollinated {to}! ({count} flowers helped!)',
      rideMayaBtn: 'Land on Maya’s Head!',
      rideBanner: 'Riding Maya to {name}!',
      rideBannerArrived: 'Maya brought you to {name}!',
      rideHopOff: 'Hop Off',
      plantTitle: 'Plant Your Own Seed!',
      plantSubtitle: 'Choose a seed to plant right in front of you! Then open Story [T] and slide to 2035 to watch it grow tall.',
      plantedListLabel: 'Your Garden ({count})',
      seedPlantedMsg: 'Planted {name}! Slide Story to 2035 to watch it grow!',
      seeIn2035: 'Fast-Forward to 2035',
      removeSeed: 'Remove',
      noSeedsYet: 'No seeds planted yet — pick your first one above!',
      voiceRecord: 'Record My Story',
      voiceStop: 'Stop Recording',
      voicePlay: 'Play Story',
      voiceDelete: 'Delete',
      voiceSaved: 'Saved on this device!',
      voiceUnavailable: 'Mic not available on this device.',
      voiceDenied: 'Allow microphone access to record a family story.',
      switchNightHint: 'Switch to Night',
      switchDayHint: 'Switch to Day',
      snapBtn: 'Catch Card!',
      welcomeSubtitle: 'Start in Ghost mode and drift through this real land as it grew from 2020 to today! Morph into Maya, a Butterfly, or a tiny Ant under giant kale — and collect 14 living nature cards!',
      welcomeCta: 'Start as Ghost',
      legendMorph: 'Morph: Tap creatures or press [C]',
      legendAnt: 'Ant/Caterpillar: Climb walls & kale!',
      legendMove: 'Move: WASD/Arrows • Up: [Space] • Down: [Shift]',
      legendStory: 'Time Story: [T] 2020 → 2035',
      legendSnap: 'Catch Card: [E] nearby',
      cam1pLabel: '1st',
      cam3pLabel: '3rd',
      camToggleHint: 'Switch 1st / 3rd person view (key O)',
      sunsetAutoInvite: '🌅 Golden sunset has arrived! For the next 5 minutes, become the Butterfly 🦋 and fly high [Space] to unlock the secret sunset photo!',
      sunsetButterflyOnlyHint: 'Tip: To unlock the real sunset drone photo, morph into the Butterfly 🦋 and fly up past 8.5m during Sunset!',
      seeRide3pBtn: 'See Maya + Me in 3D',
      jumpBtn: 'Jump',
      flapBtn: 'Fly Up',
      downBtn: 'Down',
      climbingBadge: '🧗 Climbing!',
      legendDrum: 'Slit Drum: [1–6] when open',
      legendSunset: 'Sunset Quest: Fly high as Butterfly/Toucan!',
      sunsetBtn: 'Sunset',
      sunsetUnlockedBtn: 'Sunset Photo ✨',
      sunsetAltitudeBadge: '🌅 {alt}/{goal}m',
      sunsetReadyBadge: '🌅 Climb higher!',
      sunsetModalTitle: 'High-Altitude Sunset Unlocked!',
      sunsetModalStamp: 'Real Paraíso Drone Photo',
      sunsetModalSubtitle: 'You soared above the treetops at golden dusk — here is the real drone sunset captured over the Paraíso dome, house, and lake!',
      sunsetModalLookBtn: 'Look at the Sunset',
      sunsetEncourageMsg: 'Tip! Morph into a 🦋 Butterfly or 🦜 Toucan at sunset and hold [Space] / ▲ to soar high above the trees and unlock a real drone photo!',
      sunsetInviteAction: 'Fly as Butterfly',
      sunsetToucanAction: 'Fly as Toucan',
      sunsetCardLockedTitle: 'Secret Sunset Drone Photo',
      sunsetCardLockedHint: 'Morph into a Butterfly, Bee, or Toucan at sunset and fly above {goal}m to unlock!',
      sunsetCardOpenBtn: 'View Photo',
      newSticker: 'New Card!',
      alreadyFound: 'In Your Deck',
      awesomeBtn: 'Keep Exploring!',
      visitSpot: 'Go Here',
      challengePrefix: 'Try this:',
      morphAsBtn: 'Morph into {name}',
      rarityCommon: 'Common',
      rarityUncommon: 'Uncommon',
      rarityRare: 'Rare Wonder',
      albumTitle: 'Nature Card Deck',
      albumComplete: 'All 14 cards collected! Guardian of Paradise!',
      albumProgress: '{found} of {total} cards collected',
      resetAlbum: 'Reset Deck',
      resetConfirm: 'Clear all collected nature cards and start fresh?',
      silhouetteName: 'Mystery {category}',
      dayBadge: 'Day',
      nightBadge: 'Night',
      anyBadge: 'Anytime',
      catFauna: 'Animal',
      catInsect: 'Bug',
      catPlant: 'Plant',
      catWonder: 'Wonder',
      questAllDone: 'All 14 cards caught! Morph freely or play the drum.',
      questFindPrefix: 'Find:',
      questTimeTipNight: 'Night wonder! Try Night mode.',
      questTimeTipDay: 'Sunny friend! Try Day mode.',
      mayaAllDone: 'Woof! We caught every card in Paradise Explorer! Try shrinking into an Ant in the kale garden!',
      mayaFoundNear: 'Woof! {name} is right here! Tap Catch Card!',
      mayaGuideDay: 'Woof! Follow me to {name} — about {dist}m away!',
      mayaGuideNight: 'Woof! {name} comes out at night! Tap Night mode and I will lead you there.',
      mayaGuideWakeDay: 'Woof! {name} loves the sunshine! Tap Day mode and let us find it.',
      mayaMorphed: 'Now feeling life as {name}: {note}',
      drumTitle: 'Ateliê Wooden Slit Drum',
      drumSubtitle: 'Handcrafted in the Paraíso workshop! Tap the wooden bars or press keys 1–6 to make forest music.',
      drumMelodyBtn: 'Play Melody for Maya',
      timelineTitle: 'Life on This Land (2020 → 2035)',
      timelineSubtitle: 'Slide through time to watch every tree grow from the very first sapling planted in Paraíso!',
      timelineYearLabel: 'Year:',
      close: 'Close',
      senseFormat: '{emoji} {name} · Eye {height} · Pace {pace}',
      gameStartedStatus: 'Paradise Explorer started in Ghost mode. Press C to transform into Maya, an Ant, or a Butterfly.',
      gameExitedStatus: 'Exited Paradise Explorer back to map view.'
    },
    pt: {
      gameTitle: 'Explorador de Paraíso',
      exitGame: 'Sair',
      album: 'Cartas',
      guideTab: 'Guia',
      guideTitle: 'Guia da Biodiversidade',
      guideSubtitle: 'Descubra a função real de cada inseto, aranha, cogumelo e ave que vive nesta terra!',
      guideFilterAll: 'Todos',
      guideStarsLabel: '{stars} Estrelas',
      guideStudiedLabel: '{done}/{total} estudados',
      guideQuizLabel: '{done}/{total} quizzes',
      guideNextRank: 'Próximo nível em {stars} ★',
      guideMaxRank: 'Nível Máximo de Explorador!',
      guideRoleLabel: 'Função Ecológica:',
      guideSuperpowerLabel: 'Superpoder',
      guideCuriosityLabel: 'Curiosidade',
      guideTipLabel: 'Dica p/ o Jardim',
      guideStudiedBadge: 'Estudado',
      guideNewBadge: '+1 ★ Novo!',
      guideSpotBtn: 'Curiosidade: {name}',
      quizTitle: 'Quiz Rápido de Curiosidade (+2 ★)',
      quizSolvedBadge: 'Quiz Acertado!',
      quizTryAgain: 'Quase lá! Tente outra opção — você consegue!',
      quizBonusMsg: 'Brilhante! +{bonus} Estrelas da Natureza!',
      starsEarnedMsg: '+{n} ★',
      menuBtn: 'Menu',
      menuTitle: 'Menu do Explorador',
      domeBuilderLink: 'Abrir App Dome Builder (7m)',
      drum: 'Tambor',
      plantBtn: 'Plantar',
      dioramaBtn: 'Diorama',
      walkBtn: 'Explorar',
      buildBtn: 'Construir',
      buildTitle: 'Cobertura do Domo de Telhas!',
      buildSubtitle: 'No modo Diorama de maquete! Encaixe as 4 etapas do teto geodésico no círculo de telhas antigas.',
      buildProgress: '{done} / {total} etapas',
      buildDone: 'Teto Completo! Entre no domo para ver a claraboia!',
      buildStepInside: 'Entrar no Domo',
      buildRebuild: 'Refazer',
      timeline: 'História',
      day: 'Dia',
      night: 'Noite',
      langToggle: 'PT / EN',
      soundOn: 'Som',
      soundOff: 'Mudo',
      mayaBtn: 'Maya',
      mayaTitle: 'Maya • Sua Companheira',
      mayaHintLabel: 'Chamar a Maya (tecla F)',
      goWithMaya: 'Seguir p/ {name}',
      findMayaBtn: 'Achar a Maya',
      mayaDirLabel: 'Maya está a {dist}m • {dir}',
      mayaRightHere: 'Maya está bem pertinho de você!',
      dirAhead: 'bem à frente',
      dirRight: 'à sua direita',
      dirLeft: 'à sua esquerda',
      dirBehind: 'atrás de você',
      mayaInviteTarget: 'Au! Vem me achar primeiro — depois te levo até {name} ({dist}m)!',
      giantKaleBtn: 'Couves, Formigas & Minhocas',
      nibbleBerryBtn: 'Beliscar Morango!',
      berryNibbleMsg: 'Humm! Moranguinho doce debaixo das couves! ({count} mordidas)',
      mosaicPill: 'Mosaico {found}/{total}',
      mosaicJumpBtn: 'Caça ao Mosaico',
      inspectMosaicBtn: 'Ver {name}!',
      mosaicFoundMsg: 'Achou o mosaico de {name}! ({found}/{total})',
      mosaicAllDone: 'Todos os 5 tesouros do mosaico do domo encontrados! Formiga Mestre!',
      visitFlowersBtn: 'Visitar Flores',
      pollenEmptyPill: 'Pólen {count}',
      pollenCarryPill: 'Levando: {name} · {count}',
      collectPollenBtn: 'Coletar pólen: {name}',
      pollinateBtn: 'Polinizar {name}!',
      pollenCollectedMsg: 'Bzz! Pólen dourado coletado em {name}! Voe até outra flor!',
      pollinatedMsg: 'Eba! Pólen de {from} polinizou {to}! ({count} flores ajudadas!)',
      rideMayaBtn: 'Pousar na Cabeça da Maya!',
      rideBanner: 'Carona na Maya até {name}!',
      rideBannerArrived: 'A Maya te trouxe até {name}!',
      rideHopOff: 'Descer',
      plantTitle: 'Plante Sua Própria Semente!',
      plantSubtitle: 'Escolha uma semente para plantar bem na sua frente! Depois abra História [T] e deslize até 2035 para ver crescer.',
      plantedListLabel: 'Seu Jardim ({count})',
      seedPlantedMsg: 'Plantou {name}! Deslize História até 2035 para ver crescer!',
      seeIn2035: 'Avançar p/ 2035',
      removeSeed: 'Tirar',
      noSeedsYet: 'Nenhuma semente ainda — escolha a primeira acima!',
      voiceRecord: 'Gravar Minha História',
      voiceStop: 'Parar Gravação',
      voicePlay: 'Ouvir História',
      voiceDelete: 'Apagar',
      voiceSaved: 'Salvo neste aparelho!',
      voiceUnavailable: 'Microfone indisponível neste aparelho.',
      voiceDenied: 'Libere o microfone para gravar uma história da família.',
      switchNightHint: 'Ir para a Noite',
      switchDayHint: 'Ir para o Dia',
      snapBtn: 'Capturar Carta!',
      welcomeSubtitle: 'Comece no modo Espírito e percorra esta terra real desde 2020! Vire a Maya, uma Borboleta ou uma Formiga entre couves gigantes — e colecione 14 cartas da natureza!',
      welcomeCta: 'Começar como Espírito',
      legendMorph: 'Transformar: Toque ou [C]',
      legendAnt: 'Formiga/Lagarta: Sobe paredes & couves!',
      legendMove: 'Andar: WASD/Setas • Subir: [Espaço] • Descer: [Shift]',
      legendStory: 'Linha do Tempo: [T] 2020 → 2035',
      legendSnap: 'Capturar: [E] perto',
      cam1pLabel: '1ª',
      cam3pLabel: '3ª',
      camToggleHint: 'Alternar câmera 1ª / 3ª pessoa (tecla O)',
      sunsetAutoInvite: '🌅 Chegou o pôr do sol! Nos próximos 5 minutos, vire a Borboleta 🦋 e voe bem alto [Espaço] para desbloquear a foto secreta!',
      sunsetButterflyOnlyHint: 'Dica: Para desbloquear a foto real do pôr do sol, vire a Borboleta 🦋 e voe acima de 8,5m no pôr do sol!',
      seeRide3pBtn: 'Ver Maya + Eu em 3D',
      jumpBtn: 'Pular',
      flapBtn: 'Subir',
      downBtn: 'Descer',
      climbingBadge: '🧗 Escalando!',
      legendDrum: 'Tambor: [1–6] quando aberto',
      legendSunset: 'Missão Pôr do Sol: Voe alto de Borboleta/Tucano!',
      sunsetBtn: 'Pôr do sol',
      sunsetUnlockedBtn: 'Foto do Pôr do Sol ✨',
      sunsetAltitudeBadge: '🌅 {alt}/{goal}m',
      sunsetReadyBadge: '🌅 Suba mais alto!',
      sunsetModalTitle: 'Pôr do Sol nas Alturas Desbloqueado!',
      sunsetModalStamp: 'Foto Real de Drone · Paraíso',
      sunsetModalSubtitle: 'Você voou acima das copas ao entardecer — veja a foto real feita de drone sobre o domo, a casa e o lago de Paraíso!',
      sunsetModalLookBtn: 'Olhar o Pôr do Sol',
      sunsetEncourageMsg: 'Dica! Vire 🦋 Borboleta ou 🦜 Tucano no pôr do sol e segure [Espaço] / ▲ para voar bem alto e desbloquear uma foto real de drone!',
      sunsetInviteAction: 'Voar de Borboleta',
      sunsetToucanAction: 'Voar de Tucano',
      sunsetCardLockedTitle: 'Foto Secreta do Pôr do Sol',
      sunsetCardLockedHint: 'Vire Borboleta, Abelha ou Tucano no pôr do sol e suba acima de {goal}m para desbloquear!',
      sunsetCardOpenBtn: 'Ver Foto',
      newSticker: 'Nova Carta!',
      alreadyFound: 'No seu Baralho',
      awesomeBtn: 'Continuar Explorando!',
      visitSpot: 'Ir Até Lá',
      challengePrefix: 'Desafio:',
      morphAsBtn: 'Virar {name}',
      rarityCommon: 'Comum',
      rarityUncommon: 'Incomum',
      rarityRare: 'Maravilha Rara',
      albumTitle: 'Álbum de Cartas da Natureza',
      albumComplete: 'Todas as 14 cartas coletadas! Guardião de Paraíso!',
      albumProgress: '{found} de {total} cartas coletadas',
      resetAlbum: 'Recomeçar Álbum',
      resetConfirm: 'Limpar todas as cartas coletadas e começar de novo?',
      silhouetteName: 'Mistério ({category})',
      dayBadge: 'Dia',
      nightBadge: 'Noite',
      anyBadge: 'Sempre',
      catFauna: 'Animal',
      catInsect: 'Inseto',
      catPlant: 'Planta',
      catWonder: 'Maravilha',
      questAllDone: 'Todas as 14 cartas! Vire bichinhos ou toque o tambor.',
      questFindPrefix: 'Ache:',
      questTimeTipNight: 'Magia noturna! Mude para a Noite.',
      questTimeTipDay: 'Amigo do sol! Mude para o Dia.',
      mayaAllDone: 'Au! Pegamos todas as cartas do Explorador de Paraíso! Tente virar Formiga no Jardim das Couves!',
      mayaFoundNear: 'Au! {name} está bem pertinho! Toque em Capturar Carta!',
      mayaGuideDay: 'Au! Me segue até {name} — faltam uns {dist}m!',
      mayaGuideNight: 'Au! {name} aparece de noite! Mude para Noite que eu te levo lá.',
      mayaGuideWakeDay: 'Au! {name} ama o sol! Mude para Dia para a gente encontrar.',
      mayaMorphed: 'Sentindo o mundo como {name}: {note}',
      drumTitle: 'Tambor de Língua do Ateliê',
      drumSubtitle: 'Feito à mão na oficina de Paraíso! Toque nas teclas de madeira ou aperte 1–6 para criar músicas da floresta.',
      drumMelodyBtn: 'Tocar Melodia p/ Maya',
      timelineTitle: 'Vida nesta Terra (2020 → 2035)',
      timelineSubtitle: 'Deslize o tempo para ver cada árvore crescer desde a primeira muda plantada em Paraíso!',
      timelineYearLabel: 'Ano:',
      close: 'Fechar',
      senseFormat: '{emoji} {name} · Olhos {height} · Ritmo {pace}',
      gameStartedStatus: 'Explorador de Paraíso iniciado no modo Espírito. Aperte C para virar Maya, Formiga ou Borboleta.',
      gameExitedStatus: 'Voltou ao mapa do lote.'
    }
  };

  // Playable organism forms — camera height, speed, zoom, near-plane & feel adapt live!
  var CREATURES = [
    {
      id: 'ghost',
      emoji: '👻',
      name: { en: 'Ghost', pt: 'Espírito' },
      heightLabel: { en: '3.6 m', pt: '3,6 m' },
      paceLabel: { en: 'Float', pt: 'Flutuar' },
      note: {
        en: 'Drifting calmly above the whole garden like a curious breeze.',
        pt: 'Flutuando calmo sobre todo o jardim como uma brisa curiosa.'
      },
      eyeHeightM: 3.6,
      speed: 6.2,
      sprintSpeed: 11.5,
      turnSpeed: 1.75,
      fovZoom: 0.92,
      near: 0.22,
      bobAmp: 0.16,
      bobFreq: 1.4,
      hoverFloat: true,
      canFly: true,
      canClimb: false,
      jumpVelocity: 3.2,
      gravity: 4.5,
      soundPitch: 520
    },
    {
      id: 'maya',
      emoji: '🐕',
      name: { en: 'Maya', pt: 'Maya' },
      heightLabel: { en: '55 cm', pt: '55 cm' },
      paceLabel: { en: 'Fast Trot', pt: 'Trote' },
      note: {
        en: 'Fast Border Collie paws, warm dog-height view of trails and trees!',
        pt: 'Patas rápidas de Border Collie, visão na altura da Maya pelas trilhas!'
      },
      eyeHeightM: 0.55,
      speed: 7.4,
      sprintSpeed: 12.2,
      turnSpeed: 2.05,
      fovZoom: 1.06,
      near: 0.12,
      bobAmp: 0.045,
      bobFreq: 9.5,
      hoverFloat: false,
      canFly: false,
      canClimb: false,
      jumpVelocity: 5.2,
      gravity: 12.5,
      soundPitch: 480
    },
    {
      id: 'ant',
      emoji: '🐜',
      name: { en: 'Ant', pt: 'Formiga' },
      heightLabel: { en: '2.8 cm', pt: '2,8 cm' },
      paceLabel: { en: 'Tiny Scurry', pt: 'Passinhos' },
      note: {
        en: 'Tiny soil-level world! Walk up walls or kale stems like a real ant — look up to climb!',
        pt: 'Mundo minúsculo! Suba paredes ou talos de couve como uma formiga — olhe p/ cima p/ escalar!'
      },
      eyeHeightM: 0.028,
      speed: 0.36,
      sprintSpeed: 0.72,
      turnSpeed: 2.1,
      fovZoom: 1.42,
      near: 0.012,
      bobAmp: 0.008,
      bobFreq: 15.0,
      hoverFloat: false,
      canFly: false,
      canClimb: true,
      canJump: false,
      jumpVelocity: 0,
      gravity: 9.5,
      soundPitch: 980,
      showKaleShortcut: true
    },
    {
      id: 'caterpillar',
      emoji: '🐛',
      name: { en: 'Caterpillar', pt: 'Lagarta' },
      heightLabel: { en: '6 cm', pt: '6 cm' },
      paceLabel: { en: 'Slow Crawl', pt: 'Rastejar' },
      note: {
        en: 'Soft slow leaf crawl — climb walls, stems, and beds just by looking up as you walk!',
        pt: 'Passeio devagarinho — suba paredes, talos e canteiros olhando p/ cima ao andar!'
      },
      eyeHeightM: 0.06,
      speed: 0.52,
      sprintSpeed: 0.95,
      turnSpeed: 1.45,
      fovZoom: 1.32,
      near: 0.025,
      bobAmp: 0.014,
      bobFreq: 4.5,
      hoverFloat: false,
      canFly: false,
      canClimb: true,
      canJump: false,
      jumpVelocity: 0,
      gravity: 8.5,
      soundPitch: 740,
      showKaleShortcut: true
    },
    {
      id: 'bee',
      emoji: '🐝',
      name: { en: 'Bee', pt: 'Abelha' },
      heightLabel: { en: '1.6 m', pt: '1,6 m' },
      paceLabel: { en: 'Buzzing', pt: 'Zumbido' },
      note: {
        en: 'Zip between real flowers to carry golden pollen from one bloom to another!',
        pt: 'Voe entre flores reais carregando pólen dourado de uma flor para outra!'
      },
      eyeHeightM: 1.6,
      speed: 5.8,
      sprintSpeed: 9.6,
      turnSpeed: 2.2,
      fovZoom: 0.94,
      near: 0.12,
      bobAmp: 0.14,
      bobFreq: 7.5,
      hoverFloat: true,
      canFly: true,
      canClimb: false,
      canPollinate: true,
      jumpVelocity: 3.8,
      gravity: 5.0,
      soundPitch: 880
    },
    {
      id: 'butterfly',
      emoji: '🦋',
      name: { en: 'Butterfly', pt: 'Borboleta' },
      heightLabel: { en: '2.3 m', pt: '2,3 m' },
      paceLabel: { en: 'Flutter', pt: 'Bater asas' },
      note: {
        en: 'Light airy flight between blossoms, passionfruit vines, and sunlight — you can pollinate flowers!',
        pt: 'Voo leve entre flores, maracujazeiros e raios de sol — você pode polinizar flores!'
      },
      eyeHeightM: 2.35,
      speed: 5.0,
      sprintSpeed: 8.4,
      turnSpeed: 2.0,
      fovZoom: 0.90,
      near: 0.14,
      bobAmp: 0.24,
      bobFreq: 2.6,
      hoverFloat: true,
      canFly: true,
      canClimb: false,
      canPollinate: true,
      jumpVelocity: 3.6,
      gravity: 5.0,
      soundPitch: 660
    },
    {
      id: 'toad',
      emoji: '🐸',
      name: { en: 'Toad', pt: 'Sapo' },
      heightLabel: { en: '11 cm', pt: '11 cm' },
      paceLabel: { en: 'Hops', pt: 'Saltos' },
      note: {
        en: 'Low night-garden hops along the stone walkways hunting slugs!',
        pt: 'Saltinhos baixos pelas pedras à noite cuidando da horta!'
      },
      eyeHeightM: 0.11,
      speed: 1.35,
      sprintSpeed: 2.3,
      turnSpeed: 1.7,
      fovZoom: 1.15,
      near: 0.045,
      bobAmp: 0.13,
      bobFreq: 4.2,
      hoverFloat: false,
      canFly: false,
      canClimb: false,
      jumpVelocity: 4.9,
      gravity: 11.5,
      soundPitch: 240
    },
    {
      id: 'toucan',
      emoji: '🦜',
      name: { en: 'Toucan', pt: 'Tucano' },
      heightLabel: { en: '5.8 m', pt: '5,8 m' },
      paceLabel: { en: 'Canopy Glide', pt: 'Planar' },
      note: {
        en: 'High above the avocado tree, dome, and A-Frame solar roof!',
        pt: 'Lá no alto acima do abacateiro, do domo e da Casa A-Frame!'
      },
      eyeHeightM: 5.8,
      speed: 8.5,
      sprintSpeed: 14.0,
      turnSpeed: 1.6,
      fovZoom: 0.84,
      near: 0.25,
      bobAmp: 0.18,
      bobFreq: 1.6,
      hoverFloat: true,
      canFly: true,
      canClimb: false,
      jumpVelocity: 4.0,
      gravity: 4.8,
      soundPitch: 360
    }
  ];

  var TILE_DOME_COORDS = { x: 66.0, z: 22.55 };

  var TILE_DOME_STAGES = [
    { stage: 1, emoji: '⭕', name: { en: '1. Base Cedar Ring', pt: '1. Anel Base de Cedro' } },
    { stage: 2, emoji: '△', name: { en: '2. Lower Geodesic Struts', pt: '2. Triângulos Inferiores' } },
    { stage: 3, emoji: '⬡', name: { en: '3. Upper Geodesic Crown', pt: '3. Coroa Geodésica' } },
    { stage: 4, emoji: '✨', name: { en: '4. Skylight Glass Cap', pt: '4. Cobertura & Claraboia' } }
  ];

  var BERRY_SNACK_SPOTS = [
    { id: 'dome-berry-1', x: 102.20, z: 18.32 },
    { id: 'dome-berry-2', x: 101.96, z: 17.78 },
    { id: 'dome-berry-3', x: 102.45, z: 18.62 },
    { id: 'outer-berry-1', x: 101.32, z: 17.56 }
  ];

  // 5 iconic figures on the Ø 6.0 m Geodesic Dome inner white trencadís mosaic wall (dCx=100.15, dCz=18.85, r=1.78 m)
  var MOSAIC_HUNT = [
    { id: 'butterfly', emoji: '🦋', angleDeg: 136, x: 98.87, z: 20.09, name: { en: 'Orange Butterfly', pt: 'Borboleta Laranja' } },
    { id: 'mushroom',  emoji: '🍄', angleDeg: 54,  x: 101.20, z: 20.29, name: { en: 'Red Toadstool', pt: 'Cogumelo Vermelho' } },
    { id: 'cactus',    emoji: '🌵', angleDeg: 94,  x: 100.03, z: 20.63, name: { en: 'Green Cactus', pt: 'Cacto Verde' } },
    { id: 'serpent',   emoji: '🐍', angleDeg: 34,  x: 101.63, z: 19.85, name: { en: 'Green Serpent', pt: 'Serpente Verde' } },
    { id: 'cat',       emoji: '🐱', angleDeg: 74,  x: 100.64, z: 20.56, name: { en: 'Russet Cat', pt: 'Gatinho Ruivo' } }
  ];

  // Real flowering plants mapped in _data/lote.csv for Bee & Butterfly pollination!
  var POLLINATION_FLOWERS = [
    { id: 'flor-maracuja', emoji: '🌺', x: 98.5, z: 16.5, name: { en: 'Passionflower', pt: 'Flor de Maracujá' } },
    { id: 'girassol-aframe', emoji: '🌻', x: 84.5, z: 25.0, name: { en: 'Sunflower', pt: 'Girassol no Pomar' } },
    { id: 'flor-jasmim-poeta', emoji: '🌼', x: 109.1, z: 37.9, name: { en: 'Poet Jasmine', pt: 'Jasmim-do-Poeta' } },
    { id: 'flor-jurubeba', emoji: '🌸', x: 93.2, z: 14.5, name: { en: 'Jurubeba Blossom', pt: 'Flor de Jurubeba' } },
    { id: 'cravina-jardim', emoji: '🌷', x: 94.5, z: 31.2, name: { en: 'Garden Pink', pt: 'Cravina-de-Jardim' } },
    { id: 'horta-manjericao-flor', emoji: '🌿', x: 88.2, z: 18.5, name: { en: 'Sweet Basil Flower', pt: 'Manjericão em Flor' } },
    { id: 'horta-rabanete-flor-aframe', emoji: '💮', x: 94.3, z: 35.8, name: { en: 'Radish Blossom', pt: 'Rabanete em Flor' } }
  ];

  var MAX_CUSTOM_SEEDS = 24;
  var SUNSET_PHOTO_URL = '/images/lote/sunset-drone-paraiso.jpg';
  var SUNSET_ALTITUDE_M = 8.5;
  var SUNSET_FLYERS = ['butterfly'];
  var AUTO_DAY_MS = 15 * 60 * 1000;
  var AUTO_SUNSET_MS = 5 * 60 * 1000;

  var STAGE_LINKS = [
    { id: 'sunset-butterfly', emoji: '🌅', en: 'Sunset Butterfly Flight', pt: 'Voo da Borboleta no Pôr do Sol', desc: { en: 'Jump straight to Golden Sunset morphed as the Butterfly.', pt: 'Vá direto ao Pôr do Sol dourado como Borboleta.' } },
    { id: 'ant-dome', emoji: '🐜', en: 'Ant Inside Dome', pt: 'Formiga no Domo', desc: { en: 'Explore under giant purple kale & trencadís mosaic.', pt: 'Explore embaixo das couves e mosaico no Domo.' } },
    { id: 'night-patrol', emoji: '🐸', en: 'Night Patrol', pt: 'Patrulha Noturna', desc: { en: 'Jump to nightfall when toads & giant moths wake up.', pt: 'Vá direto à noite com sapos e mariposas gigantes.' } },
    { id: 'winter-stars', emoji: '🌌', en: 'Winter Stars & Moon', pt: 'Inverno, Lua & Constelações', desc: { en: 'Special night sky with Moon phases & Southern Cross!', pt: 'Céu especial de inverno com fases da Lua e Cruzeiro do Sul!' } },
    { id: 'tile-dome-build', emoji: '🏛', en: 'Tile Dome Builder', pt: 'Construir Domo de Telhas', desc: { en: 'Open the isometric geodesic roof builder challenge.', pt: 'Abra o desafio isométrico de montar o teto do domo.' } },
    { id: 'fire-pit', emoji: '🔥', en: 'Campfire Circle', pt: 'Fogueira & Meia-Lua', desc: { en: 'Visit the stone fire pit ring and amphitheater bench.', pt: 'Visite o círculo de pedras da fogueira e a meia-lua.' } }
  ];

  var ACHIEVEMENTS = [
    { id: 'first-card', emoji: '🌱', title: { en: 'First Discovery', pt: 'Primeira Descoberta' }, req: { en: 'Collect 1 nature card', pt: 'Colete 1 carta da natureza' }, check: function (s) { return (s.foundIds || []).length >= 1; } },
    { id: 'explorer-5', emoji: '🧭', title: { en: 'Trail Scout', pt: 'Explorador das Trilhas' }, req: { en: 'Collect 5 nature cards', pt: 'Colete 5 cartas da natureza' }, check: function (s) { return (s.foundIds || []).length >= 5; } },
    { id: 'pollinator', emoji: '🌸', title: { en: 'Pollen Courier', pt: 'Mensageiro do Pólen' }, req: { en: 'Pollinate 1 real flower', pt: 'Polinize 1 flor real' }, check: function (s) { return (s.pollinations || 0) >= 1; } },
    { id: 'mosaic-hunter', emoji: '🧩', title: { en: 'Mosaic Detective', pt: 'Detetive do Mosaico' }, req: { en: 'Spot 3 Dome mosaic figures', pt: 'Ache 3 figuras do mosaico' }, check: function (s) { return (s.mosaicFoundIds || []).length >= 3; } },
    { id: 'photo-scout', emoji: '📸', title: { en: 'Field Photographer', pt: 'Fotógrafo de Campo' }, req: { en: 'Save 1 binocular/loupe photo', pt: 'Tire 1 foto c/ binóculo ou lupa' }, check: function (s) { return (s.observationPhotos || []).length >= 1; } },
    { id: 'sunset-flier', emoji: '🌅', title: { en: 'Golden Sky Flier', pt: 'Voo Dourado' }, req: { en: 'Unlock the Butterfly sunset photo', pt: 'Desbloqueie a foto do pôr do sol' }, check: function (s) { return Boolean(s.sunsetPhotoUnlocked); } },
    { id: 'bio-scholar', emoji: '🔍', title: { en: 'Bio Scholar', pt: 'Guardião da Bio' }, req: { en: 'Study 5 Field Guide species', pt: 'Estude 5 espécies no Guia' }, check: function (s) { return (s.bioStudiedIds || []).length >= 5; } },
    { id: 'card-master', emoji: '👑', title: { en: 'Paradise Guardian', pt: 'Guardião de Paraíso' }, req: { en: 'Collect all 14 nature cards', pt: 'Colete todas as 14 cartas' }, check: function (s) { return (s.foundIds || []).length >= 14; } }
  ];

  function computeUnlockedAchievements(state) {
    var s = state || {};
    return ACHIEVEMENTS.filter(function (a) { return a.check(s); }).map(function (a) { return a.id; });
  }

  function isWinterStarsUnlocked(state) {
    if (!state) return false;
    if (state.constellationsUnlocked) return true;
    return computeUnlockedAchievements(state).length >= 5 || (Number(state.natureStars) || 0) >= 18;
  }

  function advanceClockHour(currentHour, dtSec) {
    var hr = Number(currentHour);
    if (!Number.isFinite(hr)) hr = DEFAULT_DAY_HOUR;
    var step = Math.max(0, Number(dtSec) || 0) * HOURS_PER_REAL_SEC;
    return ((hr + step) % 24 + 24) % 24;
  }

  function formatGameClock(sunHour) {
    var norm = ((Number(sunHour) || 0) % 24 + 24) % 24;
    var totalMin = Math.floor(norm * 60 + 0.001) % 1440;
    var hh = Math.floor(totalMin / 60);
    var mm = totalMin % 60;
    return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
  }

  function getCreatureLockReason(creatureId, state, sunHour) {
    var cards = (state && Array.isArray(state.foundIds)) ? state.foundIds.length : 0;
    var polls = (state && Number(state.pollinations)) || 0;
    var night = isNightHour(sunHour);
    if (creatureId === 'ghost' || creatureId === 'maya' || creatureId === 'ant' || creatureId === 'butterfly') return null;
    if (creatureId === 'caterpillar' && cards < 1) return { en: 'Find 1 card first to unlock Caterpillar!', pt: 'Ache 1 carta primeiro para liberar a Lagarta!' };
    if (creatureId === 'bee' && cards < 2 && polls < 1) return { en: 'Find 2 cards (or pollinate 1 flower) to unlock Bee!', pt: 'Ache 2 cartas (ou polinize 1 flor) p/ liberar a Abelha!' };
    if (creatureId === 'toad' && cards < 3 && !night) return { en: 'Find 3 cards (or visit at Night) to unlock Toad!', pt: 'Ache 3 cartas (ou visite à Noite) p/ liberar o Sapo!' };
    if (creatureId === 'toucan' && cards < 5) return { en: 'Find 5 cards to unlock Toucan!', pt: 'Ache 5 cartas para liberar o Tucano!' };
    return null;
  }

  function checkCardRequirement(sticker, state, sunHour) {
    if (!sticker) return { ok: false, reason: '' };
    var cards = (state && Array.isArray(state.foundIds)) ? state.foundIds.length : 0;
    var polls = (state && Number(state.pollinations)) || 0;
    var cid = (state && state.creatureId) || 'ghost';
    var lang = (state && state.lang) === 'pt' ? 'pt' : 'en';
    if (!isStickerActiveNow(sticker, sunHour)) {
      return { ok: false, reason: lang === 'pt' ? (sticker.timeWindow === 'night' ? '🔒 Só aparece à Noite!' : '🔒 Só aparece de Dia!') : (sticker.timeWindow === 'night' ? '🔒 Only active at Night!' : '🔒 Only active during Day!') };
    }
    if (sticker.minCards && cards < sticker.minCards) {
      return { ok: false, reason: lang === 'pt' ? ('🔒 Ache ' + sticker.minCards + ' cartas primeiro!') : ('🔒 Find ' + sticker.minCards + ' cards first!') };
    }
    if (sticker.minPollinations && polls < sticker.minPollinations) {
      return { ok: false, reason: lang === 'pt' ? '🔒 Polinize 1 flor antes!' : '🔒 Pollinate 1 flower first!' };
    }
    if (Array.isArray(sticker.requiredCreatures) && sticker.requiredCreatures.length && sticker.requiredCreatures.indexOf(cid) === -1) {
      var names = sticker.requiredCreatures.map(function (rid) {
        var rc = getCreature(rid);
        return rc.emoji + ' ' + rc.name[lang];
      }).join(' / ');
      return { ok: false, reason: lang === 'pt' ? ('🔒 Vire ' + names + '!') : ('🔒 Morph into ' + names + '!') };
    }
    return { ok: true, reason: '' };
  }

  function computeAutoSunHour(elapsedMs, sunsetHour) {
    var ms = Math.max(0, Number(elapsedMs) || 0);
    var target = Number.isFinite(Number(sunsetHour)) && Number(sunsetHour) > 12 ? Number(sunsetHour) : 19.45;
    if (ms < AUTO_DAY_MS) {
      var dayT = ms / AUTO_DAY_MS;
      return { phase: 'day', hour: DEFAULT_DAY_HOUR + (target - 0.80 - DEFAULT_DAY_HOUR) * dayT };
    }
    if (ms < AUTO_DAY_MS + AUTO_SUNSET_MS) {
      var sunT = (ms - AUTO_DAY_MS) / AUTO_SUNSET_MS;
      return { phase: 'sunset', hour: (target - 0.72) + sunT * 1.25 };
    }
    return { phase: 'night', hour: DEFAULT_NIGHT_HOUR };
  }

  function trackEvent(eventName, params) {
    try {
      if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
        window.gtag('event', String(eventName), Object.assign({ app: 'paradise_explorer' }, params || {}));
      }
    } catch (_) {}
  }

  function isSunsetHour(sunHour, sunsetHour) {
    var hr = Number(sunHour);
    if (!Number.isFinite(hr)) return false;
    var target = Number.isFinite(Number(sunsetHour)) && Number(sunsetHour) > 12 ? Number(sunsetHour) : 19.45;
    return hr >= target - 0.75 && hr <= target + 0.58;
  }

  function canUnlockSunsetPhoto(creatureId, altitudeM, sunHour, sunsetHour) {
    if (SUNSET_FLYERS.indexOf(creatureId) === -1) return false;
    if (!Number.isFinite(Number(altitudeM)) || Number(altitudeM) < SUNSET_ALTITUDE_M) return false;
    return isSunsetHour(sunHour, sunsetHour);
  }

  var SEED_TYPES = [
    { id: 'sunflower', emoji: '🌻', name: { en: 'Sunflower', pt: 'Girassol' } },
    { id: 'strawberry', emoji: '🍓', name: { en: 'Strawberry', pt: 'Morango' } },
    { id: 'kale', emoji: '🥬', name: { en: 'Giant Kale', pt: 'Couve Gigante' } },
    { id: 'orange', emoji: '🍊', name: { en: 'Orange Tree', pt: 'Laranjeira' } },
    { id: 'araucaria', emoji: '🌲', name: { en: 'Araucária Pine', pt: 'Pinheiro Araucária' } }
  ];

  function computeSeedSpot(pose, distM) {
    var d = Number(distM) > 0 ? Number(distM) : 2.2;
    var yaw = (pose && Number(pose.yawRad)) || 0;
    var bx = (pose && Number.isFinite(pose.x)) ? pose.x : 84.5;
    var bz = (pose && Number.isFinite(pose.z)) ? pose.z : 22.0;
    var sx = Math.min(112.0, Math.max(58.0, bx + Math.sin(yaw) * d));
    var sz = Math.min(50.0, Math.max(4.0, bz - Math.cos(yaw) * d));
    return { x: Math.round(sx * 100) / 100, z: Math.round(sz * 100) / 100 };
  }

  function addCustomSeed(state, seedKind, pose, year, lang) {
    var spec = SEED_TYPES.find(function (tItem) { return tItem.id === seedKind; }) || SEED_TYPES[0];
    var list = Array.isArray(state.customSeeds) ? state.customSeeds.slice() : [];
    if (list.length >= MAX_CUSTOM_SEEDS) list.shift();
    var spot = computeSeedSpot(pose, 2.2);
    var seed = {
      id: 's' + Date.now().toString(36) + Math.floor(Math.random() * 999),
      kind: spec.id,
      x: spot.x,
      z: spot.z,
      plantedYear: Number(year) || 2026,
      label: spec.emoji + ' ' + spec.name[lang === 'pt' ? 'pt' : 'en']
    };
    list.push(seed);
    return { state: Object.assign({}, state, { customSeeds: list }), seed: seed, spec: spec };
  }

  function removeCustomSeed(state, seedId) {
    var list = Array.isArray(state.customSeeds) ? state.customSeeds.filter(function (s) { return s.id !== seedId; }) : [];
    return Object.assign({}, state, { customSeeds: list });
  }

  function setTileDomeRoofStage(state, stage) {
    var clamped = Math.max(0, Math.min(TILE_DOME_STAGES.length, Math.floor(Number(stage) || 0)));
    return Object.assign({}, state, { tileDomeRoofStage: clamped });
  }

  // Real story milestones from _data/lote.csv planting years
  var TIMELINE_MILESTONES = [
    {
      year: 2020,
      emoji: '🌱',
      title: { en: 'The Very First Tree', pt: 'A Primeira Árvore' },
      story: {
        en: 'In June 2020, the native Guajuvira tree was planted — the beginning of bringing forest life back to this land.',
        pt: 'Em junho de 2020, a árvore nativa Guajuvira foi plantada — o começo do sonho de trazer a floresta de volta.'
      }
    },
    {
      year: 2021,
      emoji: '🌿',
      title: { en: 'Cinnamon & Windbreak', pt: 'Canela & Cortina Viva' },
      story: {
        en: 'Cinnamon trees, Pitanga, Guava, and the 9-tree Portuguese Cedar curtain took root to shelter the future garden.',
        pt: 'Canelas, Pitanga, Goiaba e a cortina de 9 Cedrinhos criaram raízes para proteger o futuro jardim.'
      }
    },
    {
      year: 2022,
      emoji: '🍊',
      title: { en: 'The Fruit Orchard Arrives', pt: 'Nasce o Pomar' },
      story: {
        en: 'Oranges, tangerines, peaches, plums, grapes, starfruit, avocado, and jabuticaba turned the meadow into an edible forest!',
        pt: 'Laranjas, bergamotas, pêssegos, ameixas, uvas, carambola, abacate e jabuticaba transformaram o campo em floresta comestível!'
      }
    },
    {
      year: 2023,
      emoji: '🏡',
      title: { en: 'A-Frame, Jasmine & Araucária', pt: 'Casa, Jasmim & Araucária' },
      story: {
        en: 'Jasmine, blue palm, and an Araucária pine joined the home, welcoming moths, butterflies, and songbirds.',
        pt: 'Jasmim, palmeira-azul e um pinheiro Araucária chegaram para receber mariposas, borboletas e pássaros.'
      }
    },
    {
      year: 2026,
      emoji: '🍫',
      title: { en: 'Tropical & Amazonian Boom', pt: 'Expansão Tropical & Amazônica' },
      story: {
        en: 'Cacao, cupuaçu, guaraná, miracle fruit, coffee, spices, berries, and purple-stem kale inside the 6m Dome!',
        pt: 'Cacau, cupuaçu, guaraná, fruta-do-milagre, café, especiarias, berries e couves no Domo de 6m!'
      }
    },
    {
      year: 2035,
      emoji: '🌳',
      title: { en: 'The Future Food Forest', pt: 'A Floresta do Futuro' },
      story: {
        en: 'Imagine every tiny 2026 sapling grown tall, feeding toucans, bees, frogs, and kids picking sweet fruit in the shade!',
        pt: 'Imagine cada mudinha de 2026 bem grande, alimentando tucanos, abelhas, sapos e crianças colhendo frutas na sombra!'
      }
    }
  ];

  // Curated 14 Pokémon-style Nature Cards mapped to real _data/lote.csv IDs & coordinates
  var STICKERS = [
    {
      id: 'maya',
      csvId: 'fauna-maya-border-collie',
      emoji: '🐕',
      category: 'fauna',
      rarity: 3,
      timeWindow: 'any',
      creatureId: 'maya',
      x: 76.15,
      z: 10.65,
      radiusM: 3.8,
      title: { en: 'Maya the Border Collie', pt: 'Maya (Border Collie)' },
      hint: {
        en: 'Our 3-year-old farm guardian loves the Casinha veranda and trails.',
        pt: 'Nossa guardiã de 3 anos adora a varanda da Casinha e as trilhas.'
      },
      fact: {
        en: 'Maya follows the carpentry in the Ateliê, patrols between the A-Frame, Campfire, and Stone Pond, and drinks from her blue-roofed doghouse!',
        pt: 'Maya acompanha a marcenaria no Ateliê, patrulha entre a Casa A-Frame, a Fogueira e o Lago de Pedra e bebe água na casinha de telhado azul!'
      },
      challenge: {
        en: 'Morph into Maya and trot between the A-Frame and Ateliê!',
        pt: 'Vire a Maya e dê uma corridinha entre a Casa A-Frame e o Ateliê!'
      }
    },
    {
      id: 'giant-kale',
      csvId: 'horta-couve-roxa-domo',
      emoji: '🥬',
      category: 'plant',
      rarity: 2,
      timeWindow: 'any',
      creatureId: 'ant',
      x: 101.4,
      z: 17.5,
      radiusM: 3.0,
      requiredCreatures: ['ant', 'caterpillar'],
      title: { en: 'Giant Purple-Stem Kale', pt: 'Couve de Talo Roxo Gigante' },
      hint: {
        en: 'Inside the round Geodesic Dome! Best explored shrunk down as an Ant!',
        pt: 'Dentro do Domo Geodésico! Fica incrível explorando como Formiga!'
      },
      fact: {
        en: 'Inside the Dome, purple-stem kale grows thick and tender away from frost! Shrink down to Ant size (2.8 cm) and every leaf looks like a skyscraper canopy.',
        pt: 'Dentro do Domo, a couve de talo roxo cresce firme protegida das geadas! Vire Formiga (2,8 cm) e cada folha parece um arranha-céu verde.'
      },
      challenge: {
        en: 'Morph into an Ant and walk under the kale leaves inside the Dome!',
        pt: 'Vire Formiga e caminhe sob as folhas de couve dentro do Domo!'
      }
    },
    {
      id: 'strawberry',
      csvId: 'fruto-morango-canteiro',
      emoji: '🍓',
      category: 'plant',
      rarity: 1,
      timeWindow: 'day',
      x: 101.0,
      z: 17.5,
      radiusM: 3.0,
      title: { en: 'Garden Strawberry', pt: 'Morango do Canteiro' },
      hint: {
        en: 'Tucked into the raised mosaic beds right next to the kale in the Dome.',
        pt: 'Escondidinho nos canteiros em mosaico bem perto da couve no Domo.'
      },
      fact: {
        en: 'Strawberries are the only fruit that wear their seeds on the outside — around 200 tiny seeds on a single sweet berry!',
        pt: 'O morango é a única fruta com as sementes do lado de fora — cerca de 200 sementinhas numa única fruta doce!'
      },
      challenge: {
        en: 'Try viewing the strawberry patch as a Caterpillar!',
        pt: 'Experimente olhar o canteiro de morangos como uma Lagarta!'
      }
    },
    {
      id: 'dome',
      csvId: 'domo-geodesico-exterior',
      emoji: '🛖',
      category: 'wonder',
      rarity: 2,
      timeWindow: 'any',
      x: 99.0,
      z: 20.8,
      radiusM: 3.6,
      minCards: 2,
      title: { en: 'Geodesic Dome (6m)', pt: 'Domo Geodésico (6m)' },
      hint: {
        en: 'Look for the round geometric greenhouse beside the A-Frame house.',
        pt: 'Procure a estufa redonda geométrica ao lado da Casa A-Frame.'
      },
      fact: {
        en: 'Triangles are the strongest shape in nature! This 6-meter dome protects winter greens and a brick mandala garden from frost and heavy rain.',
        pt: 'Triângulos são a forma mais forte da natureza! Este domo de 6m protege as hortaliças e uma mandala de tijolos contra geadas e chuva forte.'
      },
      challenge: {
        en: 'Morph into a Toucan and glide high above the Dome triangles!',
        pt: 'Vire Tucano e plane bem alto por cima dos triângulos do Domo!'
      }
    },
    {
      id: 'slit-drum',
      csvId: 'atelie-tambor-lingua-xilofone',
      emoji: '🥁',
      category: 'wonder',
      rarity: 2,
      timeWindow: 'any',
      x: 63.4,
      z: 10.2,
      radiusM: 3.6,
      opensDrum: true,
      title: { en: 'Ateliê Slit Drum', pt: 'Tambor de Língua do Ateliê' },
      hint: {
        en: 'Head west to the woodshop (Ateliê) where instruments are handcrafted.',
        pt: 'Vá para oeste até o Ateliê onde os instrumentos são feitos à mão.'
      },
      fact: {
        en: 'Carved out of hollow wood, each wooden tongue vibrates at a different note when tapped — just like a tiny wooden songbird chorus!',
        pt: 'Esculpido em madeira oca, cada língua de madeira vibra numa nota diferente ao ser batida — como um coral de madeira!'
      },
      challenge: {
        en: 'Open the Drum button and invent a 3-note secret signal for Maya!',
        pt: 'Abra o botão Tambor e invente um sinal secreto de 3 notas p/ Maya!'
      }
    },
    {
      id: 'toucan',
      csvId: 'fauna-tucano-bico-verde',
      emoji: '🦜',
      category: 'fauna',
      rarity: 3,
      timeWindow: 'day',
      creatureId: 'toucan',
      x: 85.1,
      z: 10.5,
      radiusM: 4.0,
      minCards: 4,
      requiredCreatures: ['toucan', 'butterfly'],
      title: { en: 'Green-Billed Toucan', pt: 'Tucano-de-Bico-Verde' },
      hint: {
        en: 'Look up in the avocado tree on the north edge during the day.',
        pt: 'Olhe para o abacateiro na borda norte durante o dia.'
      },
      fact: {
        en: 'With a bright green bill and orange chest, this toucan is a forest gardener: it eats big palm fruits and drops seeds to grow new trees!',
        pt: 'Com bico verde e papo alaranjado, este tucano é um jardineiro da mata: come frutos grandes de palmeira e espalha sementes para novas árvores!'
      },
      challenge: {
        en: 'Morph into the Toucan and look down across the entire orchard!',
        pt: 'Vire Tucano e olhe todo o pomar lá de cima!'
      }
    },
    {
      id: 'caterpillar',
      csvId: 'lagarta-do-limoeiro',
      emoji: '🐛',
      category: 'insect',
      rarity: 2,
      timeWindow: 'day',
      creatureId: 'caterpillar',
      x: 81.7,
      z: 19.2,
      radiusM: 2.8,
      requiredCreatures: ['ant', 'caterpillar'],
      title: { en: 'Lemon Tree Caterpillar', pt: 'Lagarta-do-Limoeiro' },
      hint: {
        en: 'Check the sunny citrus orchard near the lime trees.',
        pt: 'Procure no pomar ensolarado de cítricas perto dos limoeiros.'
      },
      fact: {
        en: 'Clever disguise! When young, this caterpillar pretends to look like bird poop on citrus leaves so hungry birds skip right past it before it becomes a swallowtail butterfly!',
        pt: 'Disfarce genial! Quando jovem, ela imita cocô de passarinho nas folhas do limoeiro para enganar predadores antes de virar borboleta cauda-de-andorinha!'
      },
      challenge: {
        en: 'Morph into the Caterpillar and notice how slow and calm life feels!',
        pt: 'Vire Lagarta e sinta como o ritmo do jardim fica bem calminho!'
      }
    },
    {
      id: 'bee',
      csvId: 'mamangava-xylocopa',
      emoji: '🐝',
      category: 'insect',
      rarity: 1,
      timeWindow: 'day',
      creatureId: 'butterfly',
      x: 86.5,
      z: 16.0,
      radiusM: 3.2,
      requiredCreatures: ['bee', 'butterfly'],
      title: { en: 'Golden Carpenter Bee', pt: 'Mamangava-Dourada' },
      hint: {
        en: 'Listen for a happy buzz near the orchard and passionfruit vines.',
        pt: 'Procure pelo zumbido alegre perto do pomar e do parreiral.'
      },
      fact: {
        en: 'This big, fuzzy solitary bee is the passionflower’s best friend! Its chunky body brushes pollen from flower to flower so sweet fruit can grow.',
        pt: 'Esta abelha solitária grandona e fofa é a melhor amiga do maracujá! O corpo dela leva pólen de flor em flor para a fruta crescer.'
      },
      challenge: {
        en: 'Find its favorite flower card too: the Passionflower!',
        pt: 'Encontre também a flor favorita dela: a Flor de Maracujá!'
      }
    },
    {
      id: 'passionflower',
      csvId: 'flor-maracuja',
      emoji: '🌺',
      category: 'plant',
      rarity: 2,
      timeWindow: 'day',
      x: 98.5,
      z: 16.5,
      radiusM: 3.2,
      minPollinations: 1,
      title: { en: 'Passionflower', pt: 'Flor de Maracujá' },
      hint: {
        en: 'Growing along the trellis near the Geodesic Dome and pond path.',
        pt: 'Cresce na espaldeira perto do Domo Geodésico e do lago.'
      },
      fact: {
        en: 'Its purple-and-white crown looks like a tiny alien spaceship clock! Without big carpenter bees visiting, this flower cannot turn into a passionfruit.',
        pt: 'A coroa roxa e branca parece um relógio espacial! Sem a visita das mamangavas grandes, esta flor não consegue virar maracujá.'
      },
      challenge: {
        en: 'Try flying over it as a Butterfly!',
        pt: 'Experimente sobrevoá-la como uma Borboleta!'
      }
    },
    {
      id: 'starfruit',
      csvId: 'fruto-carambola',
      emoji: '⭐',
      category: 'plant',
      rarity: 1,
      timeWindow: 'day',
      x: 71.5,
      z: 24.2,
      radiusM: 3.2,
      title: { en: 'Golden Starfruit', pt: 'Carambola Dourada' },
      hint: {
        en: 'In the western orchard between the Ateliê and the house.',
        pt: 'No pomar oeste, entre o Ateliê e a casa.'
      },
      fact: {
        en: 'Slice this juicy golden fruit sideways and every piece turns into a shiny 5-pointed star! This tree has been growing in Paraíso since 2022.',
        pt: 'Corte essa fruta dourada de lado e cada fatia vira uma estrela brilhante de 5 pontas! Esta árvore cresce em Paraíso desde 2022.'
      },
      challenge: {
        en: 'Open the Story timeline [T] and slide between 2022 and 2035!',
        pt: 'Abra a História [T] e deslize entre 2022 e 2035!'
      }
    },
    {
      id: 'blood-orange',
      csvId: 'fruto-laranja-sanguinea-polpa',
      emoji: '🍊',
      category: 'plant',
      rarity: 2,
      timeWindow: 'day',
      x: 105.9,
      z: 33.5,
      radiusM: 3.4,
      minCards: 3,
      title: { en: 'Ruby Blood Orange', pt: 'Laranja Sanguínea' },
      hint: {
        en: 'Follow the southeast slope along the sunny citrus row.',
        pt: 'Siga para o setor sul-leste ao longo das cítricas ensolaradas.'
      },
      fact: {
        en: 'Cool winter nights in Santa Catarina paint the inside of this orange ruby red! It’s the exact same pigment that colors berries and autumn leaves.',
        pt: 'As noites frias de inverno em Santa Catarina pintam o interior dessa laranja de vermelho-rubi! É o mesmo pigmento das amoras.'
      },
      challenge: {
        en: 'Imagine drinking pink orange juice from your own backyard tree!',
        pt: 'Imagina tomar suco de laranja vermelho colhido no próprio quintal!'
      }
    },
    {
      id: 'cururu-toad',
      csvId: 'fauna-sapo-cururu-calcada',
      emoji: '🐸',
      category: 'fauna',
      rarity: 3,
      timeWindow: 'night',
      creatureId: 'toad',
      x: 87.3,
      z: 29.0,
      radiusM: 3.4,
      minCards: 3,
      title: { en: 'Night Patrol Toad', pt: 'Sapo-Cururu Noturno' },
      hint: {
        en: 'Only comes out at Night! Patrols the stone & brick walkway.',
        pt: 'Só sai à Noite! Patrulha a calçada de tijolos e pedras.'
      },
      fact: {
        en: 'This Atlantic Forest amphibian is a nighttime garden hero — it quietly patrols the walkway hunting slugs, beetles, and ants that nibble young veggies!',
        pt: 'Este anfíbio da Mata Atlântica é um herói noturno da horta — patrulha a calçada caçando lesmas, besouros e formigas!'
      },
      challenge: {
        en: 'Morph into the Toad and hop along the stone walkway at night!',
        pt: 'Vire o Sapo e dê saltinhos na calçada de pedra à noite!'
      }
    },
    {
      id: 'mirror-moth',
      csvId: 'mariposa-espelho-rothschildia',
      emoji: '🦋',
      category: 'insect',
      rarity: 3,
      timeWindow: 'night',
      creatureId: 'butterfly',
      x: 64.9,
      z: 14.0,
      radiusM: 3.5,
      minCards: 4,
      title: { en: 'Giant Mirror Moth', pt: 'Mariposa-Espelho Gigante' },
      hint: {
        en: 'Switch to Night and look near the Ateliê gate lights.',
        pt: 'Mude para Noite e procure perto do portão do Ateliê.'
      },
      fact: {
        en: 'This giant moth has four see-through glass "windows" in its wings, and its wingtips look like little snake heads to scare predators away!',
        pt: 'Esta mariposa gigante tem quatro "janelinhas" transparentes nas asas e as pontas parecem cabeças de cobra para espantar predadores!'
      },
      challenge: {
        en: 'Why do you think see-through spots on wings confuse birds?',
        pt: 'Por que você acha que janelas transparentes confundem os pássaros?'
      }
    },
    {
      id: 'jaguar-moth',
      csvId: 'mariposa-onca-pantherodes',
      emoji: '✨',
      category: 'insect',
      rarity: 3,
      timeWindow: 'night',
      creatureId: 'butterfly',
      x: 91.2,
      z: 16.1,
      radiusM: 3.6,
      minCards: 5,
      title: { en: 'Jaguar Moth', pt: 'Mariposa-Onça-Amarela' },
      hint: {
        en: 'Switch to Night and visit the glowing A-Frame house veranda.',
        pt: 'Mude para Noite e visite a varanda iluminada da Casa A-Frame.'
      },
      fact: {
        en: 'Bright yellow wings dotted with spots just like a jaguar! Seeing this moth means the surrounding Atlantic Forest is healthy and alive.',
        pt: 'Asas amarelas cheias de rosetas parecidas com manchas de onça-pintada! Ver esta mariposa mostra que a Mata Atlântica está viva e saudável.'
      },
      challenge: {
        en: 'Count how many night cards you found across Paradise Explorer!',
        pt: 'Conte quantas cartas noturnas você achou no Explorador de Paraíso!'
      }
    }
  ];

  // Pure helpers
  function t(key, lang, vars) {
    var dict = I18N[lang === 'pt' ? 'pt' : 'en'] || I18N.en;
    var raw = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : (I18N.en[key] || key);
    if (!vars) return raw;
    return raw.replace(/\{(\w+)\}/g, function (_, k) {
      return vars[k] !== undefined ? String(vars[k]) : '';
    });
  }

  function getCreature(creatureId) {
    for (var i = 0; i < CREATURES.length; i++) {
      if (CREATURES[i].id === creatureId) return CREATURES[i];
    }
    return CREATURES[0];
  }

  function getTimelineMilestone(year) {
    var yr = Number(year) || 2026;
    var best = TIMELINE_MILESTONES[0];
    for (var i = 0; i < TIMELINE_MILESTONES.length; i++) {
      if (yr >= TIMELINE_MILESTONES[i].year) best = TIMELINE_MILESTONES[i];
    }
    return best;
  }

  function getRarityLabel(rarity, lang) {
    if (rarity >= 3) return '★★★ ' + t('rarityRare', lang);
    if (rarity === 2) return '★★ ' + t('rarityUncommon', lang);
    return '★ ' + t('rarityCommon', lang);
  }

  function isNightHour(sunHour) {
    var hr = Number(sunHour);
    if (!Number.isFinite(hr)) return false;
    return hr < 6.0 || hr >= 18.75;
  }

  function isStickerActiveNow(sticker, sunHour) {
    if (!sticker || sticker.timeWindow === 'any') return true;
    var night = isNightHour(sunHour);
    if (sticker.timeWindow === 'night') return night;
    return !night;
  }

  function getCategoryLabel(cat, lang) {
    if (cat === 'fauna') return t('catFauna', lang);
    if (cat === 'insect') return t('catInsect', lang);
    if (cat === 'plant') return t('catPlant', lang);
    return t('catWonder', lang);
  }

  function getCoords(sticker, livePositions) {
    var live = livePositions && livePositions[sticker.csvId];
    return {
      x: live && Number.isFinite(live.x) ? live.x : sticker.x,
      z: live && Number.isFinite(live.z) ? live.z : sticker.z
    };
  }

  function findNearbyStickers(pose, stickers, foundIds, sunHour, livePositions) {
    if (!pose || !Number.isFinite(pose.x) || !Number.isFinite(pose.z)) return [];
    var foundSet = {};
    (foundIds || []).forEach(function (id) { foundSet[id] = true; });
    var matches = [];
    for (var i = 0; i < (stickers || []).length; i++) {
      var s = stickers[i];
      if (foundSet[s.id]) continue;
      if (!isStickerActiveNow(s, sunHour)) continue;
      var c = getCoords(s, livePositions);
      var dist = Math.hypot(c.x - pose.x, c.z - pose.z);
      var rad = Number(s.radiusM) > 0 ? Number(s.radiusM) : DISCOVERY_RADIUS_M;
      if (dist <= rad) {
        matches.push({ sticker: s, distanceM: dist, x: c.x, z: c.z });
      }
    }
    matches.sort(function (a, b) { return a.distanceM - b.distanceM; });
    return matches;
  }

  function computeCompassGuidance(pose, target) {
    if (!pose || !target) return null;
    var dx = target.x - pose.x;
    var dz = target.z - pose.z;
    var distM = Math.hypot(dx, dz);
    var worldAngle = Math.atan2(dx, -dz);
    var relRad = worldAngle - (Number(pose.yawRad) || 0);
    while (relRad > Math.PI) relRad -= Math.PI * 2;
    while (relRad < -Math.PI) relRad += Math.PI * 2;
    return {
      distanceM: Math.round(distM),
      relDeg: (relRad * 180) / Math.PI
    };
  }

  function describeDirection(relDeg, lang) {
    var deg = Number(relDeg) || 0;
    while (deg > 180) deg -= 360;
    while (deg < -180) deg += 360;
    if (Math.abs(deg) <= 35) return t('dirAhead', lang);
    if (Math.abs(deg) >= 145) return t('dirBehind', lang);
    return deg > 0 ? t('dirRight', lang) : t('dirLeft', lang);
  }

  function computeNextQuest(foundIds, stickers, sunHour, pose, livePositions) {
    var list = stickers || STICKERS;
    var foundSet = {};
    (foundIds || []).forEach(function (id) { foundSet[id] = true; });
    var remaining = list.filter(function (s) { return !foundSet[s.id]; });
    if (!remaining.length) {
      return { complete: true, sticker: null, needsTimeFlip: false, x: null, z: null };
    }
    var activeNow = remaining.filter(function (s) { return isStickerActiveNow(s, sunHour); });
    var pool = activeNow.length ? activeNow : remaining;
    var needsFlip = activeNow.length === 0;
    var best = pool[0];
    var bestCoords = getCoords(best, livePositions);
    if (pose && Number.isFinite(pose.x) && Number.isFinite(pose.z)) {
      var bestDist = Infinity;
      for (var i = 0; i < pool.length; i++) {
        var c = getCoords(pool[i], livePositions);
        var d = Math.hypot(c.x - pose.x, c.z - pose.z);
        if (d < bestDist) {
          bestDist = d;
          best = pool[i];
          bestCoords = c;
        }
      }
    }
    return {
      complete: false,
      sticker: best,
      needsTimeFlip: needsFlip,
      x: bestCoords.x,
      z: bestCoords.z
    };
  }

  function createInitialState(defaultLang) {
    return {
      version: 1,
      lang: defaultLang === 'pt' ? 'pt' : 'en',
      creatureId: 'ghost',
      foundIds: [],
      mosaicFoundIds: [],
      pollinations: 0,
      bioStudiedIds: [],
      quizzesSolvedIds: [],
      natureStars: 0,
      customSeeds: [],
      tileDomeRoofStage: 0,
      sunsetPhotoUnlocked: false,
      constellationsUnlocked: false,
      observationPhotos: [],
      thirdPerson: false,
      soundEnabled: true,
      seenWelcome: false
    };
  }

  function sanitizePhotos(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.filter(function (p) {
      return p && typeof p === 'object' && typeof p.dataUrl === 'string' && p.dataUrl.indexOf('data:image/jpeg;base64,') === 0;
    }).slice(-MAX_OBSERVATION_PHOTOS).map(function (p) {
      return {
        id: String(p.id || 'p0').slice(0, 32),
        dataUrl: p.dataUrl,
        tool: p.tool === 'loupe' ? 'loupe' : 'binoculars',
        subject: String(p.subject || 'Paraíso').slice(0, 64),
        timeStr: String(p.timeStr || '12:00').slice(0, 10),
        creatureId: String(p.creatureId || 'ghost').slice(0, 24)
      };
    });
  }

  function sanitizeSeeds(rawSeeds) {
    if (!Array.isArray(rawSeeds)) return [];
    var validKinds = {};
    SEED_TYPES.forEach(function (tItem) { validKinds[tItem.id] = true; });
    return rawSeeds.filter(function (s) {
      return s && typeof s === 'object' && validKinds[s.kind] &&
        Number.isFinite(Number(s.x)) && Number.isFinite(Number(s.z));
    }).slice(-MAX_CUSTOM_SEEDS).map(function (s) {
      return {
        id: String(s.id || 's0'),
        kind: s.kind,
        x: Number(s.x),
        z: Number(s.z),
        plantedYear: Number(s.plantedYear) || 2026,
        label: String(s.label || s.kind).slice(0, 48)
      };
    });
  }

  function loadGameState(storage, defaultLang) {
    var fallback = createInitialState(defaultLang);
    if (!storage || typeof storage.getItem !== 'function') return fallback;
    try {
      var raw = storage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fallback;
      var validIds = {};
      STICKERS.forEach(function (s) { validIds[s.id] = true; });
      var validMosaicIds = {};
      MOSAIC_HUNT.forEach(function (m) { validMosaicIds[m.id] = true; });
      var validBioIds = {};
      if (BioEdu && Array.isArray(BioEdu.BIO_GUIDE)) {
        BioEdu.BIO_GUIDE.forEach(function (b) { validBioIds[b.csvId] = true; });
      }
      var validCreatures = {};
      CREATURES.forEach(function (c) { validCreatures[c.id] = true; });
      var cleanFound = Array.isArray(parsed.foundIds)
        ? Array.from(new Set(parsed.foundIds.filter(function (id) { return validIds[id]; })))
        : [];
      var cleanMosaic = Array.isArray(parsed.mosaicFoundIds)
        ? Array.from(new Set(parsed.mosaicFoundIds.filter(function (id) { return validMosaicIds[id]; })))
        : [];
      var cleanBio = Array.isArray(parsed.bioStudiedIds)
        ? Array.from(new Set(parsed.bioStudiedIds.filter(function (id) { return validBioIds[id]; })))
        : [];
      var cleanQuizzes = Array.isArray(parsed.quizzesSolvedIds)
        ? Array.from(new Set(parsed.quizzesSolvedIds.filter(function (id) { return validIds[id]; })))
        : [];
      return {
        version: 1,
        lang: parsed.lang === 'pt' ? 'pt' : (parsed.lang === 'en' ? 'en' : fallback.lang),
        creatureId: validCreatures[parsed.creatureId] ? parsed.creatureId : 'ghost',
        foundIds: cleanFound,
        mosaicFoundIds: cleanMosaic,
        pollinations: Math.max(0, Math.floor(Number(parsed.pollinations) || 0)),
        bioStudiedIds: cleanBio,
        quizzesSolvedIds: cleanQuizzes,
        natureStars: Math.max(0, Math.floor(Number(parsed.natureStars) || 0)),
        customSeeds: sanitizeSeeds(parsed.customSeeds),
        tileDomeRoofStage: Math.max(0, Math.min(4, Math.floor(Number(parsed.tileDomeRoofStage) || 0))),
        sunsetPhotoUnlocked: Boolean(parsed.sunsetPhotoUnlocked),
        constellationsUnlocked: Boolean(parsed.constellationsUnlocked),
        observationPhotos: sanitizePhotos(parsed.observationPhotos),
        thirdPerson: Boolean(parsed.thirdPerson),
        soundEnabled: parsed.soundEnabled !== false,
        seenWelcome: Boolean(parsed.seenWelcome)
      };
    } catch (_) {
      return fallback;
    }
  }

  function saveGameState(storage, state) {
    if (!storage || typeof storage.setItem !== 'function' || !state) return false;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1,
        lang: state.lang === 'pt' ? 'pt' : 'en',
        creatureId: state.creatureId || 'ghost',
        foundIds: Array.isArray(state.foundIds) ? state.foundIds : [],
        mosaicFoundIds: Array.isArray(state.mosaicFoundIds) ? state.mosaicFoundIds : [],
        pollinations: Math.max(0, Math.floor(Number(state.pollinations) || 0)),
        bioStudiedIds: Array.isArray(state.bioStudiedIds) ? state.bioStudiedIds : [],
        quizzesSolvedIds: Array.isArray(state.quizzesSolvedIds) ? state.quizzesSolvedIds : [],
        natureStars: Math.max(0, Math.floor(Number(state.natureStars) || 0)),
        customSeeds: sanitizeSeeds(state.customSeeds),
        tileDomeRoofStage: Math.max(0, Math.min(4, Math.floor(Number(state.tileDomeRoofStage) || 0))),
        sunsetPhotoUnlocked: Boolean(state.sunsetPhotoUnlocked),
        constellationsUnlocked: Boolean(state.constellationsUnlocked),
        observationPhotos: sanitizePhotos(state.observationPhotos),
        thirdPerson: Boolean(state.thirdPerson),
        soundEnabled: state.soundEnabled !== false,
        seenWelcome: Boolean(state.seenWelcome)
      }));
      return true;
    } catch (_) {
      return false;
    }
  }

  function unlockSticker(state, stickerId) {
    if (!state || !stickerId) return { state: state, isNew: false };
    var exists = STICKERS.some(function (s) { return s.id === stickerId; });
    if (!exists) return { state: state, isNew: false };
    if (state.foundIds.indexOf(stickerId) >= 0) {
      return { state: state, isNew: false };
    }
    var next = Object.assign({}, state, { foundIds: state.foundIds.concat([stickerId]) });
    return { state: next, isNew: true };
  }

  function setLang(state, lang) {
    return Object.assign({}, state, { lang: lang === 'pt' ? 'pt' : 'en' });
  }

  function setCreatureState(state, creatureId) {
    var c = getCreature(creatureId);
    return Object.assign({}, state, { creatureId: c.id });
  }

  function awardStars(state, amount) {
    var add = Math.max(0, Math.floor(Number(amount) || 0));
    return Object.assign({}, state, { natureStars: Math.max(0, (Number(state.natureStars) || 0) + add) });
  }

  function markBioStudied(state, csvId) {
    if (!state || !csvId || !BioEdu || !BioEdu.getBioEntry(csvId)) return { state: state, isNew: false };
    var list = Array.isArray(state.bioStudiedIds) ? state.bioStudiedIds : [];
    if (list.indexOf(csvId) >= 0) return { state: state, isNew: false };
    return {
      state: awardStars(Object.assign({}, state, { bioStudiedIds: list.concat([csvId]) }), 1),
      isNew: true
    };
  }

  function markQuizSolved(state, cardId) {
    if (!state || !cardId || !BioEdu || !BioEdu.getQuizForCard(cardId)) return { state: state, isNew: false };
    var list = Array.isArray(state.quizzesSolvedIds) ? state.quizzesSolvedIds : [];
    if (list.indexOf(cardId) >= 0) return { state: state, isNew: false };
    return {
      state: awardStars(Object.assign({}, state, { quizzesSolvedIds: list.concat([cardId]) }), 2),
      isNew: true
    };
  }

  function resetProgress(state) {
    return Object.assign({}, state, { foundIds: [] });
  }

  var DRUM_NOTES = [
    { key: '1', label: 'C4', freq: 261.63 },
    { key: '2', label: 'D4', freq: 293.66 },
    { key: '3', label: 'E4', freq: 329.63 },
    { key: '4', label: 'G4', freq: 392.00 },
    { key: '5', label: 'A4', freq: 440.00 },
    { key: '6', label: 'C5', freq: 523.25 }
  ];

  function createToyAudio() {
    var ctx = null;
    var masterGain = null;
    var enabled = true;
    var unlocked = false;

    function buildGraph() {
      var AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      if (!ctx || ctx.state === 'closed') {
        ctx = new AudioCtor();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.85;
        if (typeof ctx.createDynamicsCompressor === 'function') {
          var comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -10;
          comp.ratio.value = 4;
          masterGain.connect(comp);
          comp.connect(ctx.destination);
        } else {
          masterGain.connect(ctx.destination);
        }
        unlocked = false;
      }
      if (!unlocked) {
        try {
          var silent = ctx.createBuffer(1, 1, 22050);
          var src = ctx.createBufferSource();
          src.buffer = silent;
          src.connect(ctx.destination);
          src.start(0);
          unlocked = true;
        } catch (_) {}
      }
      return ctx;
    }

    function withReadyContext(fn) {
      if (!enabled || typeof window === 'undefined') return null;
      var c = buildGraph();
      if (!c) return null;
      if (c.state === 'suspended' && typeof c.resume === 'function') {
        c.resume().then(function () {
          try { fn(c); } catch (_) {}
        }).catch(function () {
          try { fn(c); } catch (_) {}
        });
      } else {
        try { fn(c); } catch (_) {}
      }
      return c;
    }

    function ensureContext() {
      if (!enabled || typeof window === 'undefined') return null;
      var c = buildGraph();
      if (c && c.state === 'suspended' && typeof c.resume === 'function') {
        c.resume().catch(function () {});
      }
      return c;
    }

    function scheduleTone(c, freq, durationSec, volume, type, delaySec) {
      var now = c.currentTime + (delaySec || 0);
      var out = masterGain || c.destination;
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume || 0.28, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (durationSec || 0.45));
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + (durationSec || 0.45) + 0.04);
    }

    function playTone(freq, durationSec, volume, type, delaySec) {
      withReadyContext(function (c) {
        scheduleTone(c, freq, durationSec, volume, type, delaySec);
      });
    }

    function playMorph(basePitch) {
      var f = Number(basePitch) || 520;
      withReadyContext(function (c) {
        scheduleTone(c, f * 0.75, 0.16, 0.18, 'sine', 0);
        scheduleTone(c, f * 1.12, 0.22, 0.20, 'triangle', 0.06);
        scheduleTone(c, f * 1.5, 0.28, 0.14, 'sine', 0.12);
      });
    }

    // Warm, loud, woody Ateliê Slit Drum (Tambor de Língua) synthesis
    function scheduleDrumNote(c, idx, delaySec) {
      var note = DRUM_NOTES[idx] || DRUM_NOTES[0];
      var now = c.currentTime + (delaySec || 0);
      var out = masterGain || c.destination;

      // Resonant wooden fundamental with gentle pitch knock on strike
      var osc = c.createOscillator();
      var g1 = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.freq * 1.06, now);
      osc.frequency.exponentialRampToValueAtTime(note.freq, now + 0.045);
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.linearRampToValueAtTime(0.55, now + 0.008);
      g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
      osc.connect(g1);
      g1.connect(out);
      osc.start(now);
      osc.stop(now + 1.0);

      // Warm octave body harmonic (carries clearly on laptop/iPad speakers)
      var over = c.createOscillator();
      var g2 = c.createGain();
      over.type = 'sine';
      over.frequency.setValueAtTime(note.freq * 2.0, now);
      g2.gain.setValueAtTime(0.0001, now);
      g2.gain.linearRampToValueAtTime(0.24, now + 0.006);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      over.connect(g2);
      g2.connect(out);
      over.start(now);
      over.stop(now + 0.46);

      // Soft mallet wood-click transient
      var click = c.createOscillator();
      var g3 = c.createGain();
      click.type = 'sine';
      click.frequency.setValueAtTime(note.freq * 3.1, now);
      g3.gain.setValueAtTime(0.0001, now);
      g3.gain.linearRampToValueAtTime(0.14, now + 0.003);
      g3.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      click.connect(g3);
      g3.connect(out);
      click.start(now);
      click.stop(now + 0.07);
    }

    function playDrumNote(idx, delaySec) {
      withReadyContext(function (c) {
        scheduleDrumNote(c, idx, delaySec || 0);
      });
    }

    function playDrumMelody(pattern, stepSec) {
      var gap = Number(stepSec) > 0 ? Number(stepSec) : 0.24;
      withReadyContext(function (c) {
        for (var i = 0; i < pattern.length; i++) {
          scheduleDrumNote(c, pattern[i], i * gap);
        }
      });
    }

    function playDiscovery() {
      withReadyContext(function (c) {
        scheduleTone(c, 392.00, 0.35, 0.24, 'triangle', 0.0);
        scheduleTone(c, 523.25, 0.38, 0.26, 'triangle', 0.10);
        scheduleTone(c, 659.25, 0.45, 0.28, 'triangle', 0.20);
        scheduleTone(c, 783.99, 0.65, 0.26, 'sine', 0.30);
      });
    }

    function playFanfare() {
      var seq = [523.25, 659.25, 783.99, 659.25, 1046.5];
      var times = [0.0, 0.12, 0.24, 0.36, 0.48];
      withReadyContext(function (c) {
        for (var i = 0; i < seq.length; i++) {
          scheduleTone(c, seq[i], i === seq.length - 1 ? 0.95 : 0.26, 0.28, 'triangle', times[i]);
        }
      });
    }

    function playMayaYip() {
      var c = ensureContext();
      if (!c) return;
      [0, 0.15].forEach(function (offset, idx) {
        var now = c.currentTime + offset;
        var osc = c.createOscillator();
        var gain = c.createGain();
        osc.type = 'sine';
        var startF = idx === 0 ? 480 : 540;
        osc.frequency.setValueAtTime(startF, now);
        osc.frequency.exponentialRampToValueAtTime(startF * 1.48, now + 0.06);
        osc.frequency.exponentialRampToValueAtTime(startF * 0.95, now + 0.11);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.11, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.14);
      });
    }

    function playJump(basePitch) {
      var c = ensureContext();
      if (!c) return;
      var now = c.currentTime;
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = 'sine';
      var f = Math.max(220, Math.min(820, Number(basePitch) || 380));
      osc.frequency.setValueAtTime(f * 0.65, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.45, now + 0.14);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.11, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    }

    return {
      setEnabled: function (flag) { enabled = Boolean(flag); },
      isEnabled: function () { return enabled; },
      playMorph: playMorph,
      playJump: playJump,
      playDrumNote: playDrumNote,
      playDrumMelody: playDrumMelody,
      playDiscovery: playDiscovery,
      playFanfare: playFanfare,
      playMayaYip: playMayaYip
    };
  }

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'className') node.className = attrs[k];
        else if (k === 'hidden') node.hidden = Boolean(attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, String(attrs[k]));
      });
    }
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function clearNode(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  // Offline IndexedDB voice-note store (zero backend, 100% private on device)
  var VOICE_DB_NAME = 'paradise_explorer_voices_v1';
  var VOICE_STORE = 'notes';

  function openVoiceDB() {
    return new Promise(function (resolve, reject) {
      if (typeof indexedDB === 'undefined') { reject(new Error('no-idb')); return; }
      var req = indexedDB.open(VOICE_DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(VOICE_STORE)) db.createObjectStore(VOICE_STORE);
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function saveVoiceBlob(cardId, blob) {
    return openVoiceDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(VOICE_STORE, 'readwrite');
        tx.objectStore(VOICE_STORE).put(blob, cardId);
        tx.oncomplete = function () { db.close(); resolve(true); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      });
    });
  }

  function getVoiceBlob(cardId) {
    return openVoiceDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(VOICE_STORE, 'readonly');
        var req = tx.objectStore(VOICE_STORE).get(cardId);
        req.onsuccess = function () { db.close(); resolve(req.result || null); };
        req.onerror = function () { db.close(); reject(req.error); };
      });
    }).catch(function () { return null; });
  }

  function deleteVoiceBlob(cardId) {
    return openVoiceDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(VOICE_STORE, 'readwrite');
        tx.objectStore(VOICE_STORE).delete(cardId);
        tx.oncomplete = function () { db.close(); resolve(true); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      });
    }).catch(function () { return false; });
  }

  function mount(config) {
    if (!config || !config.stageEl || !config.panelEl) return null;

    var stageEl = config.stageEl;
    var panelEl = config.panelEl;
    var toggleBtn = config.toggleBtn || null;
    var getViewer = config.getViewer || function () { return null; };
    var getSunHour = config.getSunHour || function () { return 15.5; };
    var getSunsetHour = config.getSunsetHour || function () { return 19.45; };
    var setSunHour = config.setSunHour || function () {};
    var getGrowthYear = config.getGrowthYear || function () { return 2026; };
    var setGrowthYear = config.setGrowthYear || function () {};
    var onCustomSeedsChange = config.onCustomSeedsChange || function () {};
    var onCompanionCrittersChange = config.onCompanionCrittersChange || function () {};
    var onTileDomeStageChange = config.onTileDomeStageChange || function () {};
    var getViewMode = config.getViewMode || function () { return 'walk'; };
    var setViewMode = config.setViewMode || function () {};
    var getBioRecords = config.getBioRecords || function () { return []; };
    var enterWalkMode = config.enterWalkMode || function () {};
    var exitWalkMode = config.exitWalkMode || function () {};
    var announce = config.announce || function () {};

    var browserLang = (typeof navigator !== 'undefined' && String(navigator.language || '').toLowerCase().startsWith('pt')) ? 'pt' : 'en';
    var state = loadGameState(typeof window !== 'undefined' ? window.localStorage : null, browserLang);
    var toyAudio = createToyAudio();
    toyAudio.setEnabled(state.soundEnabled);

    var active = false;
    var pollTimer = 0;
    var mayaTimer = 0;
    var currentNearby = null;
    var currentQuest = null;
    var activeModal = ''; // '', 'welcome', 'reveal', 'album', 'drum', 'timeline'
    var revealedSticker = null;
    var revealedIsNew = false;

    function persist() {
      saveGameState(typeof window !== 'undefined' ? window.localStorage : null, state);
    }

    function tr(key, vars) {
      return t(key, state.lang, vars);
    }

    function findBioRecord(csvId) {
      var list = getBioRecords() || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].id === csvId) return list[i];
      }
      return null;
    }

    function getLivePositions() {
      var v = getViewer();
      var map = {};
      if (!v || typeof v.getProjectedItems !== 'function') return map;
      var items = v.getProjectedItems() || [];
      for (var i = 0; i < items.length; i++) {
        var tg = items[i] && items[i].target;
        if (tg && tg.id && Number.isFinite(tg.x) && Number.isFinite(tg.z)) {
          map[tg.id] = { x: tg.x, z: tg.z };
        }
      }
      return map;
    }

    function getPlayerPose() {
      var v = getViewer();
      if (!v || typeof v.getWalkPosition !== 'function') {
        return { x: 84.0, z: 24.0, yawRad: 0 };
      }
      return v.getWalkPosition();
    }

    // Build overlay DOM safely with createElement/textContent
    var root = el('div', {
      id: 'paraiso-game-root',
      className: 'paraiso-game-root',
      role: 'region',
      'data-creature': state.creatureId,
      'aria-label': tr('gameTitle'),
      hidden: true
    });

    root.appendChild(el('div', { className: 'pg-vignette', 'aria-hidden': 'true' }));

    // Top HUD Bar
    var topBar = el('div', { className: 'pg-top-bar' });
    var topLeft = el('div', { className: 'pg-top-left' });
    var topRight = el('div', { className: 'pg-top-right' });

    var btnExit = el('button', { type: 'button', className: 'pg-pill pg-pill-exit' });
    btnExit.appendChild(el('i', { className: 'bi bi-box-arrow-left', 'aria-hidden': 'true' }));
    var exitLabel = el('span', null, '');
    btnExit.appendChild(exitLabel);

    var questChip = el('div', { className: 'pg-quest-chip', 'aria-live': 'polite' });
    var compassArrow = el('span', { className: 'pg-compass-arrow', 'aria-hidden': 'true' }, '↑');
    var questText = el('span', { className: 'pg-quest-text' }, '');
    var questDist = el('span', { className: 'pg-quest-dist' }, '');
    questChip.appendChild(compassArrow);
    questChip.appendChild(questText);
    questChip.appendChild(questDist);

    topLeft.appendChild(btnExit);
    topLeft.appendChild(questChip);

    var btnMenu = el('button', { type: 'button', className: 'pg-pill pg-pill-album', 'aria-pressed': 'false', 'aria-haspopup': 'dialog' });
    btnMenu.appendChild(el('span', { 'aria-hidden': 'true' }, '🎒'));
    var menuLabel = el('span', null, '');
    btnMenu.appendChild(menuLabel);

    var btnTime = el('button', { type: 'button', className: 'pg-pill pg-pill-time', 'aria-pressed': 'false' });
    var timeIcon = el('span', { 'aria-hidden': 'true' }, '☀️');
    var timeLabel = el('span', null, '');
    btnTime.appendChild(timeIcon);
    btnTime.appendChild(timeLabel);

    var btnSound = el('button', { type: 'button', className: 'pg-pill pg-pill-icon', 'aria-pressed': String(state.soundEnabled) });
    var soundIcon = el('span', { 'aria-hidden': 'true' }, state.soundEnabled ? '🔊' : '🔇');
    btnSound.appendChild(soundIcon);

    var btnLang = el('button', { type: 'button', className: 'pg-pill pg-pill-lang' });
    var langLabel = el('span', null, '');
    btnLang.appendChild(langLabel);

    topRight.appendChild(btnMenu);
    topRight.appendChild(btnTime);
    topRight.appendChild(btnSound);
    topRight.appendChild(btnLang);
    topBar.appendChild(topLeft);
    topBar.appendChild(topRight);
    root.appendChild(topBar);

    // Organism Shapeshifter Dock (Ghost → Maya → Ant → Caterpillar → Butterfly → Toad → Toucan)
    var morphDock = el('div', { className: 'pg-morph-dock', role: 'group', 'aria-label': 'Transform organism' });
    var morphBtns = {};
    CREATURES.forEach(function (creature) {
      var btn = el('button', {
        type: 'button',
        className: 'pg-morph-btn',
        'data-creature-id': creature.id,
        'aria-pressed': String(state.creatureId === creature.id)
      });
      btn.appendChild(el('span', { 'aria-hidden': 'true' }, creature.emoji));
      var nm = el('span', null, creature.name[state.lang]);
      btn.appendChild(nm);
      btn.addEventListener('click', function () {
        var lock = getCreatureLockReason(creature.id, state, getSunHour());
        if (lock) {
          showShortMayaToast('🔒 ' + lock[state.lang]);
          return;
        }
        applyCreature(creature.id, true);
      });
      morphDock.appendChild(btn);
      morphBtns[creature.id] = { btn: btn, label: nm };
    });
    var btnOptics = el('button', {
      type: 'button',
      className: 'pg-morph-btn pg-cam-btn',
      'aria-pressed': 'false',
      title: 'Binóculo / Lupa [B]'
    });
    var opticsIcon = el('span', { 'aria-hidden': 'true' }, '🔭');
    var opticsLabel = el('span', null, '🔭');
    btnOptics.appendChild(opticsIcon);
    btnOptics.appendChild(opticsLabel);
    btnOptics.addEventListener('click', function () { toggleOptics(); });
    morphDock.appendChild(btnOptics);

    var btnCamMode = el('button', {
      type: 'button',
      className: 'pg-morph-btn pg-cam-btn',
      'aria-pressed': String(Boolean(state.thirdPerson)),
      title: tr('camToggleHint')
    });
    var camIcon = el('span', { 'aria-hidden': 'true' }, state.thirdPerson ? '🎥' : '👁');
    var camLabel = el('span', null, state.thirdPerson ? tr('cam3pLabel') : tr('cam1pLabel'));
    btnCamMode.appendChild(camIcon);
    btnCamMode.appendChild(camLabel);
    btnCamMode.addEventListener('click', function () { toggleThirdPerson(); });
    morphDock.appendChild(btnCamMode);
    root.appendChild(morphDock);

    // Binoculars (double-barrel) & Magnifying Glass (brass macro ring) HUD overlay
    var opticsMode = ''; // '', 'binoculars', 'loupe'
    var opticsZoomLevel = 3.0;
    var opticsOverlay = el('div', { className: 'pg-optics-overlay', hidden: true, 'aria-live': 'polite' });
    var opticsRing = el('div', { className: 'pg-optics-ring', 'aria-hidden': 'true' });
    var opticsSvgNs = 'http://www.w3.org/2000/svg';
    function buildOpticsMask(kind) {
      while (opticsRing.firstChild) opticsRing.removeChild(opticsRing.firstChild);
      var svg = document.createElementNS(opticsSvgNs, 'svg');
      svg.setAttribute('viewBox', '0 0 1000 600');
      svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
      svg.style.width = '100%';
      svg.style.height = '100%';
      svg.style.display = 'block';
      var defs = document.createElementNS(opticsSvgNs, 'defs');
      var mask = document.createElementNS(opticsSvgNs, 'mask');
      mask.setAttribute('id', 'pg-lens-mask-' + kind);
      var mBg = document.createElementNS(opticsSvgNs, 'rect');
      mBg.setAttribute('width', '1000'); mBg.setAttribute('height', '600');
      mBg.setAttribute('fill', 'white');
      mask.appendChild(mBg);
      if (kind === 'binoculars') {
        [365, 635].forEach(function (cx) {
          var c = document.createElementNS(opticsSvgNs, 'circle');
          c.setAttribute('cx', String(cx)); c.setAttribute('cy', '300'); c.setAttribute('r', '185');
          c.setAttribute('fill', 'black');
          mask.appendChild(c);
        });
      } else {
        var cl = document.createElementNS(opticsSvgNs, 'circle');
        cl.setAttribute('cx', '500'); cl.setAttribute('cy', '300'); cl.setAttribute('r', '210');
        cl.setAttribute('fill', 'black');
        mask.appendChild(cl);
      }
      defs.appendChild(mask);
      svg.appendChild(defs);
      var cover = document.createElementNS(opticsSvgNs, 'rect');
      cover.setAttribute('width', '1000'); cover.setAttribute('height', '600');
      cover.setAttribute('fill', kind === 'binoculars' ? 'rgba(6,10,16,0.92)' : 'rgba(6,10,16,0.72)');
      cover.setAttribute('mask', 'url(#pg-lens-mask-' + kind + ')');
      svg.appendChild(cover);
      if (kind === 'binoculars') {
        [365, 635].forEach(function (cx) {
          var ring = document.createElementNS(opticsSvgNs, 'circle');
          ring.setAttribute('cx', String(cx)); ring.setAttribute('cy', '300'); ring.setAttribute('r', '185');
          ring.setAttribute('fill', 'none'); ring.setAttribute('stroke', 'rgba(203,213,225,0.45)');
          ring.setAttribute('stroke-width', '5');
          svg.appendChild(ring);
        });
      } else {
        var rim = document.createElementNS(opticsSvgNs, 'circle');
        rim.setAttribute('cx', '500'); rim.setAttribute('cy', '300'); rim.setAttribute('r', '210');
        rim.setAttribute('fill', 'none'); rim.setAttribute('stroke', 'rgba(217,166,78,0.92)');
        rim.setAttribute('stroke-width', '10');
        svg.appendChild(rim);
      }
      opticsRing.appendChild(svg);
    }
    var opticsBar = el('div', { className: 'pg-optics-bar' });
    var opticsTitle = el('span', { className: 'pg-optics-title' }, '');
    var opticsSwapBtn = el('button', { type: 'button', className: 'pg-btn-mini' }, '🔍 Lupa');
    var opticsZoomOut = el('button', { type: 'button', className: 'pg-btn-mini' }, '−');
    var opticsZoomIn = el('button', { type: 'button', className: 'pg-btn-mini' }, '+');
    var opticsSnapBtn = el('button', { type: 'button', className: 'pg-btn-mini is-ride' }, '📸 Foto [P]');
    var opticsCloseBtn = el('button', { type: 'button', className: 'pg-btn-mini' }, '✕');
    opticsBar.appendChild(opticsTitle);
    opticsBar.appendChild(opticsSwapBtn);
    opticsBar.appendChild(opticsZoomOut);
    opticsBar.appendChild(opticsZoomIn);
    opticsBar.appendChild(opticsSnapBtn);
    opticsBar.appendChild(opticsCloseBtn);
    opticsOverlay.appendChild(opticsRing);
    opticsOverlay.appendChild(opticsBar);
    root.appendChild(opticsOverlay);

    function syncOpticsUi() {
      var v = getViewer();
      if (!opticsMode) {
        opticsOverlay.hidden = true;
        opticsOverlay.classList.remove('is-binoculars', 'is-loupe');
        btnOptics.setAttribute('aria-pressed', 'false');
        if (v && typeof v.setOpticalZoom === 'function') v.setOpticalZoom(1.0);
        return;
      }
      opticsOverlay.hidden = false;
      opticsOverlay.classList.toggle('is-binoculars', opticsMode === 'binoculars');
      opticsOverlay.classList.toggle('is-loupe', opticsMode === 'loupe');
      buildOpticsMask(opticsMode);
      btnOptics.setAttribute('aria-pressed', 'true');
      var isPt = state.lang === 'pt';
      opticsTitle.textContent = (opticsMode === 'binoculars' ? '🔭 ' + (isPt ? 'Binóculo' : 'Binoculars') : '🔍 ' + (isPt ? 'Lupa' : 'Loupe')) + ' ' + opticsZoomLevel.toFixed(1) + '×';
      opticsSwapBtn.textContent = opticsMode === 'binoculars' ? ('🔍 ' + (isPt ? 'Lupa' : 'Loupe')) : ('🔭 ' + (isPt ? 'Binóculo' : 'Binoculars'));
      opticsSnapBtn.textContent = '📸 ' + (isPt ? 'Foto [P]' : 'Photo [P]');
      if (v && typeof v.setOpticalZoom === 'function') v.setOpticalZoom(opticsZoomLevel);
    }

    function toggleOptics(forcedKind) {
      if (forcedKind) {
        opticsMode = forcedKind;
        opticsZoomLevel = forcedKind === 'loupe' ? 2.4 : 3.2;
      } else if (opticsMode) {
        opticsMode = '';
      } else {
        var cid = state.creatureId;
        opticsMode = (cid === 'ant' || cid === 'caterpillar' || cid === 'bee') ? 'loupe' : 'binoculars';
        opticsZoomLevel = opticsMode === 'loupe' ? 2.4 : 3.2;
      }
      syncOpticsUi();
    }

    function captureObservationPhoto() {
      var v = getViewer();
      if (!v || typeof v.captureSnapshotDataUrl !== 'function') return false;
      var dataUrl = v.captureSnapshotDataUrl(320, 200);
      if (!dataUrl || dataUrl.indexOf('data:image/jpeg;base64,') !== 0) {
        showShortMayaToast(state.lang === 'pt' ? 'Não foi possível capturar a foto agora.' : 'Could not capture photo right now.');
        return false;
      }
      var subject = lastActiveBioGuide ? lastActiveBioGuide.name[state.lang]
        : (currentNearby ? currentNearby.sticker.title[state.lang]
        : (activeFlower ? activeFlower.name[state.lang]
        : (isNightHour(getSunHour()) ? (state.lang === 'pt' ? 'Céu Noturno' : 'Night Sky') : 'Paraíso')));
      var item = {
        id: 'ph' + Date.now().toString(36),
        dataUrl: dataUrl,
        tool: opticsMode === 'loupe' ? 'loupe' : 'binoculars',
        subject: subject,
        timeStr: formatGameClock(getSunHour()),
        creatureId: state.creatureId
      };
      var photos = Array.isArray(state.observationPhotos) ? state.observationPhotos.slice() : [];
      if (photos.length >= MAX_OBSERVATION_PHOTOS) photos.shift();
      photos.push(item);
      state = awardStars(Object.assign({}, state, { observationPhotos: photos }), 1);
      persist();
      trackEvent('photo_capture', { tool: item.tool, subject: subject, total_photos: photos.length });
      toyAudio.playDiscovery();
      showShortMayaToast('📸 ' + (state.lang === 'pt' ? 'Foto salva na Coleção! (+1 ★) — ' : 'Photo saved to Collection! (+1 ★) — ') + subject);
      return true;
    }

    opticsSwapBtn.addEventListener('click', function () {
      toggleOptics(opticsMode === 'binoculars' ? 'loupe' : 'binoculars');
    });
    opticsZoomOut.addEventListener('click', function () {
      opticsZoomLevel = Math.max(1.5, Math.round((opticsZoomLevel - 0.5) * 10) / 10);
      syncOpticsUi();
    });
    opticsZoomIn.addEventListener('click', function () {
      opticsZoomLevel = Math.min(5.5, Math.round((opticsZoomLevel + 0.5) * 10) / 10);
      syncOpticsUi();
    });
    opticsSnapBtn.addEventListener('click', captureObservationPhoto);
    opticsCloseBtn.addEventListener('click', function () { opticsMode = ''; syncOpticsUi(); });

    function applyStageJump(stageId) {
      var v = getViewer();
      if (!v) return;
      closeModal();
      closeBuildPanel();
      if (stageId === 'sunset-butterfly') {
        enterWalkMode();
        setSunHour(DEFAULT_SUNSET_HOUR);
        applyCreature('butterfly', false);
        if (typeof v.lookAtSun === 'function') v.lookAtSun();
        showShortMayaToast('🌅 ' + (state.lang === 'pt' ? 'Voe alto [Espaço] até 8,5m como Borboleta para liberar a foto!' : 'Fly high [Space] past 8.5m as Butterfly to unlock the photo!'));
      } else if (stageId === 'ant-dome') {
        enterWalkMode();
        applyCreature('ant', false);
        if (typeof v.focusWorldPoint === 'function') v.focusWorldPoint(101.2, 17.6, 2.0, { syncBothModes: true });
        showShortMayaToast('🐜 ' + (state.lang === 'pt' ? 'Você está sob as couves do Domo! Suba nos talos e canteiros!' : 'You are under the Dome kale! Climb beds & stems!'));
      } else if (stageId === 'night-patrol') {
        enterWalkMode();
        setSunHour(DEFAULT_NIGHT_HOUR);
        if (typeof v.focusWorldPoint === 'function') v.focusWorldPoint(87.3, 29.0, 2.0, { syncBothModes: true });
        showShortMayaToast('🌙 ' + (state.lang === 'pt' ? 'Noite ativada! Sapos e mariposas gigantes estão acordados!' : 'Nightfall! Toads & giant moths are awake!'));
      } else if (stageId === 'winter-stars') {
        state = Object.assign({}, state, { constellationsUnlocked: true });
        persist();
        enterWalkMode();
        setSunHour(22.25);
        if (typeof v.setShowConstellations === 'function') v.setShowConstellations(true);
        if (typeof v.focusWorldPoint === 'function') v.focusWorldPoint(84.0, 24.0, 2.0, { syncBothModes: true });
        var sInfo = typeof v.getSkyInfo === 'function' ? v.getSkyInfo() : null;
        showShortMayaToast('🌌 ' + (state.lang === 'pt' ? 'Céu de Inverno! Fase da Lua: ' + ((sInfo && sInfo.moonLabel) || 'Cheia') + ' — olhe para cima!' : 'Winter Sky! Constellations & Moon Phase active — look up!'));
      } else if (stageId === 'tile-dome-build') {
        openBuildPanel();
      } else if (stageId === 'fire-pit') {
        setViewMode('diorama');
        if (typeof v.focusWorldPoint === 'function') v.focusWorldPoint(70.65, 13.85, 5.5, { syncBothModes: true });
        showShortMayaToast('🔥 ' + (state.lang === 'pt' ? 'Fogueira & Meia-Lua com o círculo completo de pedras!' : 'Campfire & Half-Moon with complete closed stone ring!'));
      }
      syncStaticLabels();
    }

    // Sense readout pill (shows real eye height & pace + Giant Kale quick jump for Ant/Caterpillar)
    var senseBadge = el('div', { className: 'pg-sense-badge', 'aria-live': 'polite' });
    var senseText = el('span', null, '');
    var kaleBtn = el('button', { type: 'button', className: 'pg-kale-btn', hidden: true }, '');
    var mosaicPill = el('button', { type: 'button', className: 'pg-mosaic-pill', hidden: true }, '');
    var pollenPill = el('span', { className: 'pg-pollen-pill', hidden: true }, '');
    var sunsetAltPill = el('span', { className: 'pg-sunset-alt-pill', hidden: true }, '');
    var flowerBtn = el('button', { type: 'button', className: 'pg-flower-btn', hidden: true }, '');
    var staminaWrap = el('div', { className: 'pg-stamina-wrap', title: 'Energia / Energy' });
    var staminaFill = el('div', { className: 'pg-stamina-fill' });
    staminaWrap.appendChild(el('span', { 'aria-hidden': 'true' }, '⚡'));
    var staminaTrack = el('div', { className: 'pg-stamina-track' });
    staminaTrack.appendChild(staminaFill);
    staminaWrap.appendChild(staminaTrack);
    var staminaLevel = 100;
    var lastPosForStamina = null;

    // Retro Pac-Man style Mini-Map (ONLY: big structures, walkways, Maya, and player!)
    var miniMapWrap = el('div', { className: 'pg-pacman-map', 'aria-label': 'Mini-mapa' });
    var miniMapToggle = el('button', { type: 'button', className: 'pg-pacman-toggle', title: 'Mini-mapa' }, '🗺');
    var miniMapCanvas = el('canvas', { className: 'pg-pacman-canvas', width: '176', height: '104' });
    miniMapWrap.appendChild(miniMapCanvas);
    miniMapWrap.appendChild(miniMapToggle);
    root.appendChild(miniMapWrap);
    var miniMapOpen = true;
    miniMapToggle.addEventListener('click', function () {
      miniMapOpen = !miniMapOpen;
      miniMapCanvas.hidden = !miniMapOpen;
      miniMapToggle.setAttribute('aria-pressed', String(miniMapOpen));
    });

    var MAP_STRUCTS = [
      { x: 91.4, z: 24.5, w: 7.4, h: 13.8, c: '#38bdf8' }, // Casa A-Frame
      { x: 100.15, z: 18.85, r: 3.0, c: '#4ade80' },       // Domo 6m
      { x: 66.0, z: 22.55, r: 2.5, c: '#facc15' },         // Domo Telhas WIP
      { x: 63.75, z: 10.9, w: 8.6, h: 8.2, c: '#c084fc' }, // Ateliê
      { x: 79.35, z: 9.75, w: 8.0, h: 6.2, c: '#fb923c' }, // Casinha
      { x: 48.68, z: 15.0, w: 6.0, h: 8.0, c: '#94a3b8' }, // Depósito
      { x: 105.35, z: 17.85, w: 4.0, h: 4.2, c: '#f59e0b' }, // Pergolado
      { x: 105.0, z: 10.0, w: 5.6, h: 8.8, c: '#84cc16' }, // Bambu & Redes
      { x: 98.1, z: 10.1, w: 6.8, h: 7.2, c: '#0ea5e9' },  // Lago de Pedra
      { x: 70.65, z: 13.85, r: 0.9, c: '#fb923c' }         // Fogueira
    ];

    function renderPacManMap(pose, mayaPose) {
      if (!miniMapOpen || !miniMapCanvas) return;
      miniMapWrap.hidden = Boolean(activeModal || buildOpen || opticsMode);
      if (miniMapWrap.hidden) return;
      var ctx = miniMapCanvas.getContext('2d');
      if (!ctx) return;
      var W = miniMapCanvas.width, H = miniMapCanvas.height;
      // Lot bounds focused on the playable core
      var minX = 42, maxX = 115, minZ = 3, maxZ = 48;
      function tx(wx) { return ((wx - minX) / (maxX - minX)) * W; }
      function tz(wz) { return ((wz - minZ) / (maxZ - minZ)) * H; }
      ctx.fillStyle = '#050b18';
      ctx.fillRect(0, 0, W, H);
      // Glowing arcade blue paths
      var v = getViewer();
      var paths = (v && typeof v.getStoneWalkways === 'function') ? v.getStoneWalkways() : [];
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      paths.forEach(function (poly) {
        if (!Array.isArray(poly) || poly.length < 2) return;
        ctx.beginPath();
        poly.forEach(function (pt, idx) {
          if (idx === 0) ctx.moveTo(tx(pt[0]), tz(pt[1]));
          else ctx.lineTo(tx(pt[0]), tz(pt[1]));
        });
        ctx.stroke();
      });
      // Big structures only
      MAP_STRUCTS.forEach(function (s) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.strokeStyle = s.c;
        ctx.lineWidth = 1.6;
        if (s.r) {
          ctx.beginPath();
          ctx.arc(tx(s.x), tz(s.z), Math.max(2.6, (s.r / (maxX - minX)) * W), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          var rw = (s.w / (maxX - minX)) * W;
          var rh = (s.h / (maxZ - minZ)) * H;
          ctx.fillRect(tx(s.x) - rw / 2, tz(s.z) - rh / 2, rw, rh);
          ctx.strokeRect(tx(s.x) - rw / 2, tz(s.z) - rh / 2, rw, rh);
        }
      });
      // Maya dot (pulsing magenta/pink when called!)
      if (mayaPose) {
        var mx = tx(mayaPose.x), mz = tz(mayaPose.z);
        var pulse = mayaPose.summonActive && !mayaPose.arrived ? (4.0 + Math.sin(Date.now() * 0.014) * 2.0) : 3.4;
        ctx.fillStyle = mayaPose.summonActive ? '#f472b6' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(mx, mz, pulse, 0, Math.PI * 2);
        ctx.fill();
      }
      // Player as classic yellow Pac-Man wedge facing yawRad!
      if (pose && Number.isFinite(pose.x) && Number.isFinite(pose.z)) {
        var px = tx(pose.x), pz = tz(pose.z);
        var ang = Math.atan2(-Math.cos(pose.yawRad || 0), Math.sin(pose.yawRad || 0));
        var mouth = 0.42 + Math.sin(Date.now() * 0.01) * 0.14;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(px, pz);
        ctx.arc(px, pz, 5.2, ang + mouth, ang + Math.PI * 2 - mouth);
        ctx.closePath();
        ctx.fill();
      }
    }
    var berryNibbles = 0;
    var activeBerry = null;
    var activeMosaic = null;
    var activeFlower = null;
    var lastActiveBioGuide = null;
    var activeBioFactEntry = null;
    var guideFilterRole = 'all';
    var mayaTipCounter = 0;
    var pollTipCounter = 0;
    var berryFactCounter = 0;
    var sessionStartMs = 0;
    var autoClockBaseMs = 0;
    var lastAutoPhase = 'day';
    var sunsetAutoPrompted = false;
    var lastHeartbeatSec = 0;

    function toggleThirdPerson(forceOn) {
      var next = typeof forceOn === 'boolean' ? forceOn : !state.thirdPerson;
      state = Object.assign({}, state, { thirdPerson: next });
      persist();
      var v = getViewer();
      if (v && typeof v.setThirdPersonMode === 'function') v.setThirdPersonMode(next);
      syncStaticLabels();
      trackEvent('camera_mode_toggle', { mode: next ? '3p' : '1p', creature: state.creatureId });
    }
    var carryingPollen = null; // { id, name }
    var rideDestLabel = '';
    var rideArrivedAnnounced = false;
    var flowerHopIdx = 0;

    kaleBtn.addEventListener('click', function () {
      if (state.creatureId !== 'ant' && state.creatureId !== 'caterpillar') applyCreature('ant', false);
      var v = getViewer();
      if (v && typeof v.focusWorldPoint === 'function') {
        v.focusWorldPoint(102.20, 18.32, 8.0, {
          syncBothModes: true,
          walkPose: { x: 102.08, z: 18.58, floorLevel: 0, yawRad: 0.43, pitchRad: 0.04 }
        });
      }
      updateProximityAndQuest();
    });
    mosaicPill.addEventListener('click', function () {
      var v = getViewer();
      if (v && typeof v.focusWorldPoint === 'function') {
        // Stand just inside the West doorway facing SE across the brick mandala (zero Capim-Limão overlap!)
        v.focusWorldPoint(100.55, 20.55, 8.0, {
          syncBothModes: true,
          walkPose: { x: 99.45, z: 18.60, floorLevel: 0, yawRad: 2.63, pitchRad: -0.26 }
        });
      }
      updateProximityAndQuest();
    });
    flowerBtn.addEventListener('click', function () {
      var fl = POLLINATION_FLOWERS[flowerHopIdx % POLLINATION_FLOWERS.length];
      flowerHopIdx += 1;
      var v = getViewer();
      if (v && typeof v.focusWorldPoint === 'function') {
        v.focusWorldPoint(fl.x, fl.z, 8.0, {
          syncBothModes: true,
          standDistanceM: 1.5
        });
      }
      updateProximityAndQuest();
    });
    senseBadge.appendChild(senseText);
    senseBadge.appendChild(staminaWrap);
    senseBadge.appendChild(kaleBtn);
    senseBadge.appendChild(mosaicPill);
    senseBadge.appendChild(pollenPill);
    senseBadge.appendChild(sunsetAltPill);
    senseBadge.appendChild(flowerBtn);
    root.appendChild(senseBadge);

    // Cute Border Collie ear silhouettes & live banner while riding on Maya's head!
    var mayaEars = el('div', { className: 'pg-maya-ears', hidden: true, 'aria-hidden': 'true' });
    mayaEars.appendChild(el('div', { className: 'pg-maya-ear is-left' }));
    mayaEars.appendChild(el('div', { className: 'pg-maya-ear is-right' }));
    root.appendChild(mayaEars);

    var rideBanner = el('div', { className: 'pg-ride-banner', hidden: true, 'aria-live': 'polite' });
    var rideBannerText = el('span', null, '');
    var rideView3pBtn = el('button', { type: 'button', className: 'pg-btn-mini is-ride' }, '');
    rideView3pBtn.addEventListener('click', function () { toggleThirdPerson(true); });
    var rideHopBtn = el('button', { type: 'button', className: 'pg-btn-mini' }, '');
    rideHopBtn.addEventListener('click', function () { stopMayaHeadRide(); });
    rideBanner.appendChild(el('span', { 'aria-hidden': 'true' }, '🐕'));
    rideBanner.appendChild(rideBannerText);
    rideBanner.appendChild(rideView3pBtn);
    rideBanner.appendChild(rideHopBtn);
    root.appendChild(rideBanner);

    // Center-bottom Discovery Prompt
    var discoverPrompt = el('div', { className: 'pg-discover-prompt', hidden: true });
    var discoverBtn = el('button', { type: 'button', className: 'pg-discover-btn' });
    var discoverEmoji = el('span', { 'aria-hidden': 'true' }, '🃏');
    var discoverText = el('span', null, '');
    discoverBtn.appendChild(discoverEmoji);
    discoverBtn.appendChild(discoverText);
    discoverBtn.appendChild(el('kbd', { className: 'pg-discover-kbd', 'aria-hidden': 'true' }, 'E'));
    discoverPrompt.appendChild(discoverBtn);
    root.appendChild(discoverPrompt);

    // Bottom-right Maya Whistle & Companion Buddy card (with Maya's face + live compass to find her!)
    var actionDock = el('div', { className: 'pg-action-dock' });
    var mayaBubble = el('div', { className: 'pg-maya-bubble', role: 'status', 'aria-live': 'polite', hidden: true });
    var mayaHeader = el('div', { className: 'pg-maya-header' });
    var mayaAvatar = el('div', { className: 'pg-maya-avatar' });
    var mayaAvatarImg = el('img', { src: '/images/lote/maya-avatar.png', alt: 'Maya' });
    mayaAvatarImg.addEventListener('error', function () {
      if (mayaAvatarImg.dataset.fallbackTried !== '1') {
        mayaAvatarImg.dataset.fallbackTried = '1';
        mayaAvatarImg.src = '/images/lote/biodiversidade/thumbs/fauna-maya-border-collie.jpg';
      } else {
        clearNode(mayaAvatar);
        mayaAvatar.textContent = '🐕';
      }
    });
    mayaAvatar.appendChild(mayaAvatarImg);

    var mayaBody = el('div', { className: 'pg-maya-body' });
    var mayaTitleRow = el('div', { className: 'pg-maya-title-row' });
    var mayaNameEl = el('span', { className: 'pg-maya-name' }, '');
    var mayaCloseBtn = el('button', { type: 'button', className: 'pg-maya-close', 'aria-label': tr('close') }, '×');
    mayaCloseBtn.addEventListener('click', function () { mayaBubble.hidden = true; });
    mayaTitleRow.appendChild(mayaNameEl);
    mayaTitleRow.appendChild(mayaCloseBtn);

    var mayaMsg = el('div', { className: 'pg-maya-msg' }, '');
    var mayaDirPill = el('div', { className: 'pg-maya-direction', hidden: true });
    var mayaArrow = el('span', { className: 'pg-maya-arrow', 'aria-hidden': 'true' }, '↑');
    var mayaDirText = el('span', null, '');
    mayaDirPill.appendChild(mayaArrow);
    mayaDirPill.appendChild(mayaDirText);

    mayaBody.appendChild(mayaTitleRow);
    mayaBody.appendChild(mayaMsg);
    mayaBody.appendChild(mayaDirPill);
    mayaHeader.appendChild(mayaAvatar);
    mayaHeader.appendChild(mayaBody);

    var mayaActions = el('div', { className: 'pg-maya-bubble-actions' });
    mayaBubble.appendChild(mayaHeader);
    mayaBubble.appendChild(mayaActions);

    var btnDown = el('button', { type: 'button', className: 'pg-pill pg-pill-jump', hidden: true });
    var downLabel = el('span', null, '');
    btnDown.appendChild(el('span', { 'aria-hidden': 'true' }, '▼'));
    btnDown.appendChild(downLabel);
    btnDown.appendChild(el('kbd', { className: 'pg-discover-kbd', 'aria-hidden': 'true' }, '⇧'));

    var btnJump = el('button', { type: 'button', className: 'pg-pill pg-pill-jump' });
    var jumpLabel = el('span', null, '');
    btnJump.appendChild(el('span', { 'aria-hidden': 'true' }, '▲'));
    btnJump.appendChild(jumpLabel);
    btnJump.appendChild(el('kbd', { className: 'pg-discover-kbd', 'aria-hidden': 'true' }, '␣'));

    var btnMaya = el('button', { type: 'button', className: 'pg-maya-btn' });
    btnMaya.appendChild(el('span', { 'aria-hidden': 'true' }, '🐕'));
    var mayaLabel = el('span', null, '');
    btnMaya.appendChild(mayaLabel);
    btnMaya.appendChild(el('kbd', { className: 'pg-discover-kbd', 'aria-hidden': 'true' }, 'F'));

    var dockRow = el('div', { className: 'pg-maya-row' });
    dockRow.appendChild(btnDown);
    dockRow.appendChild(btnJump);
    dockRow.appendChild(btnMaya);
    actionDock.appendChild(mayaBubble);
    actionDock.appendChild(dockRow);
    root.appendChild(actionDock);

    // Non-blocking side Diorama Builder panel (leaves center 3D dome wide open!)
    var buildPanel = el('div', { className: 'pg-build-panel', role: 'region', 'aria-label': tr('buildTitle'), hidden: true });
    var buildOpen = false;
    root.appendChild(buildPanel);

    // Shared modal container
    var modalBackdrop = el('div', { className: 'pg-modal-backdrop', hidden: true });
    var modalCard = el('div', { className: 'pg-card', role: 'dialog', 'aria-modal': 'true', tabindex: '-1' });
    modalBackdrop.appendChild(modalCard);
    root.appendChild(modalBackdrop);

    stageEl.appendChild(root);

    function applyCreature(creatureId, announceIt) {
      var creature = getCreature(creatureId);
      state = setCreatureState(state, creature.id);
      persist();
      root.setAttribute('data-creature', creature.id);

      var viewer = getViewer();
      if (viewer && typeof viewer.setCreatureProfile === 'function') {
        viewer.setCreatureProfile({
          id: creature.id,
          eyeHeightM: creature.eyeHeightM,
          speed: creature.speed,
          sprintSpeed: creature.sprintSpeed,
          turnSpeed: creature.turnSpeed,
          fovZoom: creature.fovZoom,
          near: creature.near,
          bobAmp: creature.bobAmp,
          bobFreq: creature.bobFreq,
          hoverFloat: creature.hoverFloat,
          canFly: Boolean(creature.canFly),
          canClimb: Boolean(creature.canClimb),
          jumpVelocity: creature.jumpVelocity,
          gravity: creature.gravity
        });
      }

      syncStaticLabels();

      if (announceIt) {
        toyAudio.playMorph(creature.soundPitch);
        trackEvent('creature_morph', { creature_id: creature.id, view_mode: state.thirdPerson ? '3p' : '1p' });
        var crRoleInfo = BioEdu && BioEdu.CREATURE_ROLES && BioEdu.CREATURE_ROLES[creature.id];
        var crRoleBadge = crRoleInfo ? BioEdu.getRole(crRoleInfo.role) : null;
        var baseMsg = tr('mayaMorphed', { name: creature.emoji + ' ' + creature.name[state.lang], note: creature.note[state.lang] });
        var msg = crRoleBadge
          ? baseMsg + ' — ' + crRoleBadge.emoji + ' ' + crRoleBadge.label[state.lang] + ': ' + crRoleInfo.tip[state.lang]
          : baseMsg;
        mayaMsg.textContent = msg;
        clearNode(mayaActions);
        if (creature.showKaleShortcut) {
          var jumpKale = el('button', { type: 'button', className: 'pg-btn-mini' }, '🥬 ' + tr('giantKaleBtn'));
          jumpKale.addEventListener('click', function () {
            var kale = STICKERS.find(function (s) { return s.id === 'giant-kale'; });
            if (kale) {
              focusStickerInWorld(kale, 1.8);
              mayaBubble.hidden = true;
            }
          });
          mayaActions.appendChild(jumpKale);
        }
        mayaBubble.hidden = false;
        if (mayaTimer) window.clearTimeout(mayaTimer);
        mayaTimer = window.setTimeout(function () { mayaBubble.hidden = true; }, 6500);
        announce(msg);
      }
    }

    function toggleLanguage() {
      state = setLang(state, state.lang === 'en' ? 'pt' : 'en');
      persist();
      syncStaticLabels();
      if (activeModal === 'welcome') openWelcomeModal();
      else if (activeModal === 'album') openAlbumModal();
      else if (activeModal === 'guide') openGuideModal(guideFilterRole);
      else if (activeModal === 'biofact' && activeBioFactEntry) openBioFactModal(activeBioFactEntry);
      else if (activeModal === 'drum') openDrumModal();
      else if (activeModal === 'plant') openPlantModal();
      else if (activeModal === 'timeline') openTimelineModal();
      else if (activeModal === 'build-tab') openBuildTabModal();
      else if (activeModal === 'sunset') openSunsetPhotoModal(false);
      else if (activeModal === 'reveal' && revealedSticker) openRevealModal(revealedSticker, revealedIsNew);
      if (buildOpen) renderBuildPanel();
      if (!mayaBubble.hidden) showMayaHint(false);
    }

    function syncStaticLabels() {
      var creature = getCreature(state.creatureId);
      root.setAttribute('aria-label', tr('gameTitle'));
      root.setAttribute('data-creature', creature.id);

      exitLabel.textContent = tr('exitGame');
      btnExit.setAttribute('aria-label', tr('exitGame'));
      menuLabel.textContent = tr('menuBtn') + ' ' + state.foundIds.length + '/' + STICKERS.length;
      btnMenu.setAttribute('aria-label', tr('menuTitle') + ' (' + state.foundIds.length + '/' + STICKERS.length + ')');
      btnMenu.setAttribute('aria-pressed', String(activeModal === 'album' || activeModal === 'guide' || activeModal === 'plant' || activeModal === 'timeline' || activeModal === 'drum' || activeModal === 'build-tab' || buildOpen));

      var night = isNightHour(getSunHour());
      var atSunset = isSunsetHour(getSunHour(), getSunsetHour());
      var clockStr = formatGameClock(getSunHour());
      root.classList.toggle('is-night', night && !atSunset);
      root.classList.toggle('is-sunset', atSunset);
      btnTime.classList.toggle('is-night', night && !atSunset);
      btnTime.classList.toggle('is-sunset', atSunset);
      btnTime.classList.toggle('is-unlocked', atSunset && Boolean(state.sunsetPhotoUnlocked));
      btnTime.setAttribute('aria-pressed', String(night || atSunset));
      timeIcon.textContent = atSunset ? '🌅' : (night ? '🌙' : '☀️');
      timeLabel.textContent = clockStr + ' · ' + (atSunset ? tr('sunsetBtn') : (night ? tr('night') : tr('day')));
      btnTime.setAttribute('aria-label', timeLabel.textContent);
      btnTime.setAttribute('title', tr('day') + ' → ' + tr('sunsetBtn') + ' → ' + tr('night') + ' [N]');

      btnSound.setAttribute('aria-pressed', String(state.soundEnabled));
      btnSound.setAttribute('aria-label', state.soundEnabled ? tr('soundOn') : tr('soundOff'));
      btnSound.setAttribute('title', state.soundEnabled ? tr('soundOn') : tr('soundOff'));
      soundIcon.textContent = state.soundEnabled ? '🔊' : '🔇';
      langLabel.textContent = tr('langToggle');
      btnLang.setAttribute('aria-label', tr('langToggle'));

      CREATURES.forEach(function (c) {
        var entry = morphBtns[c.id];
        if (!entry) return;
        var lock = getCreatureLockReason(c.id, state, getSunHour());
        entry.btn.setAttribute('aria-pressed', String(c.id === creature.id));
        entry.btn.classList.toggle('is-locked', Boolean(lock));
        entry.label.textContent = (lock ? '🔒 ' : '') + c.name[state.lang];
      });
      opticsLabel.textContent = state.lang === 'pt' ? 'Lente' : 'Lens';
      var vConst = getViewer();
      if (vConst && typeof vConst.setShowConstellations === 'function') {
        vConst.setShowConstellations(isWinterStarsUnlocked(state));
      }

      senseText.textContent = tr('senseFormat', {
        emoji: creature.emoji,
        name: creature.name[state.lang],
        height: creature.heightLabel[state.lang],
        pace: creature.paceLabel[state.lang]
      });
      kaleBtn.textContent = '🥬 ' + tr('giantKaleBtn');
      kaleBtn.hidden = !creature.showKaleShortcut;
      var mCount = Array.isArray(state.mosaicFoundIds) ? state.mosaicFoundIds.length : 0;
      mosaicPill.textContent = '🧩 ' + tr('mosaicPill', { found: mCount, total: MOSAIC_HUNT.length });
      flowerBtn.textContent = '🌸 ' + tr('visitFlowersBtn');
      flowerBtn.hidden = !creature.canPollinate;
      pollenPill.hidden = !creature.canPollinate;
      pollenPill.classList.toggle('is-carrying', Boolean(carryingPollen));
      pollenPill.textContent = carryingPollen
        ? '🟡 ' + tr('pollenCarryPill', { name: carryingPollen.name[state.lang], count: state.pollinations || 0 })
        : '🌸 ' + tr('pollenEmptyPill', { count: state.pollinations || 0 });
      rideHopBtn.textContent = tr('rideHopOff') + ' [E]';
      rideView3pBtn.textContent = '🎥 ' + tr('seeRide3pBtn');
      rideView3pBtn.hidden = Boolean(state.thirdPerson);
      btnCamMode.setAttribute('aria-pressed', String(Boolean(state.thirdPerson)));
      btnCamMode.setAttribute('aria-label', tr('camToggleHint'));
      btnCamMode.setAttribute('title', tr('camToggleHint'));
      camIcon.textContent = state.thirdPerson ? '🎥' : '👁';
      camLabel.textContent = state.thirdPerson ? tr('cam3pLabel') : tr('cam1pLabel');

      mayaLabel.textContent = tr('mayaBtn');
      mayaNameEl.textContent = tr('mayaTitle');
      mayaCloseBtn.setAttribute('aria-label', tr('close'));
      btnMaya.setAttribute('aria-label', tr('mayaHintLabel'));
      jumpLabel.textContent = tr(creature.canFly ? 'flapBtn' : 'jumpBtn');
      btnJump.setAttribute('aria-label', jumpLabel.textContent + ' (Space)');
      downLabel.textContent = tr('downBtn');
      btnDown.setAttribute('aria-label', downLabel.textContent + ' (Shift)');
      btnDown.hidden = !(creature.canFly || creature.canClimb);

      if (currentNearby) {
        discoverText.textContent = tr('snapBtn') + ' ' + currentNearby.sticker.title[state.lang];
      }
      updateProximityAndQuest();
    }

    function updateProximityAndQuest() {
      if (!active) return;
      var pose = getPlayerPose();
      var sunHour = getSunHour();
      var livePos = getLivePositions();

      var v = getViewer();
      var rideSt = v && typeof v.getMayaRideState === 'function' ? v.getMayaRideState() : null;
      if (rideSt && rideSt.active) {
        // Hide 1st-person CSS ear silhouettes when viewing the full 3D Maya + rider together!
        mayaEars.hidden = Boolean(state.thirdPerson);
        rideBanner.hidden = false;
        rideView3pBtn.hidden = Boolean(state.thirdPerson);
        if (rideSt.arrived) {
          rideBannerText.textContent = tr('rideBannerArrived', { name: rideDestLabel });
          if (!rideArrivedAnnounced) {
            rideArrivedAnnounced = true;
            toyAudio.playMayaYip();
            announce(rideBannerText.textContent);
          }
        } else {
          rideBannerText.textContent = tr('rideBanner', { name: rideDestLabel });
        }
      } else {
        mayaEars.hidden = true;
        rideBanner.hidden = true;
      }

      var vs = v && typeof v.getVerticalState === 'function' ? v.getVerticalState() : null;
      var cInfo = getCreature(state.creatureId);
      var currentSunsetHr = Number(getSunsetHour()) || 19.45;
      // Live dynamic clock: 10 real seconds = 15 in-game minutes (0.025 h/s), plus 60s analytics heartbeat
      if (sessionStartMs > 0) {
        var nowMs = Date.now();
        var sessionSec = Math.floor((nowMs - sessionStartMs) / 1000);
        if (sessionSec >= lastHeartbeatSec + 60) {
          lastHeartbeatSec = sessionSec;
          trackEvent('game_heartbeat', {
            session_sec: sessionSec,
            creature: state.creatureId,
            time_of_day: lastAutoPhase,
            view_mode: state.thirdPerson ? '3p' : '1p',
            cards_found: state.foundIds.length,
            stars: state.natureStars || 0
          });
        }
        if (lastClockTickMs > 0 && !activeModal && !buildOpen && nowMs - lastClockTickMs >= 1000) {
          var dtClock = Math.min(5, (nowMs - lastClockTickMs) / 1000);
          lastClockTickMs = nowMs;
          var nextHr = advanceClockHour(getSunHour(), dtClock);
          setSunHour(nextHr);
          var newPhase = isSunsetHour(nextHr, currentSunsetHr) ? 'sunset' : (isNightHour(nextHr) ? 'night' : 'day');
          timeIcon.textContent = newPhase === 'sunset' ? '🌅' : (newPhase === 'night' ? '🌙' : '☀️');
          timeLabel.textContent = formatGameClock(nextHr) + ' · ' + (newPhase === 'sunset' ? tr('sunsetBtn') : (newPhase === 'night' ? tr('night') : tr('day')));
          if (newPhase !== lastAutoPhase) {
            lastAutoPhase = newPhase;
            trackEvent('time_cycle', { phase: newPhase, trigger: 'auto' });
            if (newPhase === 'sunset' && !sunsetAutoPrompted && !state.sunsetPhotoUnlocked) {
              sunsetAutoPrompted = true;
              mayaNameEl.textContent = tr('mayaTitle');
              mayaMsg.textContent = tr('sunsetAutoInvite');
              mayaDirPill.hidden = true;
              clearNode(mayaActions);
              var bAuto = el('button', { type: 'button', className: 'pg-btn-mini is-ride' }, '🦋 ' + tr('sunsetInviteAction'));
              bAuto.addEventListener('click', function () {
                applyCreature('butterfly', true);
                var vw = getViewer();
                if (vw && typeof vw.lookAtSun === 'function') vw.lookAtSun();
                mayaBubble.hidden = true;
              });
              mayaActions.appendChild(bAuto);
              mayaBubble.hidden = false;
              if (mayaTimer) window.clearTimeout(mayaTimer);
              mayaTimer = window.setTimeout(function () { mayaBubble.hidden = true; }, 22000);
              announce(tr('sunsetAutoInvite'));
            }
            syncStaticLabels();
          }
        } else if (lastClockTickMs === 0) {
          lastClockTickMs = nowMs;
        }
      }
      var isSunsetNow = isSunsetHour(sunHour, currentSunsetHr);
      var altM = cInfo.eyeHeightM + (vs && Number.isFinite(vs.jumpY) ? vs.jumpY : 0);
      var isSunsetFlyer = SUNSET_FLYERS.indexOf(cInfo.id) >= 0;

      if (isSunsetNow && isSunsetFlyer && !state.sunsetPhotoUnlocked) {
        sunsetAltPill.hidden = false;
        sunsetAltPill.textContent = tr('sunsetAltitudeBadge', {
          alt: altM.toFixed(1),
          goal: SUNSET_ALTITUDE_M.toFixed(1)
        });
      } else if (isSunsetNow && !isSunsetFlyer && !state.sunsetPhotoUnlocked) {
        sunsetAltPill.hidden = false;
        sunsetAltPill.textContent = tr('sunsetReadyBadge');
      } else {
        sunsetAltPill.hidden = true;
      }

      if (!state.sunsetPhotoUnlocked && !activeModal && !buildOpen && canUnlockSunsetPhoto(cInfo.id, altM, sunHour, currentSunsetHr)) {
        state = awardStars(Object.assign({}, state, { sunsetPhotoUnlocked: true }), 5);
        persist();
        trackEvent('sunset_unlock', { creature_id: cInfo.id, altitude_m: Math.round(altM * 10) / 10 });
        toyAudio.playFanfare();
        announce(tr('sunsetModalTitle'));
        syncStaticLabels();
        openSunsetPhotoModal(true);
        return;
      }

      senseText.textContent = (vs && vs.isClimbing ? tr('climbingBadge') + ' · ' : '') + tr('senseFormat', {
        emoji: cInfo.emoji,
        name: cInfo.name[state.lang],
        height: cInfo.heightLabel[state.lang],
        pace: cInfo.paceLabel[state.lang]
      });

      var insideDome = Math.hypot(pose.x - 100.15, pose.z - 18.85) <= 3.35;
      mosaicPill.hidden = !(insideDome || cInfo.showKaleShortcut);
      var mFound = Array.isArray(state.mosaicFoundIds) ? state.mosaicFoundIds : [];
      mosaicPill.textContent = '🧩 ' + tr('mosaicPill', { found: mFound.length, total: MOSAIC_HUNT.length });
      pollenPill.hidden = !cInfo.canPollinate;
      flowerBtn.hidden = !cInfo.canPollinate;
      pollenPill.classList.toggle('is-carrying', Boolean(carryingPollen));
      pollenPill.textContent = carryingPollen
        ? '🟡 ' + tr('pollenCarryPill', { name: carryingPollen.name[state.lang], count: state.pollinations || 0 })
        : '🌸 ' + tr('pollenEmptyPill', { count: state.pollinations || 0 });

      var mayaSticker = STICKERS.find(function (s) { return s.id === 'maya'; });
      if (!mayaBubble.hidden && mayaSticker) {
        var mayaGuide = computeCompassGuidance(pose, getCoords(mayaSticker, livePos));
        if (mayaGuide) {
          mayaDirPill.hidden = false;
          if (mayaGuide.distanceM <= 4) {
            mayaArrow.textContent = '🐾';
            mayaArrow.style.transform = 'none';
            mayaDirText.textContent = tr('mayaRightHere');
          } else {
            mayaArrow.textContent = '↑';
            mayaArrow.style.transform = 'rotate(' + Math.round(mayaGuide.relDeg) + 'deg)';
            mayaDirText.textContent = tr('mayaDirLabel', {
              dist: mayaGuide.distanceM,
              dir: describeDirection(mayaGuide.relDeg, state.lang)
            });
          }
        }
      }

      var nearby = findNearbyStickers(pose, STICKERS, state.foundIds, sunHour, livePos);
      currentNearby = nearby.length ? nearby[0] : null;
      activeBerry = null;
      activeMosaic = null;
      activeFlower = null;
      if (cInfo.canClimb) {
        for (var bi = 0; bi < BERRY_SNACK_SPOTS.length; bi++) {
          var bs = BERRY_SNACK_SPOTS[bi];
          if (Math.hypot(bs.x - pose.x, bs.z - pose.z) <= 0.72) {
            activeBerry = bs;
            break;
          }
        }
      }
      if (insideDome) {
        for (var mhi = 0; mhi < MOSAIC_HUNT.length; mhi++) {
          var mh = MOSAIC_HUNT[mhi];
          if (mFound.indexOf(mh.id) === -1 && Math.hypot(mh.x - pose.x, mh.z - pose.z) <= 1.65) {
            activeMosaic = mh;
            break;
          }
        }
      }
      // Dynamic Energy / Stamina (drains faster when moving or climbing/flying, regenerates when resting!)
      var movedM = 0;
      if (lastPosForStamina && pose && Number.isFinite(pose.x)) {
        movedM = Math.hypot(pose.x - lastPosForStamina.x, pose.z - lastPosForStamina.z);
      }
      lastPosForStamina = pose ? { x: pose.x, z: pose.z } : null;
      if (movedM > 0.12 && cInfo.id !== 'ghost') {
        var drain = cInfo.canFly ? 2.1 : (cInfo.id === 'maya' ? 1.5 : 0.8);
        staminaLevel = Math.max(8, staminaLevel - Math.min(6, movedM * drain));
      } else {
        staminaLevel = Math.min(100, staminaLevel + 4.5);
      }
      staminaFill.style.width = Math.round(staminaLevel) + '%';
      staminaFill.style.backgroundColor = staminaLevel < 28 ? '#f87171' : (staminaLevel < 55 ? '#fbbf24' : '#4ade80');

      var mayaLiveForMap = v && typeof v.getMayaWorldPose === 'function' ? v.getMayaWorldPose() : null;
      renderPacManMap(pose, mayaLiveForMap);

      if (cInfo.canPollinate) {
        for (var fli = 0; fli < POLLINATION_FLOWERS.length; fli++) {
          var flObj = POLLINATION_FLOWERS[fli];
          var flCoords = livePos[flObj.id] || flObj;
          if (Math.hypot(flCoords.x - pose.x, flCoords.z - pose.z) <= 2.65) {
            // Do NOT re-show "Collect pollen" prompt if player is ALREADY carrying this exact flower's pollen!
            if (carryingPollen && carryingPollen.id === flObj.id) {
              activeFlower = null;
            } else {
              activeFlower = flObj;
            }
            break;
          }
        }
      }
      var activeBioGuide = null;
      if (BioEdu && Array.isArray(BioEdu.BIO_GUIDE)) {
        var bestBioDist = 3.9;
        var studiedSet = {};
        (state.bioStudiedIds || []).forEach(function (id) { studiedSet[id] = true; });
        for (var bgi = 0; bgi < BioEdu.BIO_GUIDE.length; bgi++) {
          var bg = BioEdu.BIO_GUIDE[bgi];
          if (studiedSet[bg.csvId]) continue;
          var bgCoords = livePos[bg.csvId] || bg;
          var bgDist = Math.hypot(bgCoords.x - pose.x, bgCoords.z - pose.z);
          if (bgDist < bestBioDist) {
            bestBioDist = bgDist;
            activeBioGuide = bg;
          }
        }
      }
      var popupBusy = Boolean(activeModal || buildOpen || opticsMode || !mayaBubble.hidden);
      if (rideSt && rideSt.active) {
        discoverPrompt.hidden = true;
      } else if (popupBusy) {
        discoverPrompt.hidden = true;
      } else if (activeFlower) {
        discoverEmoji.textContent = carryingPollen && carryingPollen.id !== activeFlower.id ? '✨' : '🟡';
        discoverText.textContent = carryingPollen && carryingPollen.id !== activeFlower.id
          ? tr('pollinateBtn', { name: activeFlower.name[state.lang] })
          : tr('collectPollenBtn', { name: activeFlower.name[state.lang] });
        discoverPrompt.hidden = false;
      } else if (activeMosaic) {
        discoverEmoji.textContent = activeMosaic.emoji;
        discoverText.textContent = tr('inspectMosaicBtn', { name: activeMosaic.name[state.lang] });
        discoverPrompt.hidden = false;
      } else if (currentNearby) {
        var reqCheck = checkCardRequirement(currentNearby.sticker, state, sunHour);
        discoverEmoji.textContent = reqCheck.ok ? currentNearby.sticker.emoji : '🔒';
        discoverText.textContent = reqCheck.ok
          ? (tr('snapBtn') + ' ' + currentNearby.sticker.title[state.lang])
          : (currentNearby.sticker.title[state.lang] + ' · ' + reqCheck.reason);
        discoverPrompt.hidden = false;
      } else if (activeBioGuide) {
        discoverEmoji.textContent = activeBioGuide.emoji;
        discoverText.textContent = tr('guideSpotBtn', { name: activeBioGuide.name[state.lang] });
        discoverPrompt.hidden = false;
      } else if (activeBerry) {
        discoverEmoji.textContent = '🍓';
        discoverText.textContent = tr('nibbleBerryBtn');
        discoverPrompt.hidden = false;
      } else {
        discoverPrompt.hidden = true;
      }
      lastActiveBioGuide = activeBioGuide;

      currentQuest = computeNextQuest(state.foundIds, STICKERS, sunHour, pose, livePos);
      if (currentQuest.complete) {
        compassArrow.textContent = '⭐';
        compassArrow.style.transform = 'none';
        questText.textContent = tr('questAllDone');
        questDist.textContent = state.foundIds.length + '/' + STICKERS.length;
      } else if (currentQuest.needsTimeFlip) {
        var needNight = currentQuest.sticker.timeWindow === 'night';
        compassArrow.textContent = needNight ? '🌙' : '☀️';
        compassArrow.style.transform = 'none';
        questText.textContent = tr(needNight ? 'questTimeTipNight' : 'questTimeTipDay');
        questDist.textContent = currentQuest.sticker.emoji;
      } else {
        var guidance = computeCompassGuidance(pose, { x: currentQuest.x, z: currentQuest.z });
        compassArrow.textContent = '↑';
        compassArrow.style.transform = 'rotate(' + Math.round(guidance.relDeg) + 'deg)';
        questText.textContent = tr('questFindPrefix') + ' ' + currentQuest.sticker.emoji + ' ' + currentQuest.sticker.title[state.lang];
        questDist.textContent = guidance.distanceM + 'm';
      }
    }

    var activeRecorder = null;
    var activeAudioEl = null;

    function stopActiveMedia() {
      if (activeRecorder && activeRecorder.state === 'recording') {
        try { activeRecorder.stop(); } catch (_) {}
      }
      activeRecorder = null;
      if (activeAudioEl) {
        try { activeAudioEl.pause(); } catch (_) {}
        activeAudioEl = null;
      }
    }

    function closeModal() {
      stopActiveMedia();
      activeModal = '';
      revealedSticker = null;
      modalBackdrop.hidden = true;
      modalCard.classList.remove('is-wide');
      clearNode(modalCard);
      syncStaticLabels();
    }

    function openModal(kind, isWide) {
      activeModal = kind;
      modalCard.classList.toggle('is-wide', Boolean(isWide));
      clearNode(modalCard);
      modalBackdrop.hidden = false;
      discoverPrompt.hidden = true;
      syncStaticLabels();
      modalCard.focus({ preventScroll: true });
    }

    function makeModalHeader(titleText, showLangBtn) {
      var header = el('div', { className: 'pg-card-header' });
      header.appendChild(el('h2', { className: 'pg-card-title' }, titleText));
      var actions = el('div', { className: 'pg-card-header-actions' });
      if (showLangBtn) {
        var modalLangBtn = el('button', { type: 'button', className: 'pg-pill pg-pill-lang' }, tr('langToggle'));
        modalLangBtn.addEventListener('click', toggleLanguage);
        actions.appendChild(modalLangBtn);
      }
      var closeBtn = el('button', { type: 'button', className: 'pg-icon-close', 'aria-label': tr('close') }, '×');
      closeBtn.addEventListener('click', closeModal);
      actions.appendChild(closeBtn);
      header.appendChild(actions);
      return header;
    }

    function openWelcomeModal() {
      openModal('welcome', false);
      modalCard.appendChild(makeModalHeader('🌿 ' + tr('gameTitle'), true));

      var hero = el('div', { className: 'pg-welcome-hero' });
      hero.appendChild(el('div', { className: 'pg-welcome-badge', 'aria-hidden': 'true' }, '🏡'));
      hero.appendChild(el('p', { className: 'pg-welcome-copy' }, state.lang === 'pt'
        ? 'Escolha como quer começar a explorar o Paraíso:'
        : 'Choose how you want to start exploring Paradise:'));
      modalCard.appendChild(hero);

      var modeRow = el('div', { className: 'pg-start-modes' });
      var btnStartWalk = el('button', { type: 'button', className: 'pg-primary-cta' },
        state.lang === 'pt' ? '🚶 1ª Pessoa (Explorar)' : '🚶 First Person (Explore)');
      btnStartWalk.addEventListener('click', function () {
        state = Object.assign({}, state, { seenWelcome: true });
        enterWalkMode();
        applyCreature(state.creatureId || 'ghost', false);
        persist();
        toyAudio.playMorph(520);
        closeModal();
        showMayaHint(false);
      });
      var btnStartDio = el('button', { type: 'button', className: 'pg-secondary-btn justify-content-center py-3' },
        state.lang === 'pt' ? '🏛 Modo Diorama (Maquete)' : '🏛 Diorama Mode (Tabletop)');
      btnStartDio.addEventListener('click', function () {
        state = Object.assign({}, state, { seenWelcome: true });
        setViewMode('diorama');
        persist();
        toyAudio.playDiscovery();
        closeModal();
        showShortMayaToast(state.lang === 'pt'
          ? '🏛 Modo Diorama ativo! Clique em Menu → Ajuda para trocar de fase.'
          : '🏛 Diorama mode active! Open Menu → Help to jump to any stage.');
      });
      modeRow.appendChild(btnStartWalk);
      modeRow.appendChild(btnStartDio);
      modalCard.appendChild(modeRow);

      var stageQuick = el('div', { className: 'pg-controls-legend mt-2' });
      ['sunset-butterfly', 'ant-dome', 'winter-stars', 'fire-pit'].forEach(function (sid) {
        var st = STAGE_LINKS.find(function (x) { return x.id === sid; });
        if (!st) return;
        var b = el('button', { type: 'button', className: 'pg-btn-mini justify-content-start' }, st.emoji + ' ' + st[state.lang]);
        b.addEventListener('click', function () {
          state = Object.assign({}, state, { seenWelcome: true });
          persist();
          applyStageJump(st.id);
        });
        stageQuick.appendChild(b);
      });
      modalCard.appendChild(stageQuick);
      btnStartWalk.focus({ preventScroll: true });
    }

    function openRevealModal(sticker, isNew) {
      revealedSticker = sticker;
      revealedIsNew = Boolean(isNew);
      openModal('reveal', false);

      modalCard.appendChild(makeModalHeader(sticker.emoji + ' ' + sticker.title[state.lang], false));

      var pokeFrame = el('div', { className: 'pg-poke-frame' });
      var pokeTop = el('div', { className: 'pg-poke-top' });
      pokeTop.appendChild(el('span', null, getCategoryLabel(sticker.category, state.lang).toUpperCase()));
      pokeTop.appendChild(el('span', null, getRarityLabel(sticker.rarity || 1, state.lang)));
      pokeFrame.appendChild(pokeTop);

      var media = el('div', { className: 'pg-reveal-media' });
      var rec = findBioRecord(sticker.csvId);
      var imgUrl = rec && (rec.foto_url || rec.thumb_url);
      if (imgUrl) {
        var img = el('img', { src: imgUrl, alt: sticker.title[state.lang] });
        img.addEventListener('error', function () {
          clearNode(media);
          media.appendChild(el('div', { className: 'pg-reveal-emoji-fallback', 'aria-hidden': 'true' }, sticker.emoji));
          media.appendChild(el('span', { className: 'pg-reveal-stamp' }, tr(isNew ? 'newSticker' : 'alreadyFound')));
        });
        media.appendChild(img);
      } else {
        media.appendChild(el('div', { className: 'pg-reveal-emoji-fallback', 'aria-hidden': 'true' }, sticker.emoji));
      }
      media.appendChild(el('span', { className: 'pg-reveal-stamp' }, tr(isNew ? 'newSticker' : 'alreadyFound')));
      pokeFrame.appendChild(media);

      var bioEntry = BioEdu && BioEdu.getBioEntry ? BioEdu.getBioEntry(sticker.csvId) : null;
      if (bioEntry) {
        var rInfo = BioEdu.getRole(bioEntry.role);
        var roleStrip = el('div', { className: 'pg-eco-role-pill' });
        roleStrip.style.borderColor = rInfo.color;
        roleStrip.appendChild(el('span', null, rInfo.emoji + ' ' + tr('guideRoleLabel') + ' ' + rInfo.label[state.lang]));
        pokeFrame.appendChild(roleStrip);
      }

      pokeFrame.appendChild(el('div', { className: 'pg-fact-box' }, sticker.fact[state.lang]));
      pokeFrame.appendChild(el('div', { className: 'pg-challenge-box' }, tr('challengePrefix') + ' ' + sticker.challenge[state.lang]));
      modalCard.appendChild(pokeFrame);

      // Interactive 1-tap Mini Curiosity Quiz (+2 Nature Stars!)
      var quizData = BioEdu && BioEdu.getQuizForCard ? BioEdu.getQuizForCard(sticker.id) : null;
      if (quizData) {
        var alreadySolved = (state.quizzesSolvedIds || []).indexOf(sticker.id) >= 0;
        var quizBox = el('div', { className: 'pg-quiz-box' });
        var qHead = el('div', { className: 'pg-quiz-head' });
        qHead.appendChild(el('strong', null, '🧠 ' + tr(alreadySolved ? 'quizSolvedBadge' : 'quizTitle')));
        quizBox.appendChild(qHead);
        quizBox.appendChild(el('p', { className: 'pg-quiz-q' }, quizData.q[state.lang]));
        var qOpts = el('div', { className: 'pg-quiz-opts' });
        var qFeedback = el('div', { className: 'pg-quiz-feedback', 'aria-live': 'polite' },
          alreadySolved ? '✅ ' + quizData.explain[state.lang] : '');
        quizData.options.forEach(function (opt, oIdx) {
          var ob = el('button', {
            type: 'button',
            className: 'pg-quiz-opt' + (alreadySolved && oIdx === quizData.answerIdx ? ' is-correct' : '')
          }, opt[state.lang]);
          ob.addEventListener('click', function () {
            if (oIdx === quizData.answerIdx) {
              var qRes = markQuizSolved(state, sticker.id);
              state = qRes.state;
              persist();
              trackEvent('quiz_answer', { card_id: sticker.id, correct: true, first_solve: qRes.isNew });
              ob.classList.add('is-correct');
              qHead.firstChild.textContent = '🧠 ' + tr('quizSolvedBadge');
              qFeedback.className = 'pg-quiz-feedback is-ok';
              qFeedback.textContent = (qRes.isNew ? '⭐ ' + tr('quizBonusMsg', { bonus: 2 }) + ' ' : '✅ ') + quizData.explain[state.lang];
              ensureSoundActiveForInstrument();
              toyAudio.playFanfare();
              announce(qFeedback.textContent);
              syncStaticLabels();
            } else {
              ob.classList.add('is-wrong');
              qFeedback.className = 'pg-quiz-feedback is-retry';
              qFeedback.textContent = '💡 ' + tr('quizTryAgain');
              announce(qFeedback.textContent);
            }
          });
          qOpts.appendChild(ob);
        });
        quizBox.appendChild(qOpts);
        quizBox.appendChild(qFeedback);
        modalCard.appendChild(quizBox);
      }

      // Offline Family Voice Note strip (IndexedDB + native MediaRecorder, zero backend)
      var voiceStrip = el('div', { className: 'pg-voice-strip' });
      var recBtn = el('button', { type: 'button', className: 'pg-voice-btn' }, '🎙 ' + tr('voiceRecord'));
      var playVoiceBtn = el('button', { type: 'button', className: 'pg-voice-btn is-play', hidden: true }, '▶ ' + tr('voicePlay'));
      var delVoiceBtn = el('button', { type: 'button', className: 'pg-secondary-btn', hidden: true }, tr('voiceDelete'));
      var voiceMsg = el('span', { className: 'pg-voice-note-msg', 'aria-live': 'polite' }, '');
      voiceStrip.appendChild(recBtn);
      voiceStrip.appendChild(playVoiceBtn);
      voiceStrip.appendChild(delVoiceBtn);
      voiceStrip.appendChild(voiceMsg);
      modalCard.appendChild(voiceStrip);

      var cardVoiceBlob = null;
      getVoiceBlob(sticker.id).then(function (blob) {
        if (activeModal !== 'reveal' || revealedSticker !== sticker) return;
        cardVoiceBlob = blob;
        playVoiceBtn.hidden = !blob;
        delVoiceBtn.hidden = !blob;
      });

      recBtn.addEventListener('click', function () {
        if (activeRecorder && activeRecorder.state === 'recording') {
          activeRecorder.stop();
          return;
        }
        if (typeof navigator === 'undefined' || !navigator.mediaDevices || typeof MediaRecorder === 'undefined') {
          voiceMsg.textContent = tr('voiceUnavailable');
          return;
        }
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
          var chunks = [];
          var recorder = new MediaRecorder(stream);
          activeRecorder = recorder;
          recBtn.classList.add('is-recording');
          recBtn.textContent = '⏹ ' + tr('voiceStop');
          voiceMsg.textContent = '';
          var autoStop = window.setTimeout(function () {
            if (recorder.state === 'recording') recorder.stop();
          }, 30000);
          recorder.ondataavailable = function (ev) { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
          recorder.onstop = function () {
            window.clearTimeout(autoStop);
            stream.getTracks().forEach(function (track) { track.stop(); });
            recBtn.classList.remove('is-recording');
            recBtn.textContent = '🎙 ' + tr('voiceRecord');
            activeRecorder = null;
            var blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
            saveVoiceBlob(sticker.id, blob).then(function () {
              cardVoiceBlob = blob;
              playVoiceBtn.hidden = false;
              delVoiceBtn.hidden = false;
              voiceMsg.textContent = tr('voiceSaved');
            }).catch(function () {
              voiceMsg.textContent = tr('voiceUnavailable');
            });
          };
          recorder.start();
        }).catch(function () {
          voiceMsg.textContent = tr('voiceDenied');
        });
      });

      playVoiceBtn.addEventListener('click', function () {
        if (!cardVoiceBlob) return;
        stopActiveMedia();
        var url = URL.createObjectURL(cardVoiceBlob);
        var audio = new Audio(url);
        activeAudioEl = audio;
        audio.onended = function () { URL.revokeObjectURL(url); activeAudioEl = null; };
        audio.play().catch(function () { URL.revokeObjectURL(url); });
      });

      delVoiceBtn.addEventListener('click', function () {
        stopActiveMedia();
        deleteVoiceBlob(sticker.id).then(function () {
          cardVoiceBlob = null;
          playVoiceBtn.hidden = true;
          delVoiceBtn.hidden = true;
          voiceMsg.textContent = '';
        });
      });

      var extraRow = el('div', { className: 'd-flex gap-2 flex-wrap mb-2' });
      if (sticker.creatureId) {
        var targetCreature = getCreature(sticker.creatureId);
        var morphBtn = el('button', { type: 'button', className: 'pg-secondary-btn' },
          targetCreature.emoji + ' ' + tr('morphAsBtn', { name: targetCreature.name[state.lang] }));
        morphBtn.addEventListener('click', function () {
          closeModal();
          applyCreature(targetCreature.id, true);
          focusStickerInWorld(sticker, targetCreature.eyeHeightM < 0.2 ? 1.8 : 3.2);
        });
        extraRow.appendChild(morphBtn);
      }
      if (sticker.opensDrum) {
        var drumBtn = el('button', { type: 'button', className: 'pg-secondary-btn' }, '🥁 ' + tr('drumTitle'));
        drumBtn.addEventListener('click', openDrumModal);
        extraRow.appendChild(drumBtn);
      }
      if (!isNew) {
        var goBtn = el('button', { type: 'button', className: 'pg-secondary-btn' }, '🧭 ' + tr('visitSpot'));
        goBtn.addEventListener('click', function () {
          closeModal();
          focusStickerInWorld(sticker);
        });
        extraRow.appendChild(goBtn);
      }
      if (extraRow.childNodes.length) modalCard.appendChild(extraRow);

      var okBtn = el('button', { type: 'button', className: 'pg-primary-cta' },
        state.foundIds.length === STICKERS.length && isNew ? '🎉 ' + tr('albumComplete') : tr('awesomeBtn'));
      okBtn.addEventListener('click', closeModal);
      modalCard.appendChild(okBtn);
    }

    function makeHubTabs(activeKey) {
      var photos = Array.isArray(state.observationPhotos) ? state.observationPhotos : [];
      var tabs = [
        { key: 'album', icon: '🃏', label: tr('album') + ' ' + state.foundIds.length + '/' + STICKERS.length, open: openAlbumModal },
        { key: 'guide', icon: '🔍', label: tr('guideTab') + ' ' + ((state.bioStudiedIds || []).length) + '/' + (BioEdu ? BioEdu.BIO_GUIDE.length : 0), open: function () { openGuideModal(guideFilterRole); } },
        { key: 'photos', icon: '📸', label: (state.lang === 'pt' ? 'Fotos' : 'Photos') + ' ' + photos.length, open: openPhotosModal },
        { key: 'help', icon: '❓', label: state.lang === 'pt' ? 'Ajuda' : 'Help', open: openHelpModal },
        { key: 'plant', icon: '🪴', label: tr('plantBtn'), open: openPlantModal },
        { key: 'build-tab', icon: '🔨', label: tr('buildBtn'), open: openBuildTabModal },
        { key: 'timeline', icon: '🌱', label: tr('timeline'), open: openTimelineModal },
        { key: 'drum', icon: '🥁', label: tr('drum'), open: openDrumModal }
      ];
      var bar = el('div', { className: 'pg-hub-tabs', role: 'tablist', 'aria-label': tr('menuTitle') });
      var btns = [];
      tabs.forEach(function (tab, i) {
        var b = el('button', {
          type: 'button',
          className: 'pg-hub-tab',
          role: 'tab',
          'aria-selected': String(activeKey === tab.key)
        }, tab.icon + ' ' + tab.label);
        b.addEventListener('click', tab.open);
        b.addEventListener('keydown', function (ev) {
          if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
            ev.preventDefault();
            var nextIdx = (i + (ev.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
            tabs[nextIdx].open();
            var updatedTabs = modalCard.querySelectorAll('.pg-hub-tab');
            if (updatedTabs[nextIdx]) updatedTabs[nextIdx].focus();
          }
        });
        bar.appendChild(b);
        btns.push(b);
      });
      return bar;
    }

    function openSunsetPhotoModal(isJustUnlocked) {
      openModal('sunset', false);
      modalCard.appendChild(makeModalHeader('🌅 ' + tr('sunsetModalTitle'), true));

      var frame = el('div', { className: 'pg-poke-frame pg-sunset-frame' });
      var media = el('div', { className: 'pg-reveal-media pg-sunset-media' });
      var img = el('img', {
        src: SUNSET_PHOTO_URL,
        alt: tr('sunsetModalStamp')
      });
      media.appendChild(img);
      media.appendChild(el('span', { className: 'pg-reveal-stamp pg-sunset-stamp' },
        isJustUnlocked ? '✨ ' + tr('sunsetModalStamp') : tr('sunsetModalStamp')));
      frame.appendChild(media);
      frame.appendChild(el('div', { className: 'pg-fact-box' }, tr('sunsetModalSubtitle')));
      modalCard.appendChild(frame);

      var actions = el('div', { className: 'pg-sunset-actions' });
      var lookBtn = el('button', { type: 'button', className: 'pg-secondary-btn' }, '🌅 ' + tr('sunsetModalLookBtn'));
      lookBtn.addEventListener('click', function () {
        closeModal();
        setSunHour(Number(getSunsetHour()) || 19.45);
        var v = getViewer();
        if (v && typeof v.lookAtSun === 'function') v.lookAtSun();
        syncStaticLabels();
      });
      var okBtn = el('button', { type: 'button', className: 'pg-primary-cta' }, tr('awesomeBtn'));
      okBtn.addEventListener('click', closeModal);
      actions.appendChild(lookBtn);
      actions.appendChild(okBtn);
      modalCard.appendChild(actions);
    }

    function launchSunsetChallenge() {
      var targetHr = Number(getSunsetHour()) || 19.45;
      setSunHour(targetHr);
      var v = getViewer();
      if (v && typeof v.lookAtSun === 'function') v.lookAtSun();
      if (state.sunsetPhotoUnlocked) {
        openSunsetPhotoModal(false);
        return;
      }
      // Strictly locked until the Butterfly flies high (>= 8.5m) during Sunset!
      mayaNameEl.textContent = tr('mayaTitle');
      mayaMsg.textContent = tr('sunsetButterflyOnlyHint');
      mayaDirPill.hidden = true;
      clearNode(mayaActions);
      var bBtn = el('button', { type: 'button', className: 'pg-btn-mini is-ride' }, '🦋 ' + tr('sunsetInviteAction'));
      bBtn.addEventListener('click', function () {
        applyCreature('butterfly', true);
        var vw = getViewer();
        if (vw && typeof vw.lookAtSun === 'function') vw.lookAtSun();
        mayaBubble.hidden = true;
      });
      mayaActions.appendChild(bBtn);
      mayaBubble.hidden = false;
      if (mayaTimer) window.clearTimeout(mayaTimer);
      mayaTimer = window.setTimeout(function () { mayaBubble.hidden = true; }, 16000);
      announce(tr('sunsetButterflyOnlyHint'));
      syncStaticLabels();
    }

    function openBuildTabModal() {
      openModal('build-tab', true);
      modalCard.appendChild(makeModalHeader('🎒 ' + tr('menuTitle'), true));
      modalCard.appendChild(makeHubTabs('build-tab'));

      var grid = el('div', { className: 'pg-build-hub-grid' });

      // 1. Old-Tile Dome 5m Challenge
      var c1 = el('div', { className: 'pg-build-hub-card' });
      c1.appendChild(el('strong', null, '🔨 ' + tr('buildTitle')));
      c1.appendChild(el('p', null, tr('buildSubtitle')));
      var done = Math.max(0, Math.min(4, Number(state.tileDomeRoofStage) || 0));
      var launchBuild = el('button', { type: 'button', className: 'pg-primary-cta' },
        tr('buildBtn') + ' (' + done + '/4)');
      launchBuild.addEventListener('click', function () {
        closeModal();
        openBuildPanel();
      });
      c1.appendChild(launchBuild);
      grid.appendChild(c1);

      // 2. Toggle Diorama Tabletop <-> First-Person Explore
      var inDio = getViewMode() === 'diorama';
      var c2 = el('div', { className: 'pg-build-hub-card' });
      c2.appendChild(el('strong', null, (inDio ? '🚶 ' : '🏛 ') + (inDio ? tr('walkBtn') : tr('dioramaBtn'))));
      c2.appendChild(el('p', null, state.lang === 'pt'
        ? 'Alterne entre a maquete 3D aérea (Diorama) e explorar de perto no terreno.'
        : 'Switch between the overhead 3D tabletop Diorama and exploring up close on the land.'));
      var swapViewBtn = el('button', { type: 'button', className: 'pg-secondary-btn justify-content-center' },
        (inDio ? '🚶 ' + tr('walkBtn') : '🏛 ' + tr('dioramaBtn')) + ' [V]');
      swapViewBtn.addEventListener('click', function () {
        closeModal();
        toggleDioramaView();
      });
      c2.appendChild(swapViewBtn);
      grid.appendChild(c2);

      // 3. Real 7m Geodesic Dome Builder App link!
      var c3 = el('div', { className: 'pg-build-hub-card' });
      c3.appendChild(el('strong', null, '🔺 ' + tr('domeBuilderLink')));
      c3.appendChild(el('p', null, state.lang === 'pt'
        ? 'Aprenda a montar os triângulos e conectores geodésicos no simulador interativo do Ateliê!'
        : 'Learn how geodesic triangles and connectors fit together in the interactive Ateliê simulator!'));
      var domeLink = el('a', {
        href: '/dome-builder/',
        className: 'pg-secondary-btn justify-content-center text-decoration-none'
      }, '🔺 ' + tr('domeBuilderLink') + ' ↗');
      c3.appendChild(domeLink);
      grid.appendChild(c3);

      modalCard.appendChild(grid);
    }

    function openBioFactModal(entry) {
      if (!entry || !BioEdu) return;
      activeBioFactEntry = entry;
      var studiedRes = markBioStudied(state, entry.csvId);
      state = studiedRes.state;
      persist();
      if (studiedRes.isNew) trackEvent('bio_study', { csv_id: entry.csvId, role: entry.role, total_studied: state.bioStudiedIds.length });
      ensureSoundActiveForInstrument();
      if (studiedRes.isNew) toyAudio.playDiscovery();
      openModal('biofact', false);

      var role = BioEdu.getRole(entry.role);
      modalCard.appendChild(makeModalHeader(entry.emoji + ' ' + entry.name[state.lang], true));

      var frame = el('div', { className: 'pg-poke-frame' });
      var top = el('div', { className: 'pg-poke-top' });
      top.appendChild(el('span', null, role.emoji + ' ' + role.label[state.lang].toUpperCase()));
      top.appendChild(el('span', null, entry.scientific));
      frame.appendChild(top);

      var media = el('div', { className: 'pg-reveal-media' });
      var rec = findBioRecord(entry.csvId);
      var imgUrl = rec && (rec.foto_url || rec.thumb_url);
      if (imgUrl) {
        var img = el('img', { src: imgUrl, alt: entry.name[state.lang] });
        img.addEventListener('error', function () {
          clearNode(media);
          media.appendChild(el('div', { className: 'pg-reveal-emoji-fallback', 'aria-hidden': 'true' }, entry.emoji));
        });
        media.appendChild(img);
      } else {
        media.appendChild(el('div', { className: 'pg-reveal-emoji-fallback', 'aria-hidden': 'true' }, entry.emoji));
      }
      media.appendChild(el('span', { className: 'pg-reveal-stamp' },
        tr(studiedRes.isNew ? 'guideNewBadge' : 'guideStudiedBadge')));
      frame.appendChild(media);

      var roleBox = el('div', { className: 'pg-eco-role-pill' });
      roleBox.style.borderColor = role.color;
      roleBox.appendChild(el('span', null, role.emoji + ' ' + role.summary[state.lang]));
      frame.appendChild(roleBox);

      frame.appendChild(el('div', { className: 'pg-fact-box' }, '⚡ ' + tr('guideSuperpowerLabel') + ': ' + entry.superpower[state.lang]));
      frame.appendChild(el('div', { className: 'pg-fact-box pg-fact-curiosity' }, '✨ ' + tr('guideCuriosityLabel') + ': ' + entry.curiosity[state.lang]));
      frame.appendChild(el('div', { className: 'pg-challenge-box' }, '💚 ' + tr('guideTipLabel') + ': ' + entry.gardenTip[state.lang]));
      modalCard.appendChild(frame);

      var actions = el('div', { className: 'd-flex gap-2 flex-wrap' });
      var goBtn = el('button', { type: 'button', className: 'pg-secondary-btn' }, '🧭 ' + tr('visitSpot'));
      goBtn.addEventListener('click', function () {
        closeModal();
        var v = getViewer();
        if (v && typeof v.focusWorldPoint === 'function') {
          v.focusWorldPoint(entry.x, entry.z, 9.0, {
            syncBothModes: true,
            standDistanceM: 2.6,
            observation: rec || undefined
          });
        }
        updateProximityAndQuest();
      });
      var guideBtn = el('button', { type: 'button', className: 'pg-secondary-btn' }, '🔍 ' + tr('guideTab'));
      guideBtn.addEventListener('click', function () { openGuideModal(guideFilterRole); });
      var okBtn = el('button', { type: 'button', className: 'pg-primary-cta flex-grow-1' }, tr('awesomeBtn'));
      okBtn.addEventListener('click', closeModal);
      actions.appendChild(goBtn);
      actions.appendChild(guideBtn);
      actions.appendChild(okBtn);
      modalCard.appendChild(actions);
      announce(entry.name[state.lang] + ' — ' + entry.superpower[state.lang]);
    }

    function openPhotosModal() {
      openModal('photos', true);
      modalCard.appendChild(makeModalHeader('📸 ' + (state.lang === 'pt' ? 'Coleção de Fotos' : 'Observation Photos'), true));
      modalCard.appendChild(makeHubTabs('photos'));
      var photos = Array.isArray(state.observationPhotos) ? state.observationPhotos.slice().reverse() : [];
      if (!photos.length) {
        modalCard.appendChild(el('p', { className: 'pg-empty-note' }, state.lang === 'pt'
          ? 'Nenhuma foto ainda! Use o botão 🔭 Lente [B] e aperte 📸 Foto [P] para registrar pássaros, insetos e estrelas.'
          : 'No photos yet! Open 🔭 Lens [B] and tap 📸 Photo [P] to capture birds, insects, and stars.'));
        return;
      }
      var grid = el('div', { className: 'pg-photo-grid' });
      photos.forEach(function (ph) {
        var card = el('div', { className: 'pg-photo-card' });
        var img = el('img', { src: ph.dataUrl, alt: ph.subject });
        card.appendChild(img);
        var meta = el('div', { className: 'pg-photo-meta' });
        meta.appendChild(el('strong', null, (ph.tool === 'loupe' ? '🔍 ' : '🔭 ') + ph.subject));
        meta.appendChild(el('span', null, ph.timeStr));
        var del = el('button', { type: 'button', className: 'pg-btn-mini' }, '🗑');
        del.addEventListener('click', function () {
          state = Object.assign({}, state, {
            observationPhotos: (state.observationPhotos || []).filter(function (x) { return x.id !== ph.id; })
          });
          persist();
          openPhotosModal();
        });
        meta.appendChild(del);
        card.appendChild(meta);
        grid.appendChild(card);
      });
      modalCard.appendChild(grid);
    }

    function openHelpModal() {
      openModal('help', true);
      var isPt = state.lang === 'pt';
      modalCard.appendChild(makeModalHeader('❓ ' + (isPt ? 'Manual, Conquistas & Fases' : 'Manual, Achievements & Stages'), true));
      modalCard.appendChild(makeHubTabs('help'));

      var v = getViewer();
      var skyInfo = v && typeof v.getSkyInfo === 'function' ? v.getSkyInfo() : null;
      var unlockedAch = computeUnlockedAchievements(state);
      var starsUnlocked = isWinterStarsUnlocked(state);

      // Sky & Clock Info Box
      var skyBox = el('div', { className: 'pg-rank-banner' });
      skyBox.appendChild(el('strong', null,
        '🕒 ' + formatGameClock(getSunHour()) + ' (10s = 15min) · ' +
        '🌙 ' + ((skyInfo && skyInfo.moonLabel) || 'Lua') + ' · ' +
        (starsUnlocked ? '🌌 ' + (isPt ? 'Constelações Liberadas!' : 'Constellations Unlocked!') : '🔒 ' + (isPt ? 'Constelações: 5 conquistas ou 18★' : 'Constellations: 5 achievements or 18★'))));
      skyBox.appendChild(el('div', { className: 'pg-rank-sub' }, isPt
        ? 'Controles: WASD/Setas andar · Mouse girar câmera · Espaço pular/voar (Formiga e Lagarta ficam no chão!) · Shift descer · [B] Binóculo/Lupa · [P] Foto · [O] 1ª/3ª pessoa · [N] Dia/Pôr do Sol/Noite · [F] Maya · [E] Ver/Fechar detalhes.'
        : 'Controls: WASD/Arrows move · Mouse look · Space jump/fly (Ant & Caterpillar stay grounded!) · Shift descend · [B] Binoculars/Loupe · [P] Photo · [O] 1st/3rd person · [N] Day/Sunset/Night · [F] Maya · [E] Toggle details.'));
      modalCard.appendChild(skyBox);

      // Achievements Grid
      modalCard.appendChild(el('h3', { className: 'h6 mt-3 mb-2' }, '🏆 ' + (isPt ? 'Conquistas' : 'Achievements') + ' (' + unlockedAch.length + '/' + ACHIEVEMENTS.length + ')'));
      var aGrid = el('div', { className: 'pg-ach-grid' });
      ACHIEVEMENTS.forEach(function (ach) {
        var done = unlockedAch.indexOf(ach.id) >= 0;
        var item = el('div', { className: 'pg-ach-card' + (done ? ' is-done' : '') });
        item.appendChild(el('span', { className: 'pg-ach-emoji' }, done ? ach.emoji : '🔒'));
        var txt = el('div');
        txt.appendChild(el('strong', null, ach.title[state.lang]));
        txt.appendChild(el('div', { className: 'small opacity-75' }, ach.req[state.lang]));
        item.appendChild(txt);
        aGrid.appendChild(item);
      });
      modalCard.appendChild(aGrid);

      // Direct Shareable Stage Links
      modalCard.appendChild(el('h3', { className: 'h6 mt-3 mb-2' }, '🔗 ' + (isPt ? 'Acesso Direto às Fases (Links)' : 'Direct Stage Links')));
      var sGrid = el('div', { className: 'pg-stage-grid' });
      STAGE_LINKS.forEach(function (st) {
        var card = el('div', { className: 'pg-stage-card' });
        card.appendChild(el('strong', null, st.emoji + ' ' + st[state.lang]));
        card.appendChild(el('div', { className: 'small opacity-75 mb-1' }, st.desc[state.lang]));
        var row = el('div', { className: 'd-flex gap-2 flex-wrap' });
        var goBtn = el('button', { type: 'button', className: 'pg-btn-mini is-ride' }, isPt ? 'Ir agora' : 'Go now');
        goBtn.addEventListener('click', function () { applyStageJump(st.id); });
        var link = el('a', {
          href: '?game=1&stage=' + encodeURIComponent(st.id),
          className: 'pg-btn-mini text-decoration-none'
        }, '🔗 ?stage=' + st.id);
        row.appendChild(goBtn);
        row.appendChild(link);
        card.appendChild(row);
        sGrid.appendChild(card);
      });
      modalCard.appendChild(sGrid);
    }

    function openGuideModal(roleFilter) {
      if (!BioEdu) return;
      guideFilterRole = roleFilter || 'all';
      openModal('guide', true);
      modalCard.appendChild(makeModalHeader('🎒 ' + tr('menuTitle'), true));
      modalCard.appendChild(makeHubTabs('guide'));

      var stars = Math.max(0, Number(state.natureStars) || 0);
      var rankInfo = BioEdu.getExplorerRank(stars);
      var rankBanner = el('div', { className: 'pg-rank-banner' });
      var rankTitle = el('div', { className: 'pg-rank-title' });
      rankTitle.appendChild(el('strong', null, rankInfo.current.emoji + ' ' + rankInfo.current.title[state.lang]));
      rankTitle.appendChild(el('span', { className: 'pg-rank-stats' },
        '⭐ ' + tr('guideStarsLabel', { stars: stars }) + ' · ' +
        tr('guideStudiedLabel', { done: (state.bioStudiedIds || []).length, total: BioEdu.BIO_GUIDE.length }) + ' · ' +
        tr('guideQuizLabel', { done: (state.quizzesSolvedIds || []).length, total: STICKERS.length })));
      rankBanner.appendChild(rankTitle);

      var pct = rankInfo.next
        ? Math.round(((stars - rankInfo.current.minStars) / Math.max(1, rankInfo.next.minStars - rankInfo.current.minStars)) * 100)
        : 100;
      var track = el('div', { className: 'pg-progress-track mb-1' });
      var fill = el('div', { className: 'pg-progress-fill' });
      fill.style.width = Math.max(4, Math.min(100, pct)) + '%';
      track.appendChild(fill);
      rankBanner.appendChild(track);
      rankBanner.appendChild(el('div', { className: 'pg-rank-sub' },
        rankInfo.next ? tr('guideNextRank', { stars: rankInfo.next.minStars }) : '🎉 ' + tr('guideMaxRank')));
      modalCard.appendChild(rankBanner);

      // Role filter chips
      var filterRow = el('div', { className: 'pg-role-filters', role: 'group', 'aria-label': tr('guideRoleLabel') });
      var allChip = el('button', {
        type: 'button',
        className: 'pg-role-chip',
        'aria-pressed': String(guideFilterRole === 'all')
      }, '🌈 ' + tr('guideFilterAll') + ' (' + BioEdu.BIO_GUIDE.length + ')');
      allChip.addEventListener('click', function () { openGuideModal('all'); });
      filterRow.appendChild(allChip);

      BioEdu.ROLE_ORDER.forEach(function (rid) {
        var rMeta = BioEdu.getRole(rid);
        var count = BioEdu.BIO_GUIDE.filter(function (b) { return b.role === rid; }).length;
        var chip = el('button', {
          type: 'button',
          className: 'pg-role-chip',
          'aria-pressed': String(guideFilterRole === rid)
        }, rMeta.emoji + ' ' + rMeta.label[state.lang] + ' (' + count + ')');
        chip.addEventListener('click', function () { openGuideModal(rid); });
        filterRow.appendChild(chip);
      });
      modalCard.appendChild(filterRow);

      // Show role summary when filtered
      if (guideFilterRole !== 'all') {
        var activeRole = BioEdu.getRole(guideFilterRole);
        var roleSum = el('div', { className: 'pg-eco-role-pill mb-2' });
        roleSum.style.borderColor = activeRole.color;
        roleSum.appendChild(el('span', null, activeRole.emoji + ' ' + activeRole.summary[state.lang]));
        modalCard.appendChild(roleSum);
      }

      var studiedSet = {};
      (state.bioStudiedIds || []).forEach(function (id) { studiedSet[id] = true; });
      var filtered = guideFilterRole === 'all'
        ? BioEdu.BIO_GUIDE
        : BioEdu.BIO_GUIDE.filter(function (b) { return b.role === guideFilterRole; });

      var grid = el('div', { className: 'pg-guide-grid' });
      filtered.forEach(function (entry) {
        var r = BioEdu.getRole(entry.role);
        var studied = Boolean(studiedSet[entry.csvId]);
        var card = el('button', {
          type: 'button',
          className: 'pg-guide-card' + (studied ? ' is-studied' : '')
        });
        var thumb = el('div', { className: 'pg-guide-thumb' });
        var rec = findBioRecord(entry.csvId);
        var url = rec && (rec.thumb_url || rec.foto_url);
        if (url) {
          var im = el('img', { src: url, alt: entry.name[state.lang], loading: 'lazy' });
          im.addEventListener('error', function () {
            clearNode(thumb);
            thumb.textContent = entry.emoji;
          });
          thumb.appendChild(im);
        } else {
          thumb.textContent = entry.emoji;
        }
        card.appendChild(thumb);
        var body = el('div', { className: 'pg-guide-body' });
        var titleRow = el('div', { className: 'pg-guide-title' });
        titleRow.appendChild(el('strong', null, entry.emoji + ' ' + entry.name[state.lang]));
        if (studied) titleRow.appendChild(el('span', { className: 'pg-guide-star' }, '★'));
        body.appendChild(titleRow);
        body.appendChild(el('div', { className: 'pg-guide-role' }, r.emoji + ' ' + r.label[state.lang]));
        body.appendChild(el('p', { className: 'pg-guide-snip' }, entry.superpower[state.lang]));
        card.appendChild(body);
        card.addEventListener('click', function () { openBioFactModal(entry); });
        grid.appendChild(card);
      });
      modalCard.appendChild(grid);
    }

    function openAlbumModal() {
      openModal('album', true);
      modalCard.appendChild(makeModalHeader('🎒 ' + tr('menuTitle'), true));
      modalCard.appendChild(makeHubTabs('album'));

      var track = el('div', { className: 'pg-progress-track', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(STICKERS.length), 'aria-valuenow': String(state.foundIds.length) });
      var fill = el('div', { className: 'pg-progress-fill' });
      fill.style.width = Math.round((state.foundIds.length / STICKERS.length) * 100) + '%';
      track.appendChild(fill);
      modalCard.appendChild(track);

      if (state.foundIds.length === STICKERS.length) {
        modalCard.appendChild(el('div', { className: 'pg-challenge-box' }, '🎉 ' + tr('albumComplete')));
      }

      var sunsetBanner = el('button', {
        type: 'button',
        className: 'pg-sunset-album-card' + (state.sunsetPhotoUnlocked ? ' is-unlocked' : '')
      });
      var sThumb = el('div', { className: 'pg-sunset-album-thumb' });
      if (state.sunsetPhotoUnlocked) {
        sThumb.appendChild(el('img', { src: SUNSET_PHOTO_URL, alt: tr('sunsetModalStamp'), loading: 'lazy' }));
      } else {
        sThumb.textContent = '🔒🌅';
      }
      var sMeta = el('div', { className: 'pg-sunset-album-meta' });
      sMeta.appendChild(el('strong', null, state.sunsetPhotoUnlocked ? '✨ ' + tr('sunsetModalTitle') : '🌅 ' + tr('sunsetCardLockedTitle')));
      sMeta.appendChild(el('span', null, state.sunsetPhotoUnlocked
        ? tr('sunsetCardOpenBtn')
        : tr('sunsetCardLockedHint', { goal: SUNSET_ALTITUDE_M.toFixed(1) })));
      sunsetBanner.appendChild(sThumb);
      sunsetBanner.appendChild(sMeta);
      sunsetBanner.addEventListener('click', function () {
        if (state.sunsetPhotoUnlocked) {
          openSunsetPhotoModal(false);
        } else {
          closeModal();
          launchSunsetChallenge();
        }
      });
      modalCard.appendChild(sunsetBanner);

      var grid = el('div', { className: 'pg-album-grid' });
      STICKERS.forEach(function (sticker) {
        var found = state.foundIds.indexOf(sticker.id) >= 0;
        var tile = el('button', {
          type: 'button',
          className: 'pg-sticker-tile' + (found ? ' is-found' : '')
        });
        var thumb = el('div', { className: 'pg-tile-thumb' + (found ? '' : ' is-silhouette') });
        if (found) {
          var rec = findBioRecord(sticker.csvId);
          var url = rec && (rec.thumb_url || rec.foto_url);
          if (url) thumb.appendChild(el('img', { src: url, alt: sticker.title[state.lang], loading: 'lazy' }));
          else thumb.textContent = sticker.emoji;
        } else {
          thumb.textContent = '❓';
        }
        tile.appendChild(thumb);
        tile.appendChild(el('div', { className: 'pg-tile-name' },
          found ? sticker.title[state.lang] : tr('silhouetteName', { category: getCategoryLabel(sticker.category, state.lang) })));

        var meta = el('div', { className: 'pg-tile-meta' });
        var badgeKey = sticker.timeWindow === 'night' ? 'nightBadge' : (sticker.timeWindow === 'day' ? 'dayBadge' : 'anyBadge');
        var badgeIcon = sticker.timeWindow === 'night' ? '🌙 ' : (sticker.timeWindow === 'day' ? '☀️ ' : '🌿 ');
        meta.appendChild(el('span', null, badgeIcon + tr(badgeKey)));
        meta.appendChild(el('span', null, found ? '★'.repeat(sticker.rarity || 1) : sticker.emoji));
        tile.appendChild(meta);

        tile.addEventListener('click', function () {
          if (found) {
            openRevealModal(sticker, false);
          } else {
            closeModal();
            if (sticker.timeWindow === 'night' && !isNightHour(getSunHour())) setSunHour(DEFAULT_NIGHT_HOUR);
            else if (sticker.timeWindow === 'day' && isNightHour(getSunHour())) setSunHour(DEFAULT_DAY_HOUR);
            focusStickerInWorld(sticker);
            showMayaHint(false, sticker);
          }
        });
        grid.appendChild(tile);
      });
      modalCard.appendChild(grid);

      var footer = el('div', { className: 'pg-album-footer' });
      footer.appendChild(el('span', { className: 'small text-white-50' }, tr('albumProgress', { found: state.foundIds.length, total: STICKERS.length })));
      var resetBtn = el('button', { type: 'button', className: 'pg-secondary-btn' }, tr('resetAlbum'));
      resetBtn.addEventListener('click', function () {
        if (typeof window !== 'undefined' && typeof window.confirm === 'function' && !window.confirm(tr('resetConfirm'))) return;
        state = resetProgress(state);
        persist();
        syncStaticLabels();
        openAlbumModal();
      });
      footer.appendChild(resetBtn);
      modalCard.appendChild(footer);
    }

    function renderBuildPanel() {
      clearNode(buildPanel);
      buildPanel.setAttribute('aria-label', tr('buildTitle'));
      var done = Math.max(0, Math.min(4, Number(state.tileDomeRoofStage) || 0));

      var hdr = el('div', { className: 'pg-maya-title-row mb-1' });
      hdr.appendChild(el('strong', { className: 'pg-maya-name' }, '🔨 ' + tr('buildTitle')));
      var xBtn = el('button', { type: 'button', className: 'pg-maya-close', 'aria-label': tr('close') }, '×');
      xBtn.addEventListener('click', closeBuildPanel);
      hdr.appendChild(xBtn);
      buildPanel.appendChild(hdr);

      buildPanel.appendChild(el('div', { className: 'small text-white-50 mb-1' },
        done === 4 ? '🎉 ' + tr('buildDone') : tr('buildSubtitle')));

      var prog = el('div', { className: 'pg-progress-track mb-2' });
      var fill = el('div', { className: 'pg-progress-fill' });
      fill.style.width = Math.round((done / 4) * 100) + '%';
      prog.appendChild(fill);
      buildPanel.appendChild(prog);

      var list = el('div', { className: 'pg-build-stage-list' });
      TILE_DOME_STAGES.forEach(function (st) {
        var built = done >= st.stage;
        var isNext = done + 1 === st.stage;
        var sb = el('button', {
          type: 'button',
          className: 'pg-build-stage-btn' + (built ? ' is-built' : (isNext ? ' is-next' : ''))
        });
        sb.appendChild(el('span', null, st.emoji + ' ' + st.name[state.lang]));
        sb.appendChild(el('span', null, built ? '✅' : (isNext ? '＋' : '')));
        sb.addEventListener('click', function () {
          var nextStage = built ? st.stage - 1 : st.stage;
          state = setTileDomeRoofStage(state, nextStage);
          persist();
          onTileDomeStageChange(state.tileDomeRoofStage);
          if (state.tileDomeRoofStage === 4) {
            toyAudio.playFanfare();
            announce(tr('buildDone'));
          } else {
            toyAudio.playDrumNote(Math.min(5, Math.max(0, state.tileDomeRoofStage)));
          }
          renderBuildPanel();
          syncStaticLabels();
        });
        list.appendChild(sb);
      });
      buildPanel.appendChild(list);

      var acts = el('div', { className: 'pg-build-actions' });
      var insideBtn = el('button', { type: 'button', className: 'pg-btn-mini' }, '🚶 ' + tr('buildStepInside'));
      insideBtn.addEventListener('click', function () {
        closeBuildPanel();
        setViewMode('walk');
        var v = getViewer();
        if (v && typeof v.focusWorldPoint === 'function') {
          v.focusWorldPoint(TILE_DOME_COORDS.x, TILE_DOME_COORDS.z, 9.5, { syncBothModes: true, standDistanceM: 0.4 });
        }
        syncStaticLabels();
      });
      acts.appendChild(insideBtn);
      if (done > 0) {
        var resetB = el('button', { type: 'button', className: 'pg-secondary-btn py-0 px-2' }, '↺ ' + tr('buildRebuild'));
        resetB.addEventListener('click', function () {
          state = setTileDomeRoofStage(state, 0);
          persist();
          onTileDomeStageChange(0);
          renderBuildPanel();
          syncStaticLabels();
        });
        acts.appendChild(resetB);
      }
      buildPanel.appendChild(acts);
    }

    function openBuildPanel() {
      buildOpen = true;
      buildPanel.hidden = false;
      root.classList.add('is-build-open');
      panelEl.classList.add('is-build-open');
      setViewMode('diorama');
      var v = getViewer();
      if (v && typeof v.focusWorldPoint === 'function') {
        v.focusWorldPoint(TILE_DOME_COORDS.x, TILE_DOME_COORDS.z, 7.6, { syncBothModes: false });
      }
      renderBuildPanel();
      syncStaticLabels();
    }

    function closeBuildPanel() {
      buildOpen = false;
      buildPanel.hidden = true;
      root.classList.remove('is-build-open');
      panelEl.classList.remove('is-build-open');
      syncStaticLabels();
    }

    function toggleDioramaView() {
      var next = getViewMode() === 'diorama' ? 'walk' : 'diorama';
      if (next === 'walk' && buildOpen) closeBuildPanel();
      setViewMode(next);
      syncStaticLabels();
    }

    function openPlantModal() {
      openModal('plant', true);
      modalCard.appendChild(makeModalHeader('🎒 ' + tr('menuTitle'), true));
      modalCard.appendChild(makeHubTabs('plant'));
      modalCard.appendChild(el('p', { className: 'pg-welcome-copy' }, tr('plantSubtitle')));

      var seedGrid = el('div', { className: 'pg-seed-grid' });
      SEED_TYPES.forEach(function (spec) {
        var b = el('button', { type: 'button', className: 'pg-seed-btn' });
        b.appendChild(el('span', { className: 'pg-seed-emoji', 'aria-hidden': 'true' }, spec.emoji));
        b.appendChild(el('span', null, spec.name[state.lang]));
        b.addEventListener('click', function () {
          var pose = getPlayerPose();
          var yr = Number(getGrowthYear()) || 2026;
          var res = addCustomSeed(state, spec.id, pose, yr, state.lang);
          state = res.state;
          persist();
          onCustomSeedsChange(state.customSeeds);
          toyAudio.playDiscovery();
          var msg = tr('seedPlantedMsg', { name: spec.emoji + ' ' + spec.name[state.lang] });
          mayaMsg.textContent = msg;
          clearNode(mayaActions);
          var growBtn = el('button', { type: 'button', className: 'pg-btn-mini' }, '🌳 ' + tr('seeIn2035'));
          growBtn.addEventListener('click', function () {
            setGrowthYear(2035);
            syncStaticLabels();
            toyAudio.playFanfare();
            mayaBubble.hidden = true;
          });
          mayaActions.appendChild(growBtn);
          mayaBubble.hidden = false;
          if (mayaTimer) window.clearTimeout(mayaTimer);
          mayaTimer = window.setTimeout(function () { mayaBubble.hidden = true; }, 8500);
          announce(msg);
          closeModal();
        });
        seedGrid.appendChild(b);
      });
      modalCard.appendChild(seedGrid);

      var list = state.customSeeds || [];
      modalCard.appendChild(el('div', { className: 'pg-poke-top' }, tr('plantedListLabel', { count: list.length })));
      var wrap = el('div', { className: 'pg-planted-list' });
      if (!list.length) {
        wrap.appendChild(el('div', { className: 'small text-white-50' }, tr('noSeedsYet')));
      } else {
        list.forEach(function (sd) {
          var row = el('div', { className: 'pg-planted-row' });
          row.appendChild(el('span', null, sd.label + ' · ' + sd.plantedYear));
          var rm = el('button', { type: 'button', className: 'pg-secondary-btn py-0 px-2' }, tr('removeSeed'));
          rm.addEventListener('click', function () {
            state = removeCustomSeed(state, sd.id);
            persist();
            onCustomSeedsChange(state.customSeeds);
            openPlantModal();
          });
          row.appendChild(rm);
          wrap.appendChild(row);
        });
      }
      modalCard.appendChild(wrap);

      var closeCta = el('button', { type: 'button', className: 'pg-primary-cta' }, tr('awesomeBtn'));
      closeCta.addEventListener('click', closeModal);
      modalCard.appendChild(closeCta);
    }

    function openTimelineModal() {
      openModal('timeline', true);
      var currentYear = Number(getGrowthYear()) || 2026;
      modalCard.appendChild(makeModalHeader('🎒 ' + tr('menuTitle'), true));
      modalCard.appendChild(makeHubTabs('timeline'));
      modalCard.appendChild(el('p', { className: 'pg-welcome-copy' }, tr('timelineSubtitle')));

      var storyBox = el('div', { className: 'pg-fact-box' }, '');
      var slider = el('input', {
        type: 'range',
        className: 'pg-timeline-slider',
        min: '2020',
        max: '2035',
        step: '1',
        value: String(Math.min(2035, Math.max(2020, currentYear))),
        'aria-label': tr('timelineYearLabel')
      });
      var yearReadout = el('div', { className: 'pg-poke-top' }, '');
      var milestoneBtns = [];

      function updateStoryUI(yr) {
        var ms = getTimelineMilestone(yr);
        yearReadout.textContent = ms.emoji + ' ' + yr + ' — ' + ms.title[state.lang];
        storyBox.textContent = ms.story[state.lang];
        milestoneBtns.forEach(function (item) {
          item.btn.setAttribute('aria-pressed', String(item.year === ms.year));
        });
      }

      slider.addEventListener('input', function () {
        var yr = Number(slider.value) || 2026;
        setGrowthYear(yr);
        updateStoryUI(yr);
      });

      var grid = el('div', { className: 'pg-timeline-milestones' });
      TIMELINE_MILESTONES.forEach(function (ms) {
        var b = el('button', { type: 'button', className: 'pg-milestone-btn', 'aria-pressed': 'false' });
        b.appendChild(el('span', { className: 'pg-milestone-year' }, ms.emoji + ' ' + ms.year));
        b.appendChild(el('span', null, ms.title[state.lang]));
        b.addEventListener('click', function () {
          slider.value = String(ms.year);
          setGrowthYear(ms.year);
          updateStoryUI(ms.year);
          toyAudio.playMorph(420 + (ms.year - 2020) * 28);
        });
        grid.appendChild(b);
        milestoneBtns.push({ year: ms.year, btn: b });
      });

      modalCard.appendChild(yearReadout);
      modalCard.appendChild(slider);
      modalCard.appendChild(storyBox);
      modalCard.appendChild(grid);

      var doneBtn = el('button', { type: 'button', className: 'pg-primary-cta' }, tr('awesomeBtn'));
      doneBtn.addEventListener('click', closeModal);
      modalCard.appendChild(doneBtn);

      updateStoryUI(currentYear);
    }

    var lastDrumStrikeMs = {};

    function ensureSoundActiveForInstrument() {
      if (!state.soundEnabled) {
        state = Object.assign({}, state, { soundEnabled: true });
        toyAudio.setEnabled(true);
        persist();
        btnSound.setAttribute('aria-pressed', 'true');
        btnSound.setAttribute('aria-label', tr('soundOn'));
        btnSound.setAttribute('title', tr('soundOn'));
        soundIcon.textContent = '🔊';
      }
    }

    function strikeDrumBar(idx, barEl, skipAudio) {
      ensureSoundActiveForInstrument();
      if (!skipAudio) {
        toyAudio.playDrumNote(idx, 0);
      }
      if (barEl) {
        barEl.classList.add('is-struck');
        window.setTimeout(function () { barEl.classList.remove('is-struck'); }, 180);
      }
    }

    function openDrumModal() {
      openModal('drum', true);
      modalCard.appendChild(makeModalHeader('🎒 ' + tr('menuTitle'), true));
      modalCard.appendChild(makeHubTabs('drum'));
      modalCard.appendChild(el('p', { className: 'pg-welcome-copy' }, tr('drumSubtitle')));

      var barsWrap = el('div', { className: 'pg-drum-bars', role: 'group', 'aria-label': tr('drumTitle') });
      var barEls = [];
      DRUM_NOTES.forEach(function (note, idx) {
        var bar = el('button', {
          type: 'button',
          className: 'pg-drum-bar',
          'aria-label': note.label + ' (' + note.key + ')'
        });
        bar.appendChild(el('span', { className: 'pg-drum-note' }, note.label));
        bar.appendChild(el('span', { className: 'pg-drum-key' }, '[' + note.key + ']'));
        function triggerBar() {
          var nowMs = Date.now();
          if (lastDrumStrikeMs[idx] && nowMs - lastDrumStrikeMs[idx] < 90) return;
          lastDrumStrikeMs[idx] = nowMs;
          strikeDrumBar(idx, bar, false);
        }
        bar.addEventListener('pointerdown', triggerBar);
        bar.addEventListener('click', triggerBar);
        bar.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            triggerBar();
          }
        });
        barsWrap.appendChild(bar);
        barEls.push(bar);
      });
      modalCard.appendChild(barsWrap);

      var melodyBtn = el('button', { type: 'button', className: 'pg-primary-cta' }, '🎵 ' + tr('drumMelodyBtn'));
      melodyBtn.addEventListener('click', function () {
        ensureSoundActiveForInstrument();
        var pattern = [0, 2, 3, 4, 5, 4, 2, 0];
        var stepSec = 0.24;
        // Schedule all audio notes synchronously on AudioContext.currentTime inside the click gesture!
        if (typeof toyAudio.playDrumMelody === 'function') {
          toyAudio.playDrumMelody(pattern, stepSec);
        } else {
          pattern.forEach(function (noteIdx, step) { toyAudio.playDrumNote(noteIdx, step * stepSec); });
        }
        pattern.forEach(function (noteIdx, step) {
          window.setTimeout(function () {
            if (activeModal === 'drum' && barEls[noteIdx]) {
              barEls[noteIdx].classList.add('is-struck');
              window.setTimeout(function () { barEls[noteIdx].classList.remove('is-struck'); }, 180);
            }
          }, step * stepSec * 1000);
        });
      });
      modalCard.appendChild(melodyBtn);
    }

    function focusStickerInWorld(sticker, customDistM) {
      var v = getViewer();
      if (!v || typeof v.focusWorldPoint !== 'function') return;
      var coords = getCoords(sticker, getLivePositions());
      var rec = findBioRecord(sticker.csvId);
      v.focusWorldPoint(coords.x, coords.z, 10, {
        syncBothModes: true,
        standDistanceM: Number(customDistM) || 3.4,
        observation: rec || undefined
      });
      updateProximityAndQuest();
    }

    function pickMayaRideDestination() {
      var curC = getCreature(state.creatureId);
      if (curC.canPollinate) {
        var nextFl = POLLINATION_FLOWERS[flowerHopIdx % POLLINATION_FLOWERS.length];
        flowerHopIdx += 1;
        return { x: nextFl.x, z: nextFl.z, label: nextFl.emoji + ' ' + nextFl.name[state.lang] };
      }
      if (currentQuest && currentQuest.sticker && !currentQuest.needsTimeFlip) {
        return {
          x: currentQuest.x,
          z: currentQuest.z,
          label: currentQuest.sticker.emoji + ' ' + currentQuest.sticker.title[state.lang]
        };
      }
      var unfoundM = MOSAIC_HUNT.find(function (m) {
        return (state.mosaicFoundIds || []).indexOf(m.id) === -1;
      });
      if (unfoundM) {
        return { x: unfoundM.x, z: unfoundM.z, label: unfoundM.emoji + ' ' + unfoundM.name[state.lang] };
      }
      var fallbackFl = POLLINATION_FLOWERS[flowerHopIdx % POLLINATION_FLOWERS.length];
      flowerHopIdx += 1;
      return { x: fallbackFl.x, z: fallbackFl.z, label: fallbackFl.emoji + ' ' + fallbackFl.name[state.lang] };
    }

    function startMayaHeadRide() {
      var v = getViewer();
      if (!v || typeof v.startMayaRide !== 'function') return;
      var dest = pickMayaRideDestination();
      rideDestLabel = dest.label;
      rideArrivedAnnounced = false;
      mayaBubble.hidden = true;
      toyAudio.playMayaYip();
      trackEvent('maya_ride_start', { creature_id: state.creatureId, destination: dest.label });
      v.startMayaRide(dest.x, dest.z);
      updateProximityAndQuest();
      announce(tr('rideBanner', { name: dest.label }));
    }

    function stopMayaHeadRide() {
      var v = getViewer();
      if (v && typeof v.stopMayaRide === 'function') v.stopMayaRide();
      mayaEars.hidden = true;
      rideBanner.hidden = true;
      rideArrivedAnnounced = false;
      updateProximityAndQuest();
    }

    function showMayaHint(playBark, forcedSticker) {
      if (playBark) {
        toyAudio.playMayaYip();
        var vSummon = getViewer();
        if (vSummon && typeof vSummon.summonMaya === 'function') vSummon.summonMaya();
      }
      clearNode(mayaActions);
      mayaNameEl.textContent = tr('mayaTitle');
      mayaBubble.hidden = false;

      var mayaSticker = STICKERS.find(function (s) { return s.id === 'maya'; });
      var livePos = getLivePositions();
      var pose = getPlayerPose();
      var vMaya = getViewer();
      var liveMaya = vMaya && typeof vMaya.getMayaWorldPose === 'function' ? vMaya.getMayaWorldPose() : null;
      var mayaCoords = (liveMaya && liveMaya.found)
        ? { x: liveMaya.x, z: liveMaya.z }
        : (mayaSticker ? getCoords(mayaSticker, livePos) : { x: 76.15, z: 10.65 });
      var mayaGuide = computeCompassGuidance(pose, mayaCoords);
      if (mayaGuide) {
        mayaDirPill.hidden = false;
        if (mayaGuide.distanceM <= 4) {
          mayaArrow.textContent = '🐾';
          mayaArrow.style.transform = 'none';
          mayaDirText.textContent = tr('mayaRightHere');
        } else {
          mayaArrow.textContent = '↑';
          mayaArrow.style.transform = 'rotate(' + Math.round(mayaGuide.relDeg) + 'deg)';
          mayaDirText.textContent = tr('mayaDirLabel', {
            dist: mayaGuide.distanceM,
            dir: describeDirection(mayaGuide.relDeg, state.lang)
          });
        }
      } else {
        mayaDirPill.hidden = true;
      }

      if (currentNearby && !forcedSticker) {
        mayaMsg.textContent = tr('mayaFoundNear', { name: currentNearby.sticker.title[state.lang] });
        var snapNow = el('button', { type: 'button', className: 'pg-btn-mini' }, '🃏 ' + tr('snapBtn'));
        snapNow.addEventListener('click', function () { collectNearby(); });
        mayaActions.appendChild(snapNow);
      } else {
        var target = forcedSticker || (currentQuest && currentQuest.sticker);
        if (!target) {
          mayaMsg.textContent = tr('mayaAllDone');
          var antBtn = el('button', { type: 'button', className: 'pg-btn-mini' }, '🐜 ' + tr('giantKaleBtn'));
          antBtn.addEventListener('click', function () {
            var kale = STICKERS.find(function (s) { return s.id === 'giant-kale'; });
            applyCreature('ant', false);
            if (kale) focusStickerInWorld(kale, 1.8);
            mayaBubble.hidden = true;
          });
          mayaActions.appendChild(antBtn);
        } else if (!isStickerActiveNow(target, getSunHour())) {
          var needNight = target.timeWindow === 'night';
          mayaMsg.textContent = tr(needNight ? 'mayaGuideNight' : 'mayaGuideWakeDay', { name: target.title[state.lang] });
          var flipBtn = el('button', { type: 'button', className: 'pg-btn-mini' + (needNight ? ' is-night-jump' : '') },
            (needNight ? '🌙 ' : '☀️ ') + tr(needNight ? 'switchNightHint' : 'switchDayHint'));
          flipBtn.addEventListener('click', function () {
            setSunHour(needNight ? DEFAULT_NIGHT_HOUR : DEFAULT_DAY_HOUR);
            syncStaticLabels();
            showMayaHint(false, target);
          });
          mayaActions.appendChild(flipBtn);
        } else {
          var guidance = computeCompassGuidance(pose, getCoords(target, livePos));
          var distVal = guidance ? guidance.distanceM : '?';
          mayaMsg.textContent = mayaGuide && mayaGuide.distanceM > 4
            ? tr('mayaInviteTarget', { name: target.title[state.lang], dist: distVal })
            : tr('mayaGuideDay', { name: target.title[state.lang], dist: distVal });
          if (mayaSticker && mayaGuide && mayaGuide.distanceM > 4) {
            var findMayaBtn = el('button', { type: 'button', className: 'pg-btn-mini' }, '🐕 ' + tr('findMayaBtn'));
            findMayaBtn.addEventListener('click', function () {
              focusStickerInWorld(mayaSticker, 2.2);
              showMayaHint(true, target);
            });
            mayaActions.appendChild(findMayaBtn);
          }
          var warpBtn = el('button', { type: 'button', className: 'pg-btn-mini' },
            '✨ ' + tr('goWithMaya', { name: target.title[state.lang] }));
          warpBtn.addEventListener('click', function () {
            focusStickerInWorld(target);
            mayaBubble.hidden = true;
          });
          mayaActions.appendChild(warpBtn);
        }
      }

      // Always offer hitching a joyful ride right on Maya's head!
      var rideHeadBtn = el('button', { type: 'button', className: 'pg-btn-mini is-ride' },
        '🐕 ' + tr('rideMayaBtn'));
      rideHeadBtn.addEventListener('click', function () {
        startMayaHeadRide();
      });
      mayaActions.appendChild(rideHeadBtn);

      if (BioEdu) {
        var guideBtnMini = el('button', { type: 'button', className: 'pg-btn-mini' }, '🔍 ' + tr('guideTab'));
        guideBtnMini.addEventListener('click', function () {
          mayaBubble.hidden = true;
          openGuideModal('all');
        });
        mayaActions.appendChild(guideBtnMini);

        var tipObj = BioEdu.pickMayaTip(isNightHour(getSunHour()), mayaTipCounter);
        mayaTipCounter += 1;
        mayaMsg.textContent = mayaMsg.textContent + '\n💡 ' + tipObj[state.lang];
      }

      if (mayaTimer) window.clearTimeout(mayaTimer);
      mayaTimer = window.setTimeout(function () { mayaBubble.hidden = true; }, 22000);
      announce(mayaMsg.textContent + (mayaDirPill.hidden ? '' : ' ' + mayaDirText.textContent));
    }

    function showShortMayaToast(msg) {
      mayaNameEl.textContent = tr('mayaTitle');
      mayaMsg.textContent = msg;
      mayaDirPill.hidden = true;
      clearNode(mayaActions);
      mayaBubble.hidden = false;
      if (mayaTimer) window.clearTimeout(mayaTimer);
      mayaTimer = window.setTimeout(function () { mayaBubble.hidden = true; }, 5200);
      announce(msg);
    }

    function collectNearby() {
      var v = getViewer();
      var rideSt = v && typeof v.getMayaRideState === 'function' ? v.getMayaRideState() : null;
      if (rideSt && rideSt.active) {
        stopMayaHeadRide();
        return true;
      }
      if (activeFlower) {
        ensureSoundActiveForInstrument();
        if (carryingPollen && carryingPollen.id !== activeFlower.id) {
          var fromName = carryingPollen.name[state.lang];
          var toName = activeFlower.name[state.lang];
          state = awardStars(Object.assign({}, state, { pollinations: (state.pollinations || 0) + 1 }), 2);
          carryingPollen = { id: activeFlower.id, name: activeFlower.name };
          persist();
          trackEvent('flower_pollinate', { from_id: fromName, to_id: activeFlower.id, total: state.pollinations });
          toyAudio.playFanfare();
          var pTip = (BioEdu && BioEdu.POLLINATION_TIPS && BioEdu.POLLINATION_TIPS.length)
            ? ' 💡 ' + BioEdu.POLLINATION_TIPS[pollTipCounter % BioEdu.POLLINATION_TIPS.length][state.lang]
            : '';
          pollTipCounter += 1;
          showShortMayaToast('🌸 ' + tr('pollinatedMsg', { from: fromName, to: toName, count: state.pollinations }) + ' (+2 ★)' + pTip);
        } else {
          carryingPollen = { id: activeFlower.id, name: activeFlower.name };
          toyAudio.playDiscovery();
          showShortMayaToast('🐝 ' + tr('pollenCollectedMsg', { name: activeFlower.name[state.lang] }));
        }
        updateProximityAndQuest();
        return true;
      }
      if (activeMosaic) {
        var mList = Array.isArray(state.mosaicFoundIds) ? state.mosaicFoundIds.slice() : [];
        var isNewMosaic = mList.indexOf(activeMosaic.id) === -1;
        if (isNewMosaic) {
          mList.push(activeMosaic.id);
          state = awardStars(Object.assign({}, state, { mosaicFoundIds: mList }), 2);
          trackEvent('mosaic_found', { motif_id: activeMosaic.id, total: mList.length });
        }
        persist();
        ensureSoundActiveForInstrument();
        var mEco = (BioEdu && BioEdu.MOSAIC_ECO_FACTS && BioEdu.MOSAIC_ECO_FACTS[activeMosaic.id])
          ? ' 💡 ' + BioEdu.MOSAIC_ECO_FACTS[activeMosaic.id][state.lang]
          : '';
        if (mList.length === MOSAIC_HUNT.length) {
          toyAudio.playFanfare();
          showShortMayaToast('🏆 ' + tr('mosaicAllDone') + (isNewMosaic ? ' (+2 ★)' : '') + mEco);
        } else {
          toyAudio.playDiscovery();
          showShortMayaToast(activeMosaic.emoji + ' ' + tr('mosaicFoundMsg', {
            name: activeMosaic.name[state.lang],
            found: mList.length,
            total: MOSAIC_HUNT.length
          }) + (isNewMosaic ? ' (+2 ★)' : '') + mEco);
        }
        updateProximityAndQuest();
        return true;
      }
      if (!currentNearby && lastActiveBioGuide) {
        openBioFactModal(lastActiveBioGuide);
        return true;
      }
      if (!currentNearby && activeBerry) {
        berryNibbles += 1;
        if (berryNibbles === 1) {
          state = awardStars(state, 1);
          persist();
        }
        ensureSoundActiveForInstrument();
        toyAudio.playDiscovery();
        var bFact = (BioEdu && BioEdu.BERRY_FACTS && BioEdu.BERRY_FACTS.length)
          ? ' 💡 ' + BioEdu.BERRY_FACTS[berryFactCounter % BioEdu.BERRY_FACTS.length][state.lang]
          : '';
        berryFactCounter += 1;
        showShortMayaToast(tr('berryNibbleMsg', { count: berryNibbles }) + (berryNibbles === 1 ? ' (+1 ★)' : '') + bFact);
        return true;
      }
      if (!currentNearby) return false;
      var sticker = currentNearby.sticker;
      var req = checkCardRequirement(sticker, state, getSunHour());
      if (!req.ok) {
        showShortMayaToast(req.reason + ' — ' + sticker.hint[state.lang]);
        return false;
      }
      var res = unlockSticker(state, sticker.id);
      state = res.isNew ? awardStars(res.state, 3) : res.state;
      persist();
      if (res.isNew) trackEvent('card_collect', { card_id: sticker.id, rarity: sticker.rarity || 1, total_found: state.foundIds.length });
      if (state.foundIds.length === STICKERS.length && res.isNew) toyAudio.playFanfare();
      else toyAudio.playDiscovery();
      openRevealModal(sticker, res.isNew);
      announce(tr(res.isNew ? 'newSticker' : 'alreadyFound') + ' ' + sticker.title[state.lang]);
      return true;
    }

    function toggleDayNight() {
      var hr = getSunHour();
      var sunsetHr = Number(getSunsetHour()) || 19.45;
      var atSunset = isSunsetHour(hr, sunsetHr);
      var atNight = isNightHour(hr) && !atSunset;
      if (atSunset) {
        // Sunset -> Night
        setSunHour(DEFAULT_NIGHT_HOUR);
        lastAutoPhase = 'night';
        autoClockBaseMs = AUTO_DAY_MS + AUTO_SUNSET_MS;
        sessionStartMs = sessionStartMs ? Date.now() : 0;
        trackEvent('time_cycle', { phase: 'night', trigger: 'manual' });
        syncStaticLabels();
      } else if (atNight) {
        // Night -> Day
        setSunHour(DEFAULT_DAY_HOUR);
        lastAutoPhase = 'day';
        autoClockBaseMs = 0;
        sessionStartMs = sessionStartMs ? Date.now() : 0;
        trackEvent('time_cycle', { phase: 'day', trigger: 'manual' });
        syncStaticLabels();
      } else {
        // Day -> Sunset (never auto-unlocks photo; invites flying up as Butterfly!)
        lastAutoPhase = 'sunset';
        autoClockBaseMs = AUTO_DAY_MS;
        sessionStartMs = sessionStartMs ? Date.now() : 0;
        trackEvent('time_cycle', { phase: 'sunset', trigger: 'manual' });
        launchSunsetChallenge();
      }
    }

    function cycleCreature() {
      var idx = CREATURES.findIndex(function (c) { return c.id === state.creatureId; });
      var next = CREATURES[(idx + 1) % CREATURES.length];
      applyCreature(next.id, true);
    }

    var lastClockTickMs = 0;

    function start(requestedStage) {
      if (active) return;
      active = true;
      panelEl.classList.add('is-game-mode');
      root.hidden = false;
      if (toggleBtn) toggleBtn.setAttribute('aria-pressed', 'true');
      enterWalkMode();
      onCompanionCrittersChange(true);
      onCustomSeedsChange(state.customSeeds || []);
      onTileDomeStageChange(state.tileDomeRoofStage || 0);
      sessionStartMs = Date.now();
      lastClockTickMs = sessionStartMs;
      autoClockBaseMs = 0;
      lastAutoPhase = isSunsetHour(getSunHour(), getSunsetHour()) ? 'sunset' : (isNightHour(getSunHour()) ? 'night' : 'day');
      lastHeartbeatSec = 0;
      sunsetAutoPrompted = false;
      var vStart = getViewer();
      if (vStart && typeof vStart.setThirdPersonMode === 'function') vStart.setThirdPersonMode(Boolean(state.thirdPerson));
      trackEvent('game_start', { lang: state.lang, returning: Boolean(state.seenWelcome) });
      applyCreature(state.seenWelcome ? state.creatureId : 'ghost', false);
      if (pollTimer) window.clearInterval(pollTimer);
      pollTimer = window.setInterval(updateProximityAndQuest, 280);
      announce(tr('gameStartedStatus'));
      var urlStage = String(requestedStage || config.initialStage || '');
      if (!urlStage) {
        try { urlStage = new URLSearchParams(window.location.search).get('stage') || ''; } catch (_) {}
      }
      if (urlStage && STAGE_LINKS.some(function (x) { return x.id === urlStage; })) {
        var tries = 0;
        var tryJump = function () {
          if (getViewer()) {
            applyStageJump(urlStage);
          } else if (tries < 15) {
            tries += 1;
            window.setTimeout(tryJump, 250);
          }
        };
        tryJump();
      } else {
        openWelcomeModal();
      }
    }

    function stop() {
      if (!active) return;
      active = false;
      if (sessionStartMs > 0) {
        trackEvent('game_exit', {
          session_sec: Math.floor((Date.now() - sessionStartMs) / 1000),
          cards_found: state.foundIds.length,
          stars: state.natureStars || 0,
          pollinations: state.pollinations || 0,
          mosaics_found: (state.mosaicFoundIds || []).length
        });
        sessionStartMs = 0;
      }
      closeModal();
      closeBuildPanel();
      if (pollTimer) { window.clearInterval(pollTimer); pollTimer = 0; }
      if (mayaTimer) { window.clearTimeout(mayaTimer); mayaTimer = 0; }
      mayaBubble.hidden = true;
      mayaEars.hidden = true;
      rideBanner.hidden = true;
      rideArrivedAnnounced = false;
      discoverPrompt.hidden = true;
      root.hidden = true;
      panelEl.classList.remove('is-game-mode');
      if (toggleBtn) toggleBtn.setAttribute('aria-pressed', 'false');
      var viewer = getViewer();
      if (viewer && typeof viewer.setCreatureProfile === 'function') viewer.setCreatureProfile(null);
      onCompanionCrittersChange(false);
      exitWalkMode();
      announce(tr('gameExitedStatus'));
    }

    function toggle() {
      if (active) stop();
      else start();
    }

    btnExit.addEventListener('click', stop);
    btnMenu.addEventListener('click', function () {
      if (activeModal === 'album' || activeModal === 'guide' || activeModal === 'photos' || activeModal === 'help' || activeModal === 'biofact' || activeModal === 'plant' || activeModal === 'build-tab' || activeModal === 'timeline' || activeModal === 'drum') {
        closeModal();
      } else {
        openAlbumModal();
      }
    });
    btnTime.addEventListener('click', toggleDayNight);
    btnSound.addEventListener('click', function () {
      state = Object.assign({}, state, { soundEnabled: !state.soundEnabled });
      toyAudio.setEnabled(state.soundEnabled);
      persist();
      syncStaticLabels();
    });
    btnLang.addEventListener('click', toggleLanguage);
    function performJump() {
      var v = getViewer();
      if (!v || typeof v.jump !== 'function') return;
      if (v.jump()) {
        toyAudio.playJump(getCreature(state.creatureId).soundPitch);
      }
    }

    function setVertHold(dir) {
      var v = getViewer();
      if (v && typeof v.setVerticalInput === 'function') v.setVerticalInput(dir);
    }

    discoverBtn.addEventListener('click', collectNearby);
    btnJump.addEventListener('pointerdown', function () {
      var c = getCreature(state.creatureId);
      if (c.canFly) setVertHold(1);
      else performJump();
    });
    btnJump.addEventListener('pointerup', function () { setVertHold(0); });
    btnJump.addEventListener('pointercancel', function () { setVertHold(0); });
    btnJump.addEventListener('pointerleave', function () { setVertHold(0); });
    btnJump.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); performJump(); }
    });
    btnDown.addEventListener('pointerdown', function () { setVertHold(-1); });
    btnDown.addEventListener('pointerup', function () { setVertHold(0); });
    btnDown.addEventListener('pointercancel', function () { setVertHold(0); });
    btnDown.addEventListener('pointerleave', function () { setVertHold(0); });
    btnMaya.addEventListener('click', function () { showMayaHint(true); });
    modalBackdrop.addEventListener('click', function (ev) {
      if (ev.target === modalBackdrop) closeModal();
    });

    // Capture-phase keyboard shortcuts while Paradise Explorer is active
    document.addEventListener('keydown', function (ev) {
      if (!active) return;
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (ev.key === 'Escape') {
        // Esc only dismisses open popups/menus — never exits fullscreen or the game!
        ev.preventDefault();
        ev.stopPropagation();
        if (activeModal) closeModal();
        else if (buildOpen) closeBuildPanel();
        return;
      }
      if (activeModal === 'drum' && /^[1-6]$/.test(ev.key)) {
        ev.preventDefault();
        ev.stopPropagation();
        var idx = Number(ev.key) - 1;
        var bars = modalCard.querySelectorAll('.pg-drum-bar');
        strikeDrumBar(idx, bars[idx]);
        return;
      }
      if (activeModal) {
        if (String(ev.key || '').toLowerCase() === 'e' &&
          (activeModal === 'reveal' || activeModal === 'biofact' || activeModal === 'sunset')) {
          ev.preventDefault();
          ev.stopPropagation();
          closeModal();
        }
        return;
      }

      var lower = String(ev.key || '').toLowerCase();
      if (lower === 'f') {
        ev.preventDefault(); ev.stopPropagation();
        showMayaHint(true);
      } else if (lower === 'b') {
        ev.preventDefault(); ev.stopPropagation();
        toggleOptics();
      } else if (lower === 'p' && opticsMode) {
        ev.preventDefault(); ev.stopPropagation();
        captureObservationPhoto();
      } else if (lower === 'c') {
        ev.preventDefault(); ev.stopPropagation();
        cycleCreature();
      } else if (lower === 't') {
        ev.preventDefault(); ev.stopPropagation();
        openTimelineModal();
      } else if (lower === 'p') {
        ev.preventDefault(); ev.stopPropagation();
        openPlantModal();
      } else if (lower === 'v') {
        ev.preventDefault(); ev.stopPropagation();
        toggleDioramaView();
      } else if (lower === 'n') {
        ev.preventDefault(); ev.stopPropagation();
        toggleDayNight();
      } else if (lower === 'o') {
        ev.preventDefault(); ev.stopPropagation();
        toggleThirdPerson();
      } else if (ev.key === ' ') {
        ev.preventDefault(); ev.stopPropagation();
        var curC = getCreature(state.creatureId);
        if (curC.canFly) setVertHold(1);
        else performJump();
      } else if (ev.key === 'Shift') {
        var curCs = getCreature(state.creatureId);
        if (curCs.canFly || curCs.canClimb) setVertHold(-1);
      } else if (lower === 'e') {
        if (!mayaBubble.hidden) {
          ev.preventDefault(); ev.stopPropagation();
          mayaBubble.hidden = true;
          updateProximityAndQuest();
          return;
        }
        var vNow = getViewer();
        var ridingNow = vNow && typeof vNow.getMayaRideState === 'function' && vNow.getMayaRideState().active;
        if (ridingNow || currentNearby || activeBerry || activeMosaic || activeFlower || lastActiveBioGuide) {
          ev.preventDefault(); ev.stopPropagation();
          collectNearby();
        }
      }
    }, true);

    document.addEventListener('keyup', function (ev) {
      if (!active) return;
      if (ev.key === ' ' || ev.key === 'Shift') setVertHold(0);
    }, true);

    if (toggleBtn) toggleBtn.addEventListener('click', toggle);

    return {
      start: start,
      stop: stop,
      toggle: toggle,
      morphTo: function (id) { applyCreature(id, false); },
      isActive: function () { return active; },
      sync: syncStaticLabels,
      getState: function () { return Object.assign({}, state); }
    };
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    DISCOVERY_RADIUS_M: DISCOVERY_RADIUS_M,
    I18N: I18N,
    CREATURES: CREATURES,
    SEED_TYPES: SEED_TYPES,
    TILE_DOME_STAGES: TILE_DOME_STAGES,
    SUNSET_PHOTO_URL: SUNSET_PHOTO_URL,
    SUNSET_ALTITUDE_M: SUNSET_ALTITUDE_M,
    SUNSET_FLYERS: SUNSET_FLYERS,
    AUTO_DAY_MS: AUTO_DAY_MS,
    AUTO_SUNSET_MS: AUTO_SUNSET_MS,
    GAME_MINUTES_PER_10_SEC: GAME_MINUTES_PER_10_SEC,
    HOURS_PER_REAL_SEC: HOURS_PER_REAL_SEC,
    STAGE_LINKS: STAGE_LINKS,
    ACHIEVEMENTS: ACHIEVEMENTS,
    advanceClockHour: advanceClockHour,
    formatGameClock: formatGameClock,
    getCreatureLockReason: getCreatureLockReason,
    checkCardRequirement: checkCardRequirement,
    computeUnlockedAchievements: computeUnlockedAchievements,
    isWinterStarsUnlocked: isWinterStarsUnlocked,
    computeAutoSunHour: computeAutoSunHour,
    trackEvent: trackEvent,
    MOSAIC_HUNT: MOSAIC_HUNT,
    POLLINATION_FLOWERS: POLLINATION_FLOWERS,
    TIMELINE_MILESTONES: TIMELINE_MILESTONES,
    STICKERS: STICKERS,
    DRUM_NOTES: DRUM_NOTES,
    t: t,
    getCreature: getCreature,
    getTimelineMilestone: getTimelineMilestone,
    getRarityLabel: getRarityLabel,
    computeSeedSpot: computeSeedSpot,
    addCustomSeed: addCustomSeed,
    removeCustomSeed: removeCustomSeed,
    setTileDomeRoofStage: setTileDomeRoofStage,
    isNightHour: isNightHour,
    isSunsetHour: isSunsetHour,
    canUnlockSunsetPhoto: canUnlockSunsetPhoto,
    isStickerActiveNow: isStickerActiveNow,
    findNearbyStickers: findNearbyStickers,
    computeCompassGuidance: computeCompassGuidance,
    describeDirection: describeDirection,
    computeNextQuest: computeNextQuest,
    createInitialState: createInitialState,
    loadGameState: loadGameState,
    saveGameState: saveGameState,
    unlockSticker: unlockSticker,
    awardStars: awardStars,
    markBioStudied: markBioStudied,
    markQuizSolved: markQuizSolved,
    setLang: setLang,
    setCreatureState: setCreatureState,
    resetProgress: resetProgress,
    createToyAudio: createToyAudio,
    mount: mount
  };
});
