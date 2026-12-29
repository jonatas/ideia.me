/* Paradise Explorer (paradise-explorer)
 * Couch-friendly bilingual (EN/PT) nature discovery & organism shapeshifting game for /lote/.
 * Start as a gentle Ghost, morph into Maya, an Ant among giant kale, a Caterpillar, Butterfly,
 * Toad, or Toucan — camera height, speed, zoom, and near clipping adapt to every organism!
 * Zero backend, zero dependencies, 100% offline-first (localStorage + Web Audio API).
 * Compatible with both browser (window.LoteGame) and Node.js testing (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./lote-bio-edu.js'), require('./lote-motion.js'), require('./weaving-patterns.js'));
  } else {
    root.LoteGame = factory(root.LoteBioEdu || null, root.LoteMotion || null, root.WeavingPatterns || null);
  }
})(typeof self !== 'undefined' ? self : this, function (BioEdu, MotionLib, WeavingLib) {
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
      topoPath: '🧱 Path',
      topoDeck: '🪵 Deck',
      topoStairs: '🪜 Ramp/Stairs',
      topoSlope: '⛰️ Slope',
      topoWater: '🌊 Water',
      topoGrass: '🌿 Grass',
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
      sunsetCardOpenBtn: 'View Fullscreen HD Photo',
      sunsetFullscreenBtn: 'Fullscreen HD · Zoom & Explore',
      sunsetZoomHint: 'Scroll or pinch to zoom (up to 6×) · Drag or use arrows to navigate the original HD photo · Double-click to zoom',
      sunsetZoomFit: 'Fit',
      sunsetZoom1to1: '2.5× Detail',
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
      mandalaTab: 'Mandalas',
      mandalaTitle: 'Mandala Drawer Synth',
      mandalaSubtitle: 'Pick a real Paraíso mandala! Tap colored petals to play pentatonic tones, spin the spiral, or hop across color islands!',
      mandalaSpinBtn: 'Spin & Play Spiral',
      mandalaStopBtn: 'Stop',
      mandalaIslandBtn: 'Island Jump Game',
      mandalaIslandPrompt: 'Hop to island: {color}',
      mandalaIslandWin: 'Harmony complete! Score: {score}',
      mandala3dBtn: 'Mandala 3D',
      mandala3dTitle: 'Mandala 3D Arena',
      mandala3dSurvival: 'Sound Wave · Survival',
      mandala3dTrail: 'Color Trail · Combo',
      mandala3dAuto: 'Auto-Switch',
      mandala3dModeSurvival: 'Survival',
      mandala3dModeTrail: 'Trail',
      mandala3dRound: 'Round {n}',
      mandala3dScore: '{score} pts',
      mandala3dBest: 'Best {best}',
      mandala3dCombo: 'x{combo}',
      mandala3dJumpHint: 'Jump [Space] over the sweeping wave!',
      mandala3dTrailHint: 'Step on the glowing {color} petal! ({done}/{goal})',
      mandala3dNextTrail: 'Wave cleared! Switching to Color Trail!',
      mandala3dNextSurvival: 'Trail complete! Faster Sound Wave!',
      mandala3dHit: 'Hit by the wave! Jump on the beat!',
      mandala3dDodge: 'Clean jump! +{pts}',
      mandala3dPetalHit: 'Harmony! +{pts}',
      mandala3dTimeout: 'Too slow! Next glowing petal!',
      mandala3dGameOver: 'Mandala Rest Complete',
      mandala3dRestart: 'Play Again',
      mandala3dExit: 'Exit Arena',
      mandala3dCam3p: '3rd',
      mandala3dCam1p: '1st',
      mandala3dCamDiorama: 'Top',
      mandala3dOpenBtn: 'Play in Fullscreen 3D',
      mandala3dStayInside: 'Step onto the glowing mandala ring!',
      mandala3dNewBest: 'New Record!',
      chillBgmToggleOn: '8-Bit MPB: {style}',
      chillBgmToggleOff: '8-Bit MPB: Off',
      chillBgmCycleLabel: 'Next 8-Bit Brazilian groove',
      chillBgmStyleAuto: 'Auto Phase',
      chillBgmStyleBossa: 'Bossa Sol',
      chillBgmStyleEsquina: 'MPB Crepúsculo',
      chillBgmStyleSamba: 'Samba Astral',
      labyrinthTitle: 'Waimiri Atroari Jamaxi Backpack',
      labyrinthOpenApp: 'Weaving Loom ↗',
      labyrinthWallBtn: 'Jump into Jamaxi Backpack [Space / E]',
      labyrinthHint: 'Ant inside the Jamaxi backpack! Hover the 3D piece or thumb map to trace paths, scroll/drag or [Space] to hover over the whole weave!',
      labyrinthSteps: '{steps} steps',
      labyrinthHoverBtn: 'Hover Piece [Space]',
      labyrinthExpandMapBtn: 'Big Map [M]',
      labyrinthHintBtn: 'Path Hint',
      labyrinthRestart: 'Restart [R]',
      labyrinthExitBtn: 'Exit Bag [Esc]',
      labyrinthNextLevel: 'Next Phase →',
      labyrinthWinPhase: 'Flag reached as an Ant in {steps} steps! (+2 ★) Ready for the next Kinja weave!',
      labyrinthWinAll: 'Ant Master of all 3 Waimiri Atroari Backpack Patterns in {steps} steps! (+3 ★)',
      yogaTab: 'Yoga',
      yogaTitle: 'Bambu & Redes Yoga Stickman',
      yogaSubtitle: 'Follow our projected stickman teacher from beginner to advanced poses! Breathe deeply for 6 seconds each.',
      yogaPrev: 'Prev',
      yogaNext: 'Next',
      yogaAutoPlay: 'Auto Flow',
      yogaStop: 'Pause',
      yogaVisitBambu: 'Go to Bambu & Redes',
      yogaBreathIn: 'Inhale gently…',
      yogaBreathOut: 'Exhale slowly…',
      timelineTitle: 'Life on This Land (2020 → 2035)',
      timelineSubtitle: 'Slide through time to watch every tree grow from the very first sapling planted in Paraíso!',
      timelineYearLabel: 'Year:',
      close: 'Close',
      senseFormat: '{emoji} {name} · Eye {height} · Pace {pace}',
      outfitDockLabel: 'Explorer outfits',
      outfitChangedToast: 'Outfit changed to {name}!',
      gameStartedStatus: 'Paradise Explorer started in Ghost mode. Press C to transform into Maya, Explorer, Ant, or Butterfly.',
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
      topoPath: '🧱 Caminho',
      topoDeck: '🪵 Deck',
      topoStairs: '🪜 Rampa/Degrau',
      topoSlope: '⛰️ Subida',
      topoWater: '🌊 Água',
      topoGrass: '🌿 Grama',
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
      sunsetCardOpenBtn: 'Ver Foto em Tela Cheia HD',
      sunsetFullscreenBtn: 'Tela Cheia HD · Zoom & Navegar',
      sunsetZoomHint: 'Role ou faça pinça p/ dar zoom (até 6×) · Arraste ou use as setas p/ navegar na foto original HD · Duplo clique p/ aproximar',
      sunsetZoomFit: 'Ajustar',
      sunsetZoom1to1: '2.5× Detalhe',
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
      mandalaTab: 'Mandalas',
      mandalaTitle: 'Gaveta das Mandalas',
      mandalaSubtitle: 'Escolha uma mandala real de Paraíso! Toque nas pétalas coloridas para ouvir notas pentatônicas, gire a espiral ou jogue Pulo nas Ilhas!',
      mandalaSpinBtn: 'Girar & Tocar Espiral',
      mandalaStopBtn: 'Parar',
      mandalaIslandBtn: 'Jogo Pulo nas Ilhas',
      mandalaIslandPrompt: 'Pule na ilha: {color}',
      mandalaIslandWin: 'Harmonia completa! Pontos: {score}',
      mandala3dBtn: 'Mandala 3D',
      mandala3dTitle: 'Arena Mandala 3D',
      mandala3dSurvival: 'Onda Sonora · Sobrevivência',
      mandala3dTrail: 'Trilha de Cores · Combo',
      mandala3dAuto: 'Alternar Auto',
      mandala3dModeSurvival: 'Sobrevivência',
      mandala3dModeTrail: 'Trilha',
      mandala3dRound: 'Rodada {n}',
      mandala3dScore: '{score} pts',
      mandala3dBest: 'Recorde {best}',
      mandala3dCombo: 'x{combo}',
      mandala3dJumpHint: 'Pule [Espaço] quando a onda passar!',
      mandala3dTrailHint: 'Pise na pétala {color}! ({done}/{goal})',
      mandala3dNextTrail: 'Onda vencida! Indo para Trilha de Cores!',
      mandala3dNextSurvival: 'Trilha completa! Onda mais rápida!',
      mandala3dHit: 'A onda te pegou! Pule no ritmo!',
      mandala3dDodge: 'Pulo perfeito! +{pts}',
      mandala3dPetalHit: 'Harmonia! +{pts}',
      mandala3dTimeout: 'Acabou o tempo! Próxima pétala!',
      mandala3dGameOver: 'Fim do Desafio da Mandala',
      mandala3dRestart: 'Jogar de Novo',
      mandala3dExit: 'Sair da Arena',
      mandala3dCam3p: '3ª',
      mandala3dCam1p: '1ª',
      mandala3dCamDiorama: 'Topo',
      mandala3dOpenBtn: 'Jogar em 3D (Tela Cheia)',
      mandala3dStayInside: 'Volte para dentro do anel da mandala!',
      mandala3dNewBest: 'Novo Recorde!',
      chillBgmToggleOn: '8-Bit MPB: {style}',
      chillBgmToggleOff: '8-Bit MPB: Mudo',
      chillBgmCycleLabel: 'Próximo ritmo brasileiro 8-Bit',
      chillBgmStyleAuto: 'Auto pelas Fases',
      chillBgmStyleBossa: 'Bossa Sol',
      chillBgmStyleEsquina: 'MPB Crepúsculo',
      chillBgmStyleSamba: 'Samba Astral',
      labyrinthTitle: 'Mochila Jamaxi Waimiri Atroari',
      labyrinthOpenApp: 'Tear Waimiri ↗',
      labyrinthWallBtn: 'Pular na Mochila Jamaxi [Espaço / E]',
      labyrinthHint: 'Formiga na mochila Jamaxi! Passe o mouse na peça 3D ou no mapa para traçar rotas, role/arraste ou [Espaço] para sobrevoar toda a peça!',
      labyrinthSteps: '{steps} passos',
      labyrinthHoverBtn: 'Pairar Peça [Espaço]',
      labyrinthExpandMapBtn: 'Mapa Grande [M]',
      labyrinthHintBtn: 'Dica',
      labyrinthRestart: 'Reiniciar [R]',
      labyrinthExitBtn: 'Sair [Esc]',
      labyrinthNextLevel: 'Próxima Fase →',
      labyrinthWinPhase: 'Bandeira alcançada pela Formiga em {steps} passos! (+2 ★) Próximo grafismo Kinja!',
      labyrinthWinAll: 'Formiga Mestre dos 3 Grafismos da Mochila Waimiri Atroari em {steps} passos! (+3 ★)',
      yogaTab: 'Yoga',
      yogaTitle: 'Yoga Stickman · Bambu & Redes',
      yogaSubtitle: 'Siga o instrutor stickman projetado no lençol do Bambu & Redes! Respire suavemente por 6 segundos em cada postura.',
      yogaPrev: 'Anterior',
      yogaNext: 'Próxima',
      yogaAutoPlay: 'Fluxo Auto',
      yogaStop: 'Pausar',
      yogaVisitBambu: 'Ir ao Bambu & Redes',
      yogaBreathIn: 'Inspire devagar…',
      yogaBreathOut: 'Expire suavemente…',
      timelineTitle: 'Vida nesta Terra (2020 → 2035)',
      timelineSubtitle: 'Deslize o tempo para ver cada árvore crescer desde a primeira muda plantada em Paraíso!',
      timelineYearLabel: 'Ano:',
      close: 'Fechar',
      senseFormat: '{emoji} {name} · Olhos {height} · Ritmo {pace}',
      outfitDockLabel: 'Roupas do Explorador',
      outfitChangedToast: 'Roupa trocada para {name}!',
      gameStartedStatus: 'Explorador de Paraíso iniciado no modo Espírito. Aperte C para virar Maya, Explorador, Formiga ou Borboleta.',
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
      id: 'explorer',
      emoji: '🧒',
      name: { en: 'Explorer', pt: 'Explorador' },
      heightLabel: { en: '94 cm', pt: '94 cm' },
      paceLabel: { en: 'Happy Walk', pt: 'Caminhada' },
      note: {
        en: 'A happy 7-year-old explorer under 1m with a grey bear hoodie and 7 fun sculpted outfits!',
        pt: 'Criança exploradora feliz de 7 anos (< 1 m) com jaqueta cinza, ursinho verde e 7 roupas!'
      },
      eyeHeightM: 0.86,
      speed: 4.4,
      sprintSpeed: 7.4,
      turnSpeed: 1.95,
      fovZoom: 1.0,
      near: 0.08,
      bobAmp: 0.032,
      bobFreq: 7.8,
      hoverFloat: false,
      canFly: false,
      canClimb: false,
      jumpVelocity: 4.7,
      gravity: 11.8,
      soundPitch: 590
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

  var DOME_MOSAIC_RIDDLES = {
    butterfly: { pt: 'Tenho asas laranjas e levo pólen entre as flores do domo!', en: 'Orange wings fluttering pollen across the dome flowers!' },
    mushroom:  { pt: 'Meu chapéu é vermelho com pintinhas e adoro solo úmido!', en: 'Red speckled cap growing in damp living soil!' },
    cactus:    { pt: 'Sou verde, cheio de espinhos e guardo água no calor!', en: 'Green, spiky, and stores water through hot days!' },
    serpent:   { pt: 'Deslizo em curvas verdes e ajudo a equilibrar o jardim!', en: 'Gliding in green curves to balance the garden!' },
    cat:       { pt: 'Tenho bigodes, pelo ruivo e observo tudo de cima!', en: 'Whiskered russet friend watching calmly over the dome!' }
  };

  function createDomeMosaicGameState() {
    var order = MOSAIC_HUNT.map(function (m) {
      return Object.assign({}, m, { riddle: DOME_MOSAIC_RIDDLES[m.id] || { pt: m.name.pt, en: m.name.en } });
    });
    return { active: true, order: order, currentIndex: 0, solvedIds: [] };
  }

  function checkDomeMosaicGuess(gs, motifId) {
    if (!gs || !gs.active || !gs.order || !gs.order.length) return { correct: false, allDone: false, state: gs };
    var cur = gs.order[gs.currentIndex];
    if (!cur || cur.id !== motifId) return { correct: false, allDone: false, state: gs };
    var solved = gs.solvedIds.indexOf(motifId) >= 0 ? gs.solvedIds.slice() : gs.solvedIds.concat([motifId]);
    var nextIdx = gs.currentIndex + 1;
    var allDone = nextIdx >= gs.order.length;
    return {
      correct: true,
      allDone: allDone,
      state: Object.assign({}, gs, {
        solvedIds: solved,
        currentIndex: allDone ? gs.currentIndex : nextIdx,
        active: !allDone
      })
    };
  }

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
    { id: 'dome-mosaic-mystery', emoji: '🧩', en: 'Dome Mosaic Mystery', pt: 'Mistério dos Mosaicos (Domo)', desc: { en: '3D riddle hunt inside the geodesic dome with live arrow hints!', pt: 'Caça às charadas 3D no domo com setas guias ao vivo!' } },
    { id: 'star-puzzle', emoji: '✨', en: 'Connect the Stars', pt: 'Ligar as Estrelas & Planetas', desc: { en: 'Interactive night-sky constellation connect-the-dots & planets!', pt: 'Jogo interativo de ligar constelações e descobrir planetas!' } },
    { id: 'tile-dome-build', emoji: '🏛', en: 'Tile Dome Builder', pt: 'Construir Domo de Telhas', desc: { en: 'Open the isometric geodesic roof builder challenge.', pt: 'Abra o desafio isométrico de montar o teto do domo.' } },
    { id: 'fire-pit', emoji: '🔥', en: 'Campfire Circle', pt: 'Fogueira & Meia-Lua', desc: { en: 'Visit the stone fire pit ring and amphitheater bench.', pt: 'Visite o círculo de pedras da fogueira e a meia-lua.' } },
    { id: 'mandalas', emoji: '🌀', en: 'Ateliê Mandala Wall Portal', pt: 'Portal da Mandala · Ateliê', desc: { en: 'Spin the giant mandala on the Ateliê wall and step through the portal!', pt: 'Gire a mandala gigante na parede do Ateliê e atravesse o portal!' } },
    { id: 'mandala-3d', emoji: '🎵', en: 'Mandala 3D Turntable (Survival ↔ Islands)', pt: 'Toca-Disco Mandala 3D (Sobrevivência ↔ Ilhas)', desc: { en: 'Sprouting 3D turntable! Jump over sound waves, then hop across rotating islands.', pt: 'Mandala 3D brotando no chão! Pule a onda sonora e salte nas ilhas girando.' } },
    { id: 'waimiri-labyrinth', emoji: '🎒', en: 'Waimiri Atroari Jamaxi Backpack · Instruments Corner (3 Phases)', pt: 'Mochila Waimiri Atroari · Canto dos Instrumentos & Crachás (3 Fases)', desc: { en: 'Start at the Instruments & Talk Crachás corner in the House, jump inside the Waimiri Atroari Jamaxi backpack, and cross 3 woven 3D patterns as an Ant!', pt: 'Vá ao canto dos Instrumentos e Crachás na Casa, pule dentro da mochila Jamaxi Waimiri Atroari e atravesse 3 grafismos 3D como uma Formiga!' } },
    { id: 'yoga-bambu', emoji: '🧘', en: 'Yoga Sheet · Bambu & Redes', pt: 'Yoga no Lençol · Bambu & Redes', desc: { en: 'Practice guided poses projected directly onto the hanging sheet in 3D.', pt: 'Pratique posturas guiadas projetadas direto no lençol do Bambu & Redes.' } }
  ];

  var EXPERIENCE_MODES = [
    { id: 'explorer', emoji: '🧒', title: { en: 'Explorer', pt: 'Explorador' }, desc: { en: 'Explore freely in 3D starting as the child seated on the front house steps.', pt: 'Explore livremente em 3D começando como a criança sentada na escada da casa.' } },
    { id: 'naturalist', emoji: '🔍', title: { en: 'Naturalist', pt: 'Naturalista' }, desc: { en: 'Observe flora, insects & birds with binoculars/loupe [B], field guide & photos [P].', pt: 'Observe árvores, insetos e aves com binóculo/lupa [B], guia de campo e fotos [P].' } },
    { id: 'astronomer', emoji: '🌌', title: { en: 'Astronomer', pt: 'Astrônomo' }, desc: { en: 'Starry night sky with Southern Cross constellations & Moon phases enabled.', pt: 'Céu noturno estrelado com constelações do Cruzeiro do Sul e fases da Lua.' } },
    { id: 'gamer', emoji: '🕹️', title: { en: 'Gamer', pt: 'Gamer' }, desc: { en: 'Active quest compass, 14 nature cards, 3D Mandala turntable & Ateliê drum memory.', pt: 'Bússola de missões, 14 cartas da natureza, Toca-Disco Mandala 3D e Tambor do Ateliê.' } },
    { id: 'builder', emoji: '🛠️', title: { en: 'Builder', pt: 'Construtor' }, desc: { en: 'Build the Tile Dome 3D roof and manage lot placement & maintenance tools.', pt: 'Construa o Domo de Telhas 3D e acesse as ferramentas de manutenção do lote.' } }
  ];

  function getExperienceMode(modeId) {
    var found = EXPERIENCE_MODES.find(function (m) { return m.id === modeId; });
    return found || EXPERIENCE_MODES[0];
  }

  function setExperienceModeState(state, modeId) {
    if (!state) return state;
    return Object.assign({}, state, { experienceMode: getExperienceMode(modeId).id });
  }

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
    if (creatureId === 'ghost' || creatureId === 'maya' || creatureId === 'explorer' || creatureId === 'ant' || creatureId === 'butterfly') return null;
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
      year: 2027,
      emoji: '🏗️',
      title: { en: 'Garage Arches Renewal (Proposal)', pt: 'Nova Garagem em Arcos (Proposta)' },
      story: {
        en: 'Planned construction replacing the cracked wooden posts and high-tension cables with strong structural arches to hold the growing jasmine safely!',
        pt: 'Obra planejada para trocar os postes de madeira fissurados e cabos tensos por arcos estruturais firmes para sustentar o jasmim por décadas!'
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

  var EXPLORER_OUTFITS = [
    {
      id: 'bear-jacket',
      emoji: '🧸',
      name: { en: 'Bear Hoodie', pt: 'Jaqueta Ursinho' },
      desc: {
        en: 'Grey zip hoodie with plaid lining, lime-green teddy peeking inside & royal-blue pants!',
        pt: 'Moletom cinza com capuz xadrez, ursinho verde espiando no peito e calça azul!'
      }
    },
    {
      id: 'scout',
      emoji: '🧭',
      name: { en: 'Scout', pt: 'Escoteiro' },
      desc: {
        en: 'Khaki scout uniform, scarf, wide-brim hat & rolled backpack!',
        pt: 'Uniforme escoteiro com lenço, chapéu de aba larga e mochila!'
      }
    },
    {
      id: 'crochet-bear',
      emoji: '🧶',
      name: { en: 'Crochet Bear', pt: 'Ursinho Crochê' },
      desc: {
        en: 'Red graphic tee, navy shorts, teal sneakers & caramel crochet bear with orange scarf!',
        pt: 'Camiseta vermelha estampada, bermuda jeans e o ursinho de crochê com cachecol laranja!'
      }
    },
    {
      id: 'red-jacket',
      emoji: '🧥',
      name: { en: 'Homestead', pt: 'Sítio' },
      desc: {
        en: 'Open red windbreaker over royal-blue & white striped shirt with sporty sandals!',
        pt: 'Jaqueta vermelha aberta sobre camisa listrada azul e branca com sandália!'
      }
    },
    {
      id: 'builder',
      emoji: '🪵',
      name: { en: 'Builder', pt: 'Construtor' },
      desc: {
        en: 'Black long-sleeve tee, muddy brown farm boots & wood blocks!',
        pt: 'Camiseta preta, botinhas marrons do sítio e bloquinho de madeira!'
      }
    },
    {
      id: 'helmet-stripes',
      emoji: '⛑️',
      name: { en: 'Helmet & Club', pt: 'Capacete & Taco' },
      desc: {
        en: 'Blue-and-white striped jersey, dark helmet, denim shorts & silver stick!',
        pt: 'Camisa listrada azul e branca, capacete escuro, bermuda jeans e bastão prateado!'
      }
    },
    {
      id: 'stargazer',
      emoji: '🌟',
      name: { en: 'Stargazer', pt: 'Astrônomo' },
      desc: {
        en: 'Indigo star hoodie, cream beanie & glowing pocket lantern!',
        pt: 'Moletom azul-noite com estrela brilhante, gorro creme e lanterna acesa!'
      }
    }
  ];

  function getExplorerOutfit(outfitId) {
    for (var i = 0; i < EXPLORER_OUTFITS.length; i++) {
      if (EXPLORER_OUTFITS[i].id === outfitId) return EXPLORER_OUTFITS[i];
    }
    return EXPLORER_OUTFITS[0];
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

  var MANDALA_GALLERY = [
    '01.png', '04.png', '07.png', '12.png', '19.png', '24.png',
    '31.png', '201.png', '212.png', '305.png', '408.png', '501.png'
  ];

  // Pure state machine for the Ateliê Slit Drum "Flashlight / Simon" Musical Memory Game (1 -> 2 -> 3 -> N progressive sequence!)
  function createDrumMemoryState(opts) {
    var o = opts || {};
    var rng = typeof o.rng === 'function' ? o.rng : Math.random;
    var firstTongue = Math.floor(rng() * 4) % 4;
    return {
      active: true,
      phase: 'showing', // 'showing' | 'input' | 'failed'
      level: 1,
      bestLevel: Math.max(1, Math.floor(Number(o.bestLevel) || 1)),
      sequence: [firstTongue],
      inputIdx: 0,
      lastCorrect: null
    };
  }

  function advanceDrumMemoryInput(memState, tongueIdx, rngFn) {
    if (!memState || !memState.active || memState.phase !== 'input') {
      return { state: memState, event: 'ignored' };
    }
    var rng = typeof rngFn === 'function' ? rngFn : Math.random;
    var s = Object.assign({}, memState, { sequence: memState.sequence.slice() });
    var expected = s.sequence[s.inputIdx];
    if (Number(tongueIdx) !== expected) {
      s.phase = 'failed';
      s.lastCorrect = false;
      return { state: s, event: 'wrong', expected: expected };
    }
    s.inputIdx += 1;
    s.lastCorrect = true;
    if (s.inputIdx >= s.sequence.length) {
      s.level += 1;
      if (s.level > s.bestLevel) s.bestLevel = s.level;
      s.sequence.push(Math.floor(rng() * 4) % 4);
      s.inputIdx = 0;
      s.phase = 'showing';
      return { state: s, event: 'level_up', level: s.level, sequence: s.sequence.slice() };
    }
    return { state: s, event: 'step_ok', progress: s.inputIdx, total: s.sequence.length };
  }

  // Clear 360° sunlit meadow plateau (4.4m+ clear of every tree & roof from any camera angle!)
  var MANDALA_ARENA = {
    x: 106.5,
    z: 42.0,
    radiusM: 3.0,
    centerEyeM: 0.68,
    petalCount: 8,
    jumpClearM: 0.20,
    survivalRoundSec: 16,
    trailGoal: 5
  };

  function normalizeAngleDiff(a, b) {
    var d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function petalIndexFromAngle(angleRad, petalCount) {
    var count = Math.max(1, Math.floor(Number(petalCount) || MANDALA_ARENA.petalCount));
    var norm = ((angleRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    return Math.floor((norm / (Math.PI * 2)) * count) % count;
  }

  function buildFallbackMandalaPalette(petalCount) {
    var count = Math.max(1, Math.floor(Number(petalCount) || MANDALA_ARENA.petalCount));
    var namesPt = ['Norte', 'Nordeste', 'Leste', 'Sudeste', 'Sul', 'Sudoeste', 'Oeste', 'Noroeste'];
    var namesEn = ['North', 'NE', 'East', 'SE', 'South', 'SW', 'West', 'NW'];
    var list = [];
    for (var i = 0; i < count; i++) {
      var hue = Math.round((i / count) * 360);
      list.push({
        idx: i,
        r: Math.round(128 + 100 * Math.cos((i / count) * Math.PI * 2)),
        g: Math.round(128 + 100 * Math.cos((i / count) * Math.PI * 2 - 2.094)),
        b: Math.round(128 + 100 * Math.cos((i / count) * Math.PI * 2 + 2.094)),
        color: 'hsl(' + hue + ', 82%, 58%)',
        hz: 261.63 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][i % 8] / 12),
        name: { pt: namesPt[i % namesPt.length], en: namesEn[i % namesEn.length] }
      });
    }
    return list;
  }

  function pickNextTrailPetal(prevIdx, petalCount, rng) {
    var count = Math.max(2, Math.floor(Number(petalCount) || MANDALA_ARENA.petalCount));
    var r = typeof rng === 'function' ? rng() : Math.random();
    var step = 2 + Math.floor(r * Math.max(1, count - 3));
    return (Math.max(0, prevIdx) + step) % count;
  }

  function createMandalaChallengeState(opts) {
    var o = opts || {};
    var startMode = o.mode === 'trail' ? 'trail' : 'survival';
    var best = Math.max(0, Math.floor(Number(o.bestScore) || 0));
    var startPetal = pickNextTrailPetal(0, MANDALA_ARENA.petalCount, o.rng);
    return {
      phase: 'playing',
      mode: startMode,
      autoAlternate: o.autoAlternate !== false,
      round: 1,
      score: 0,
      bestScore: best,
      combo: 0,
      lives: 3,
      maxLives: 3,
      waveAngleRad: 0,
      lastWavePetal: -1,
      waveSpeedRadPerSec: 1.45,
      roundElapsedSec: 0,
      roundDurationSec: MANDALA_ARENA.survivalRoundSec,
      turntableAngleRad: 0,
      turntableSpeedRadPerSec: 0.42,
      sproutProgress: 0,
      dodgeCooldownSec: 0,
      invulnSec: 0,
      targetPetalIdx: startPetal,
      prevPetalIdx: -1,
      targetTimeLimit: 5.4,
      targetTimeLeft: 5.4,
      trailHits: 0,
      trailGoal: MANDALA_ARENA.trailGoal,
      roundsCleared: 0,
      stagePhase: 1,
      lavaExposureSec: 0,
      tutorialCuesLeft: 3,
      insideArena: true,
      bannerTimerSec: 0,
      lastEvent: ''
    };
  }

  function stepMandalaChallenge(ms, input, dtSec) {
    if (!ms || ms.phase !== 'playing') return { state: ms, events: [] };
    var dt = Math.max(0, Math.min(0.12, Number(dtSec) || 0));
    var events = [];
    var s = Object.assign({}, ms);
    var inp = input || {};
    var arena = inp.arena || MANDALA_ARENA;
    var px = Number.isFinite(Number(inp.x)) ? Number(inp.x) : arena.x;
    var pz = Number.isFinite(Number(inp.z)) ? Number(inp.z) : arena.z + arena.radiusM * 0.62;
    var jumpY = Math.max(0, Number(inp.jumpY) || 0);
    var dx = px - arena.x;
    var dz = pz - arena.z;
    var dist = Math.hypot(dx, dz);
    s.turntableAngleRad = ((Number(s.turntableAngleRad) || 0) + (Number(s.turntableSpeedRadPerSec) || 0.42) * dt) % (Math.PI * 2);
    s.sproutProgress = Math.min(1, (Number(s.sproutProgress) || 0) + dt / 0.85);
    var playerWorldAngle = Math.atan2(dz, dx);
    // Player angle relative to the rotating turntable disc & its 8 orbiting 3D islands
    var playerAngle = ((playerWorldAngle - s.turntableAngleRad) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    s.insideArena = dist <= arena.radiusM + 0.65;
    s.invulnSec = Math.max(0, s.invulnSec - dt);
    s.dodgeCooldownSec = Math.max(0, s.dodgeCooldownSec - dt);
    s.bannerTimerSec = Math.max(0, s.bannerTimerSec - dt);
    s.roundElapsedSec += dt;

    function finishRound() {
      s.roundsCleared += 1;
      s.round += 1;
      s.stagePhase = Math.min(3, s.round);
      s.roundElapsedSec = 0;
      s.trailHits = 0;
      s.lavaExposureSec = 0;
      s.dodgeCooldownSec = 0;
      s.bannerTimerSec = 2.4;
      if (s.autoAlternate) {
        s.mode = s.mode === 'survival' ? 'trail' : 'survival';
      }
      if (s.mode === 'survival') {
        s.waveSpeedRadPerSec = Math.min(3.35, 1.45 + (s.round - 1) * 0.22);
        s.turntableSpeedRadPerSec = Math.min(0.95, 0.42 + (s.round - 1) * 0.06);
        s.roundDurationSec = Math.min(24, MANDALA_ARENA.survivalRoundSec + Math.floor((s.round - 1) / 2) * 2);
        events.push({ type: 'round_clear', nextMode: 'survival', round: s.round, stagePhase: s.stagePhase });
      } else {
        s.turntableSpeedRadPerSec = Math.min(0.85, 0.34 + (s.round - 1) * 0.05);
        s.targetTimeLimit = Math.max(2.9, 5.4 - (s.round - 1) * 0.35);
        s.targetTimeLeft = s.targetTimeLimit;
        s.prevPetalIdx = s.targetPetalIdx;
        s.targetPetalIdx = pickNextTrailPetal(s.targetPetalIdx, arena.petalCount, inp.rng);
        events.push({ type: 'round_clear', nextMode: 'trail', round: s.round, stagePhase: s.stagePhase });
      }
      s.lastEvent = 'round_clear';
    }

    function applyHit(eventType) {
      if (s.invulnSec > 0) return;
      s.lives = Math.max(0, s.lives - 1);
      s.combo = 0;
      s.invulnSec = 1.25;
      s.lastEvent = eventType;
      events.push({ type: eventType, lives: s.lives });
      if (s.lives <= 0) {
        s.phase = 'gameover';
        if (s.score > s.bestScore) s.bestScore = s.score;
        events.push({ type: 'gameover', score: s.score, bestScore: s.bestScore });
      }
    }

    if (s.mode === 'survival') {
      var prevAngle = s.waveAngleRad;
      s.waveAngleRad = (s.waveAngleRad + s.waveSpeedRadPerSec * dt) % (Math.PI * 2);
      var wavePetal = petalIndexFromAngle(s.waveAngleRad, arena.petalCount);
      if (wavePetal !== s.lastWavePetal) {
        s.lastWavePetal = wavePetal;
        events.push({ type: 'wave_note', petalIdx: wavePetal });
      }

      // Detect wave sweeping past the player's world angular position while inside the outer ring
      if (s.insideArena && dist >= arena.centerEyeM * 0.85 && s.dodgeCooldownSec <= 0) {
        var dPrev = normalizeAngleDiff(prevAngle, playerWorldAngle);
        var dCurr = normalizeAngleDiff(s.waveAngleRad, playerWorldAngle);
        var crossed = (dPrev < 0 && dCurr >= 0 && Math.abs(dCurr - dPrev) < Math.PI) || Math.abs(dCurr) < 0.14;
        if (crossed) {
          s.dodgeCooldownSec = 0.45;
          if (jumpY >= arena.jumpClearM) {
            s.combo += 1;
            if (s.tutorialCuesLeft > 0) s.tutorialCuesLeft -= 1;
            var pts = 15 * Math.min(6, s.combo);
            s.score += pts;
            // Progressive speed ramp on every clean jump so gameplay stays thrilling!
            s.waveSpeedRadPerSec = Math.min(3.45, s.waveSpeedRadPerSec + 0.08);
            s.turntableSpeedRadPerSec = Math.min(1.18, s.turntableSpeedRadPerSec + 0.025);
            if (s.score > s.bestScore) s.bestScore = s.score;
            s.lastEvent = 'dodge';
            events.push({ type: 'dodge', pts: pts, combo: s.combo, petalIdx: wavePetal, x: px, z: pz });
          } else {
            applyHit('hit');
          }
        }
      }

      // Optional "Floor is Lava" check when standing in molten groove gaps between elevated 3D steps!
      if (inp.onLavaGap && jumpY < 0.05 && s.insideArena) {
        s.lavaExposureSec = (Number(s.lavaExposureSec) || 0) + dt;
        if (s.lavaExposureSec >= 0.95) {
          s.lavaExposureSec = 0;
          applyHit('lava');
        }
      } else {
        s.lavaExposureSec = Math.max(0, (Number(s.lavaExposureSec) || 0) - dt * 2.0);
      }

      if (s.phase === 'playing' && s.roundElapsedSec >= s.roundDurationSec) {
        s.score += 40;
        if (s.score > s.bestScore) s.bestScore = s.score;
        finishRound();
      }
    } else {
      // Color Trail mode: race to step onto the lit glowing petal before timer runs out
      s.targetTimeLeft -= dt;
      var playerPetal = petalIndexFromAngle(playerAngle, arena.petalCount);
      var onTarget = s.insideArena && dist >= arena.centerEyeM * 0.5 && playerPetal === s.targetPetalIdx;
      if (onTarget) {
        var hitIdx = s.targetPetalIdx;
        s.combo += 1;
        // Speed Time Bonus in Phase 2 Cylinder Rush: faster hits score up to +80 extra points!
        var speedBonus = Math.round(Math.max(0, s.targetTimeLeft) * 14);
        var tPts = 20 * Math.min(6, s.combo) + speedBonus;
        s.score += tPts;
        s.turntableSpeedRadPerSec = Math.min(1.12, s.turntableSpeedRadPerSec + 0.03);
        if (s.score > s.bestScore) s.bestScore = s.score;
        s.trailHits += 1;
        s.lastEvent = 'petal_hit';
        events.push({ type: 'petal_hit', pts: tPts, speedBonus: speedBonus, combo: s.combo, petalIdx: hitIdx, x: px, z: pz });
        if (s.trailHits >= s.trailGoal) {
          finishRound();
        } else {
          s.prevPetalIdx = hitIdx;
          s.targetPetalIdx = pickNextTrailPetal(hitIdx, arena.petalCount, inp.rng);
          s.targetTimeLeft = s.targetTimeLimit;
        }
      } else if (s.targetTimeLeft <= 0) {
        s.prevPetalIdx = s.targetPetalIdx;
        s.targetPetalIdx = pickNextTrailPetal(s.targetPetalIdx, arena.petalCount, inp.rng);
        s.targetTimeLeft = s.targetTimeLimit;
        applyHit('timeout');
      }
    }

    return { state: s, events: events };
  }

  function createInitialState(defaultLang) {
    return {
      version: 1,
      lang: defaultLang === 'pt' ? 'pt' : 'en',
      creatureId: 'explorer',
      explorerOutfit: 'bear-jacket',
      experienceMode: 'explorer',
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
      thirdPerson: true,
      mandalaBestScore: 0,
      soundEnabled: true,
      chillBgmArenaEnabled: true,
      chillBgmLotEnabled: false,
      chillBgmStylePref: 'auto',
      seenWelcome: false,
      motionMastery: { tricksDone: [], posesDone: [], dancesDone: [], allUnlocked: false }
    };
  }

  function sanitizeMotionMastery(raw) {
    var m = raw && typeof raw === 'object' ? raw : {};
    var cleanList = function (arr) {
      if (!Array.isArray(arr)) return [];
      return Array.from(new Set(arr.filter(function (x) { return typeof x === 'string' && x.length > 0; }).map(function (x) { return x.slice(0, 40); }))).slice(0, 80);
    };
    return {
      tricksDone: cleanList(m.tricksDone),
      posesDone: cleanList(m.posesDone),
      dancesDone: cleanList(m.dancesDone),
      allUnlocked: Boolean(m.allUnlocked)
    };
  }

  function recordMayaTrick(state, trickId) {
    if (!state || !trickId) return { state: state, isNew: false, unlockedNow: [] };
    var id = String(trickId).slice(0, 40);
    var prev = sanitizeMotionMastery(state.motionMastery);
    var prevUnlocked = MotionLib ? MotionLib.computeMotionMastery({ motionMastery: prev }).unlockedDances : [];
    if (prev.tricksDone.indexOf(id) >= 0) return { state: state, isNew: false, unlockedNow: [] };
    var nextMastery = Object.assign({}, prev, { tricksDone: prev.tricksDone.concat([id]) });
    var nextUnlocked = MotionLib ? MotionLib.computeMotionMastery({ motionMastery: nextMastery }).unlockedDances : [];
    var unlockedNow = nextUnlocked.filter(function (d) { return prevUnlocked.indexOf(d) < 0; });
    var nextState = Object.assign({}, state, {
      motionMastery: nextMastery,
      natureStars: Math.max(0, (Number(state.natureStars) || 0) + 1)
    });
    return { state: nextState, isNew: true, unlockedNow: unlockedNow };
  }

  function recordMirroredPose(state, poseId) {
    if (!state || !poseId) return { state: state, isNew: false, unlockedNow: [] };
    var id = String(poseId).slice(0, 40);
    var prev = sanitizeMotionMastery(state.motionMastery);
    var prevUnlocked = MotionLib ? MotionLib.computeMotionMastery({ motionMastery: prev }).unlockedDances : [];
    if (prev.posesDone.indexOf(id) >= 0) return { state: state, isNew: false, unlockedNow: [] };
    var nextMastery = Object.assign({}, prev, { posesDone: prev.posesDone.concat([id]) });
    var nextUnlocked = MotionLib ? MotionLib.computeMotionMastery({ motionMastery: nextMastery }).unlockedDances : [];
    var unlockedNow = nextUnlocked.filter(function (d) { return prevUnlocked.indexOf(d) < 0; });
    var nextState = Object.assign({}, state, {
      motionMastery: nextMastery,
      natureStars: Math.max(0, (Number(state.natureStars) || 0) + 1)
    });
    return { state: nextState, isNew: true, unlockedNow: unlockedNow };
  }

  function recordDanceTried(state, danceId) {
    if (!state || !danceId) return { state: state, isNew: false };
    var id = String(danceId).slice(0, 40);
    var prev = sanitizeMotionMastery(state.motionMastery);
    if (prev.dancesDone.indexOf(id) >= 0) return { state: state, isNew: false };
    var nextMastery = Object.assign({}, prev, { dancesDone: prev.dancesDone.concat([id]) });
    return { state: Object.assign({}, state, { motionMastery: nextMastery }), isNew: true };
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
      var validOutfits = {};
      EXPLORER_OUTFITS.forEach(function (o) { validOutfits[o.id] = true; });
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
      var validModes = {};
      EXPERIENCE_MODES.forEach(function (m) { validModes[m.id] = true; });
      return {
        version: 1,
        lang: parsed.lang === 'pt' ? 'pt' : (parsed.lang === 'en' ? 'en' : fallback.lang),
        creatureId: validCreatures[parsed.creatureId] ? parsed.creatureId : 'explorer',
        explorerOutfit: validOutfits[parsed.explorerOutfit] ? parsed.explorerOutfit : 'bear-jacket',
        experienceMode: validModes[parsed.experienceMode] ? parsed.experienceMode : 'explorer',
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
        thirdPerson: parsed.thirdPerson !== undefined ? Boolean(parsed.thirdPerson) : true,
        mandalaBestScore: Math.max(0, Math.floor(Number(parsed.mandalaBestScore) || 0)),
        soundEnabled: parsed.soundEnabled !== false,
        chillBgmArenaEnabled: parsed.chillBgmArenaEnabled !== false,
        chillBgmLotEnabled: Boolean(parsed.chillBgmLotEnabled),
        chillBgmStylePref: (parsed.chillBgmStylePref === 'bossa-sol' || parsed.chillBgmStylePref === 'mpb-esquina' || parsed.chillBgmStylePref === 'samba-astral') ? parsed.chillBgmStylePref : 'auto',
        seenWelcome: Boolean(parsed.seenWelcome),
        motionMastery: sanitizeMotionMastery(parsed.motionMastery)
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
        creatureId: state.creatureId || 'explorer',
        explorerOutfit: getExplorerOutfit(state.explorerOutfit).id,
        experienceMode: getExperienceMode(state.experienceMode).id,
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
        mandalaBestScore: Math.max(0, Math.floor(Number(state.mandalaBestScore) || 0)),
        soundEnabled: state.soundEnabled !== false,
        chillBgmArenaEnabled: state.chillBgmArenaEnabled !== false,
        chillBgmLotEnabled: Boolean(state.chillBgmLotEnabled),
        chillBgmStylePref: (state.chillBgmStylePref === 'bossa-sol' || state.chillBgmStylePref === 'mpb-esquina' || state.chillBgmStylePref === 'samba-astral') ? state.chillBgmStylePref : 'auto',
        seenWelcome: Boolean(state.seenWelcome),
        motionMastery: sanitizeMotionMastery(state.motionMastery)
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

  function setExplorerOutfitState(state, outfitId) {
    var o = getExplorerOutfit(outfitId);
    return Object.assign({}, state, { explorerOutfit: o.id });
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

  // =========================================================================
  // Chill 8-Bit Brazilian Beats & MPB Soundtrack + Harmonious Phase Shades
  // Pure Web Audio API (Zero external assets, 100% offline, warm low-pass chiptune)
  // =========================================================================
  var MPB_8BIT_STYLES = [
    {
      id: 'bossa-sol',
      phaseNum: 1,
      bpm: 74,
      swing: 0.16,
      lowpassHz: 1850,
      name: { en: 'Bossa Sol', pt: 'Bossa Sol' },
      subtitle: { en: 'Jobim Nylon 8-Bit · 74 BPM', pt: 'Violão Bossa 8-Bit · 74 BPM' },
      // Fmaj9 -> G13 -> Em7(9) -> Am9 -> Dm9 -> G7(b13) -> Cmaj9 -> C7(9)
      chords: [
        { bass: 87.31, fifth: 130.81, notes: [174.61, 220.00, 261.63, 329.63, 392.00] },
        { bass: 98.00, fifth: 146.83, notes: [196.00, 246.94, 329.63, 349.23, 440.00] },
        { bass: 82.41, fifth: 123.47, notes: [164.81, 246.94, 293.66, 392.00, 493.88] },
        { bass: 110.00, fifth: 82.41, notes: [220.00, 261.63, 329.63, 392.00, 493.88] },
        { bass: 73.42, fifth: 110.00, notes: [146.83, 220.00, 261.63, 329.63, 349.23] },
        { bass: 98.00, fifth: 146.83, notes: [196.00, 246.94, 311.13, 349.23, 440.00] },
        { bass: 65.41, fifth: 98.00, notes: [130.81, 196.00, 246.94, 293.66, 329.63] },
        { bass: 65.41, fifth: 116.54, notes: [130.81, 220.00, 233.08, 293.66, 329.63] }
      ],
      // Classic 16-step João Gilberto Bossa Nova comping & 2-bar tamborim clave
      bassSteps: [1, 0, 0, 0, 0, 0, 0.45, 0, 0.85, 0, 0, 0, 0, 0, 0.55, 0],
      compSteps: [1, 0, 0, 0.82, 0, 0, 0.76, 0, 0, 0, 0.82, 0, 0.72, 0, 0, 0],
      arpMode: false,
      rimClaveA: [0.8, 0, 0, 0.65, 0, 0, 0.75, 0, 0, 0, 0.68, 0, 0, 0.62, 0, 0],
      rimClaveB: [0, 0, 0.70, 0, 0, 0.65, 0, 0, 0.78, 0, 0, 0, 0.65, 0, 0, 0],
      shakerSteps: [0.45, 0.22, 0.65, 0.25, 0.48, 0.22, 0.65, 0.25, 0.45, 0.22, 0.65, 0.25, 0.48, 0.22, 0.65, 0.28],
      // Lyrical unhurried Bossa flute melody (0 = rest; positive = Hz)
      melodyBars: [
        [0, 0, 523.25, 0, 0, 0, 493.88, 0, 440.00, 0, 0, 0, 392.00, 0, 0, 0],
        [0, 0, 440.00, 0, 0, 0, 392.00, 0, 329.63, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 493.88, 0, 0, 0, 587.33, 0, 523.25, 0, 0, 0, 392.00, 0, 0, 0],
        [440.00, 0, 0, 0, 392.00, 0, 329.63, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 440.00, 0, 523.25, 0, 0, 0, 587.33, 0, 0, 0, 523.25, 0, 0, 0],
        [493.88, 0, 0, 0, 440.00, 0, 392.00, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [392.00, 0, 493.88, 0, 0, 0, 523.25, 0, 587.33, 0, 0, 0, 0, 0, 0, 0],
        [523.25, 0, 0, 0, 440.00, 0, 0, 0, 392.00, 0, 0, 0, 0, 0, 0, 0]
      ]
    },
    {
      id: 'mpb-esquina',
      phaseNum: 2,
      bpm: 82,
      swing: 0.12,
      lowpassHz: 1980,
      name: { en: 'MPB Crepúsculo', pt: 'MPB Crepúsculo' },
      subtitle: { en: 'Clube da Esquina & Baião · 82 BPM', pt: 'Clube da Esquina & Baião · 82 BPM' },
      // Dmaj9 -> Cmaj7(#11) -> G6/9 -> Gm6(9) -> Bm7(11) -> E7(9) -> Amaj9 -> A13sus4
      chords: [
        { bass: 73.42, fifth: 110.00, notes: [146.83, 220.00, 277.18, 329.63, 369.99] },
        { bass: 65.41, fifth: 98.00, notes: [130.81, 196.00, 246.94, 329.63, 369.99] },
        { bass: 98.00, fifth: 146.83, notes: [196.00, 246.94, 293.66, 329.63, 440.00] },
        { bass: 98.00, fifth: 116.54, notes: [196.00, 233.08, 293.66, 329.63, 440.00] },
        { bass: 61.74, fifth: 92.50, notes: [123.47, 220.00, 261.63, 293.66, 369.99] },
        { bass: 82.41, fifth: 123.47, notes: [164.81, 246.94, 293.66, 369.99, 415.30] },
        { bass: 55.00, fifth: 110.00, notes: [110.00, 220.00, 246.94, 329.63, 415.30] },
        { bass: 55.00, fifth: 82.41, notes: [110.00, 196.00, 293.66, 369.99, 440.00] }
      ],
      // Gentle syncopated Baião zabumba heartbeat + rolling Minas Gerais arpeggio
      bassSteps: [1, 0, 0, 0.78, 0, 0, 0.42, 0, 0.88, 0, 0, 0.72, 0, 0, 0.48, 0],
      compSteps: [0.85, 0, 0.52, 0, 0.68, 0, 0.54, 0, 0.80, 0, 0.52, 0, 0.68, 0, 0.50, 0],
      arpMode: true,
      rimClaveA: [0, 0, 0.62, 0, 0, 0, 0.72, 0, 0, 0, 0.62, 0, 0, 0.58, 0, 0],
      rimClaveB: [0.68, 0, 0, 0.62, 0, 0, 0.74, 0, 0, 0.58, 0, 0, 0.68, 0, 0, 0],
      shakerSteps: [0.55, 0.24, 0.36, 0.58, 0.42, 0.24, 0.62, 0.28, 0.55, 0.24, 0.36, 0.58, 0.42, 0.24, 0.62, 0.30],
      melodyBars: [
        [0, 0, 554.37, 0, 659.25, 0, 0, 0, 587.33, 0, 0, 0, 440.00, 0, 0, 0],
        [0, 0, 493.88, 0, 0, 0, 587.33, 0, 659.25, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 587.33, 0, 493.88, 0, 0, 0, 440.00, 0, 392.00, 0, 0, 0, 0, 0],
        [466.16, 0, 0, 0, 440.00, 0, 0, 0, 392.00, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 493.88, 0, 587.33, 0, 0, 0, 659.25, 0, 0, 0, 554.37, 0, 0, 0],
        [622.25, 0, 0, 0, 587.33, 0, 493.88, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [554.37, 0, 0, 0, 493.88, 0, 440.00, 0, 0, 0, 554.37, 0, 0, 0, 0, 0],
        [587.33, 0, 0, 0, 554.37, 0, 0, 0, 440.00, 0, 0, 0, 0, 0, 0, 0]
      ]
    },
    {
      id: 'samba-astral',
      phaseNum: 3,
      bpm: 88,
      swing: 0.18,
      lowpassHz: 2120,
      name: { en: 'Samba Astral', pt: 'Samba Astral' },
      subtitle: { en: 'Samba-Canção & Choro 8-Bit · 88 BPM', pt: 'Samba-Canção & Choro 8-Bit · 88 BPM' },
      // Am9 -> Dm9 -> G13 -> Cmaj9 -> Fmaj7(#11) -> Bm7(b5) -> E7(b9) -> Am6/9
      chords: [
        { bass: 110.00, fifth: 82.41, notes: [220.00, 261.63, 329.63, 392.00, 493.88] },
        { bass: 73.42, fifth: 110.00, notes: [146.83, 220.00, 261.63, 329.63, 349.23] },
        { bass: 98.00, fifth: 146.83, notes: [196.00, 246.94, 329.63, 349.23, 440.00] },
        { bass: 65.41, fifth: 98.00, notes: [130.81, 196.00, 246.94, 293.66, 329.63] },
        { bass: 87.31, fifth: 130.81, notes: [174.61, 220.00, 261.63, 329.63, 493.88] },
        { bass: 61.74, fifth: 87.31, notes: [123.47, 174.61, 220.00, 293.66, 349.23] },
        { bass: 82.41, fifth: 123.47, notes: [164.81, 207.65, 293.66, 349.23, 493.88] },
        { bass: 110.00, fifth: 92.50, notes: [220.00, 261.63, 329.63, 369.99, 493.88] }
      ],
      // Silky 7-string contrapuntal Samba-Canção bass & damped cavaquinho telecoteco
      bassSteps: [0.95, 0, 0, 0, 0.48, 0, 0.62, 0, 0.90, 0, 0, 0, 0.52, 0, 0.72, 0],
      compSteps: [0.80, 0, 0.58, 0.76, 0, 0.64, 0, 0.72, 0, 0.62, 0.78, 0, 0.68, 0, 0.54, 0],
      arpMode: true,
      rimClaveA: [0.76, 0, 0.55, 0, 0.68, 0, 0, 0.72, 0, 0.62, 0, 0.68, 0, 0, 0.70, 0],
      rimClaveB: [0, 0.62, 0, 0.74, 0, 0, 0.72, 0, 0.68, 0, 0.58, 0, 0.74, 0, 0, 0],
      shakerSteps: [0.58, 0.28, 0.68, 0.32, 0.56, 0.28, 0.68, 0.32, 0.58, 0.28, 0.68, 0.32, 0.56, 0.28, 0.70, 0.34],
      melodyBars: [
        [0, 0, 659.25, 0, 587.33, 0, 523.25, 0, 493.88, 0, 0, 0, 440.00, 0, 0, 0],
        [0, 0, 587.33, 0, 523.25, 0, 440.00, 0, 523.25, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 587.33, 0, 659.25, 0, 587.33, 0, 493.88, 0, 0, 0, 392.00, 0, 0, 0],
        [523.25, 0, 0, 0, 493.88, 0, 392.00, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 523.25, 0, 587.33, 0, 659.25, 0, 493.88, 0, 0, 0, 0, 0, 0, 0],
        [587.33, 0, 0, 0, 523.25, 0, 440.00, 0, 349.23, 0, 0, 0, 0, 0, 0, 0],
        [415.30, 0, 493.88, 0, 587.33, 0, 0, 0, 659.25, 0, 523.25, 0, 493.88, 0, 0, 0],
        [440.00, 0, 0, 0, 523.25, 0, 493.88, 0, 440.00, 0, 0, 0, 0, 0, 0, 0]
      ]
    }
  ];

  // Rich Brazilian/MPB Phase Color Shade Profiles (3D chiaroscuro, multi-stop gradients & HUD accents)
  var MANDALA_PHASE_SHADES = {
    1: {
      id: 'bossa-sol',
      phaseNum: 1,
      name: { en: 'Bossa Sol · Sunlit Amber & Seafoam', pt: 'Bossa Sol · Âmbar Dourado & Mar' },
      lightAngleRad: -2.28, // Warm afternoon sun from NW
      discInner: 'rgba(20, 74, 92, 0.94)',
      discMid: 'rgba(15, 34, 52, 0.94)',
      discOuter: 'rgba(11, 21, 36, 0.96)',
      rimPrimary: '#fbbf24',
      rimSecondary: '#2dd4bf',
      petalStroke: 'rgba(254, 240, 138, 0.84)',
      starStroke: '#fde68a',
      jewelPrimary: '#fbbf24',
      lavaInnerRgb: [234, 88, 12],
      lavaMidRgb: [194, 65, 28],
      lavaOuterRgb: [108, 34, 16],
      trailFloorInner: 'rgba(22, 78, 99, 0.88)',
      trailFloorOuter: 'rgba(12, 26, 44, 0.92)',
      grooveRingColor: 'rgba(251, 191, 36, 0.56)',
      outerRingColor: 'rgba(253, 224, 71, 0.92)',
      hubWallRgb: [146, 64, 14],
      tintRgb: [251, 191, 36],
      shadowTintRgb: [15, 38, 58],
      waveSafeStroke: '#5eead4',
      waveDangerStroke: '#fde047',
      waveDangerGlow: '#f97316',
      beaconTopStop: 'rgba(45, 212, 191, 0)',
      beaconMidStop: 'rgba(251, 191, 36, 0.42)',
      beaconBaseStop: 'rgba(254, 240, 138, 0.78)'
    },
    2: {
      id: 'mpb-esquina',
      phaseNum: 2,
      name: { en: 'MPB Crepúsculo · Minas Ochre & Twilight Violet', pt: 'MPB Crepúsculo · Ocre & Violeta' },
      lightAngleRad: -1.65, // Golden-rose dusk horizon light
      discInner: 'rgba(88, 28, 135, 0.92)',
      discMid: 'rgba(46, 16, 78, 0.94)',
      discOuter: 'rgba(22, 11, 42, 0.96)',
      rimPrimary: '#f9a8d4',
      rimSecondary: '#fbbf24',
      petalStroke: 'rgba(249, 168, 212, 0.86)',
      starStroke: '#fbcfe8',
      jewelPrimary: '#f472b6',
      lavaInnerRgb: [217, 70, 143],
      lavaMidRgb: [180, 83, 9],
      lavaOuterRgb: [76, 29, 115],
      trailFloorInner: 'rgba(91, 33, 152, 0.88)',
      trailFloorOuter: 'rgba(26, 13, 48, 0.94)',
      grooveRingColor: 'rgba(232, 121, 249, 0.54)',
      outerRingColor: 'rgba(249, 168, 212, 0.92)',
      hubWallRgb: [109, 40, 135],
      tintRgb: [232, 121, 249],
      shadowTintRgb: [36, 14, 64],
      waveSafeStroke: '#6ee7b7',
      waveDangerStroke: '#f9a8d4',
      waveDangerGlow: '#e879f9',
      beaconTopStop: 'rgba(232, 121, 249, 0)',
      beaconMidStop: 'rgba(244, 114, 182, 0.45)',
      beaconBaseStop: 'rgba(254, 240, 138, 0.84)'
    },
    3: {
      id: 'samba-astral',
      phaseNum: 3,
      name: { en: 'Tropicália Astral · Nocturnal Jade & Hibiscus', pt: 'Tropicália Astral · Jade & Hibisco' },
      lightAngleRad: -0.92, // Astral moonlit NE rim light
      discInner: 'rgba(6, 78, 59, 0.92)',
      discMid: 'rgba(13, 38, 54, 0.95)',
      discOuter: 'rgba(6, 15, 28, 0.97)',
      rimPrimary: '#34d399',
      rimSecondary: '#38bdf8',
      petalStroke: 'rgba(110, 231, 183, 0.86)',
      starStroke: '#a7f3d0',
      jewelPrimary: '#34d399',
      lavaInnerRgb: [225, 29, 116],
      lavaMidRgb: [136, 19, 88],
      lavaOuterRgb: [17, 24, 58],
      trailFloorInner: 'rgba(6, 95, 70, 0.88)',
      trailFloorOuter: 'rgba(7, 18, 34, 0.95)',
      grooveRingColor: 'rgba(52, 211, 153, 0.56)',
      outerRingColor: 'rgba(110, 231, 183, 0.94)',
      hubWallRgb: [15, 82, 74],
      tintRgb: [52, 211, 153],
      shadowTintRgb: [7, 24, 38],
      waveSafeStroke: '#6ee7b7',
      waveDangerStroke: '#fda4af',
      waveDangerGlow: '#f43f5e',
      beaconTopStop: 'rgba(56, 189, 248, 0)',
      beaconMidStop: 'rgba(52, 211, 153, 0.46)',
      beaconBaseStop: 'rgba(254, 240, 138, 0.86)'
    }
  };

  function getMandalaPhaseShade(phaseNum) {
    var p = Math.max(1, Math.min(3, Math.floor(Number(phaseNum) || 1)));
    return MANDALA_PHASE_SHADES[p] || MANDALA_PHASE_SHADES[1];
  }

  function resolveChillBgmStyle(stylePref, context) {
    var ctxObj = context && typeof context === 'object' ? context : {};
    if (stylePref === 'bossa-sol' || stylePref === 'mpb-esquina' || stylePref === 'samba-astral') {
      return MPB_8BIT_STYLES.find(function (s) { return s.id === stylePref; }) || MPB_8BIT_STYLES[0];
    }
    if (Number.isFinite(Number(ctxObj.phaseNum)) && Number(ctxObj.phaseNum) >= 1) {
      var p = Math.max(1, Math.min(3, Math.floor(Number(ctxObj.phaseNum))));
      return MPB_8BIT_STYLES[p - 1] || MPB_8BIT_STYLES[0];
    }
    var hr = Number.isFinite(Number(ctxObj.sunHour)) ? Number(ctxObj.sunHour) : 10.5;
    var sunsetHr = Number.isFinite(Number(ctxObj.sunsetHour)) ? Number(ctxObj.sunsetHour) : 19.45;
    if (isSunsetHour(hr, sunsetHr)) return MPB_8BIT_STYLES[1];
    if (isNightHour(hr)) return MPB_8BIT_STYLES[2];
    return MPB_8BIT_STYLES[0];
  }

  // Computes directional 3D chiaroscuro facet shade + phase-harmonized top/rim shades for extruded 3D Mandala islands
  function computePhaseIslandShades(baseItem, phaseNum, facetIdx, facetCount, beatPulse, isTarget) {
    var shade = getMandalaPhaseShade(phaseNum);
    var pulse = Math.max(0, Math.min(1, Number(beatPulse) || 0));
    var br = Number.isFinite(Number(baseItem && baseItem.r)) ? Number(baseItem.r) : 245;
    var bg = Number.isFinite(Number(baseItem && baseItem.g)) ? Number(baseItem.g) : 158;
    var bb = Number.isFinite(Number(baseItem && baseItem.b)) ? Number(baseItem.b) : 11;
    // Harmonize base mandala chroma subtly (22%) toward the active phase's Brazilian mood tint
    var tr0 = Math.round(br * 0.78 + shade.tintRgb[0] * 0.22 + pulse * 10);
    var tg0 = Math.round(bg * 0.78 + shade.tintRgb[1] * 0.22 + pulse * 8);
    var tb0 = Math.round(bb * 0.78 + shade.tintRgb[2] * 0.22 + pulse * 10);
    var clamp255 = function (v) { return Math.max(0, Math.min(255, Math.round(v))); };
    var topR = clamp255(tr0), topG = clamp255(tg0), topB = clamp255(tb0);

    var n = Math.max(3, Math.floor(Number(facetCount) || 10));
    var fi = ((Math.floor(Number(facetIdx) || 0) % n) + n) % n;
    var facetAngle = ((fi + 0.5) / n) * Math.PI * 2;
    var lambert = 0.5 + 0.5 * Math.cos(facetAngle - shade.lightAngleRad); // 0 (deep shadow) .. 1 (sunlit crest)
    var lit = Math.pow(lambert, 1.15);

    var fR, fG, fB, fAlpha;
    if (isTarget) {
      // Glowing phase-accented golden-aurora target cylinder facets with real 3D curvature!
      fR = clamp255(168 + 86 * lit + pulse * 10);
      fG = clamp255(124 + 112 * lit + pulse * 10);
      fB = clamp255(68 + 88 * lit + shade.tintRgb[2] * 0.16);
      fAlpha = (0.86 + 0.12 * lit).toFixed(2);
    } else {
      fR = clamp255(shade.shadowTintRgb[0] * (1 - lit * 0.72) + topR * (0.28 + 0.64 * lit));
      fG = clamp255(shade.shadowTintRgb[1] * (1 - lit * 0.72) + topG * (0.28 + 0.64 * lit));
      fB = clamp255(shade.shadowTintRgb[2] * (1 - lit * 0.72) + topB * (0.28 + 0.64 * lit));
      fAlpha = (0.80 + 0.14 * lit).toFixed(2);
    }
    var hiR = clamp255(topR + 46), hiG = clamp255(topG + 44), hiB = clamp255(topB + 46);
    return {
      facetColor: 'rgba(' + fR + ',' + fG + ',' + fB + ',' + fAlpha + ')',
      topColor: 'rgb(' + topR + ',' + topG + ',' + topB + ')',
      topHighlightColor: 'rgb(' + hiR + ',' + hiG + ',' + hiB + ')',
      rimColor: isTarget ? '#fef08a' : ('rgba(' + hiR + ',' + hiG + ',' + hiB + ',0.84)'),
      lambert: Math.round(lambert * 1000) / 1000
    };
  }

  // =========================================================================
  // Waimiri Atroari (Kinja) 3-Phase Woven Tapestry Labyrinth Engine
  // Reuses WeavingPatterns.CATALOG & WeavingPatterns.generateExpandedGrid:
  //   0 = White/Cream Arumã Weft (Walkable Labyrinth Path)
  //   1 = Black Jenipapo Warp (Solid Labyrinth Wall)
  // =========================================================================
  var WAIMIRI_LABYRINTH_LEVELS = [
    {
      level: 1,
      patternId: 'weri-bixi',
      repeatsX: 3,
      repeatsY: 2,
      unrollMode: 'seamless',
      appUrl: '/waimiri-atroari-patterns/?p=weri-bixi&tab=unroll',
      shortTab: { en: 'Phase 1 · Weri Bixi', pt: 'Fase 1 · Weri Bixi' },
      title: {
        en: "Phase 1 · WERI BIXI BENRY — Woman's skin design",
        pt: 'Fase 1 · WERI BIXI BENRY — Desenho da pele da mulher'
      }
    },
    {
      level: 2,
      patternId: 'nana-bixi',
      repeatsX: 3,
      repeatsY: 2,
      unrollMode: 'seamless',
      appUrl: '/waimiri-atroari-patterns/?p=nana-bixi&tab=unroll',
      shortTab: { en: 'Phase 2 · Nana Bixi', pt: 'Fase 2 · Nana Bixi' },
      title: {
        en: 'Phase 2 · NANA BIXI BENRY — Pineapple peel design',
        pt: 'Fase 2 · NANA BIXI BENRY — Desenho da casca do abacaxi'
      }
    },
    {
      level: 3,
      patternId: 'weri-nahpy',
      repeatsX: 1,
      repeatsY: 2,
      unrollMode: 'concentric',
      appUrl: '/waimiri-atroari-patterns/?p=weri-nahpy&tab=unroll&umode=concentric&rx=1',
      shortTab: { en: 'Phase 3 · Weri Nahpy', pt: 'Fase 3 · Weri Nahpy' },
      title: {
        en: 'Phase 3 · WERI NAHPY BENRY — Concentric Waves',
        pt: 'Fase 3 · WERI NAHPY BENRY — Ondas Concêntricas'
      }
    }
  ];

  var labyrinthLevelCache = {};

  function buildWaimiriLabyrinthLevel(levelNum) {
    var lv = Math.max(1, Math.min(3, Math.floor(Number(levelNum) || 1)));
    if (labyrinthLevelCache[lv]) return labyrinthLevelCache[lv];
    var cfg = WAIMIRI_LABYRINTH_LEVELS[lv - 1] || WAIMIRI_LABYRINTH_LEVELS[0];
    var grid, rows, cols, kinjaName = cfg.patternId.toUpperCase();
    if (WeavingLib && Array.isArray(WeavingLib.CATALOG) && typeof WeavingLib.generateExpandedGrid === 'function') {
      var pat = WeavingLib.CATALOG.find(function (p) { return p.id === cfg.patternId; }) || WeavingLib.CATALOG[0];
      kinjaName = pat.kinjaName || kinjaName;
      var exp = WeavingLib.generateExpandedGrid(pat.grid, {
        repeatsX: cfg.repeatsX,
        repeatsY: cfg.repeatsY,
        unrollMode: cfg.unrollMode,
        tilePeriod: pat.tilePeriod,
        patternId: pat.id
      });
      grid = exp.grid;
      rows = exp.rows;
      cols = exp.cols;
    } else {
      rows = 15; cols = 25;
      grid = [];
      for (var fr = 0; fr < rows; fr++) {
        var fRow = [];
        for (var fc = 0; fc < cols; fc++) {
          fRow.push((fr === 0 || fr === rows - 1) ? 1 : 0);
        }
        grid.push(fRow);
      }
    }

    // Extract largest 4-connected white (0) path component so top-left Start & bottom-right Flag are 100% connected!
    var vis = [];
    for (var vr = 0; vr < rows; vr++) vis.push(new Uint8Array(cols));
    var bestComp = [];
    var dirs4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        if (grid[r][c] === 0 && !vis[r][c]) {
          var q = [[r, c]];
          vis[r][c] = 1;
          var comp = [];
          var head = 0;
          while (head < q.length) {
            var cur = q[head++];
            comp.push(cur);
            for (var di = 0; di < 4; di++) {
              var nr = cur[0] + dirs4[di][0];
              var nc = cur[1] + dirs4[di][1];
              if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !vis[nr][nc] && grid[nr][nc] === 0) {
                vis[nr][nc] = 1;
                q.push([nr, nc]);
              }
            }
          }
          if (comp.length > bestComp.length) bestComp = comp;
        }
      }
    }

    var startPt = bestComp[0] || [1, 0];
    var flagPt = bestComp[bestComp.length - 1] || [rows - 2, cols - 1];
    var denomR = Math.max(1, rows - 1);
    var denomC = Math.max(1, cols - 1);
    var bestTlDist = Infinity;
    var bestBrDist = Infinity;
    for (var bi = 0; bi < bestComp.length; bi++) {
      var pt = bestComp[bi];
      var dTL = Math.hypot(pt[0] / denomR, pt[1] / denomC);
      var dBR = Math.hypot(1 - pt[0] / denomR, 1 - pt[1] / denomC);
      if (dTL < bestTlDist) { bestTlDist = dTL; startPt = pt; }
      if (dBR < bestBrDist) { bestBrDist = dBR; flagPt = pt; }
    }

    var built = {
      level: lv,
      patternId: cfg.patternId,
      kinjaName: kinjaName,
      appUrl: cfg.appUrl,
      title: cfg.title,
      shortTab: cfg.shortTab,
      repeatsX: cfg.repeatsX,
      repeatsY: cfg.repeatsY,
      unrollMode: cfg.unrollMode,
      rows: rows,
      cols: cols,
      grid: grid,
      start: { r: startPt[0], c: startPt[1] },
      flag: { r: flagPt[0], c: flagPt[1] }
    };
    var shortest = findLabyrinthShortestPath(built, built.start.r, built.start.c, built.flag.r, built.flag.c);
    built.shortestSteps = Math.max(0, shortest.length - 1);
    labyrinthLevelCache[lv] = built;
    return built;
  }

  function findLabyrinthShortestPath(levelData, fromR, fromC, toR, toC) {
    if (!levelData || !levelData.grid) return [];
    var R = levelData.rows, C = levelData.cols, g = levelData.grid;
    if (fromR < 0 || fromR >= R || fromC < 0 || fromC >= C || toR < 0 || toR >= R || toC < 0 || toC >= C) return [];
    if (g[fromR][fromC] !== 0 || g[toR][toC] !== 0) return [];
    if (fromR === toR && fromC === toC) return [{ r: fromR, c: fromC }];
    var prev = new Int32Array(R * C).fill(-2);
    var startIdx = fromR * C + fromC;
    var goalIdx = toR * C + toC;
    prev[startIdx] = -1;
    var q = [startIdx];
    var head = 0;
    var dirs4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (head < q.length) {
      var curIdx = q[head++];
      if (curIdx === goalIdx) break;
      var cr = Math.floor(curIdx / C), cc = curIdx % C;
      for (var d = 0; d < 4; d++) {
        var nr = cr + dirs4[d][0], nc = cc + dirs4[d][1];
        if (nr >= 0 && nr < R && nc >= 0 && nc < C && g[nr][nc] === 0) {
          var nIdx = nr * C + nc;
          if (prev[nIdx] === -2) {
            prev[nIdx] = curIdx;
            q.push(nIdx);
          }
        }
      }
    }
    if (prev[goalIdx] === -2) return [];
    var path = [];
    var walk = goalIdx;
    while (walk >= 0) {
      path.push({ r: Math.floor(walk / C), c: walk % C });
      walk = prev[walk];
    }
    path.reverse();
    return path;
  }

  function createWaimiriLabyrinthState(levelNum) {
    var lvData = buildWaimiriLabyrinthLevel(levelNum);
    var startKey = lvData.start.r + ',' + lvData.start.c;
    var visited = {};
    visited[startKey] = true;
    return {
      level: lvData.level,
      patternId: lvData.patternId,
      appUrl: lvData.appUrl,
      rows: lvData.rows,
      cols: lvData.cols,
      r: lvData.start.r,
      c: lvData.start.c,
      start: { r: lvData.start.r, c: lvData.start.c },
      flag: { r: lvData.flag.r, c: lvData.flag.c },
      steps: 0,
      facing: 'right',
      won: false,
      visited: visited
    };
  }

  function stepWaimiriLabyrinthMove(labState, dr, dc) {
    if (!labState || labState.won) return { state: labState, moved: false, hitWall: false, wonNow: false };
    var stepR = Math.sign(Number(dr) || 0);
    var stepC = Math.sign(Number(dc) || 0);
    if ((stepR === 0 && stepC === 0) || (stepR !== 0 && stepC !== 0)) {
      return { state: labState, moved: false, hitWall: false, wonNow: false };
    }
    var lvData = buildWaimiriLabyrinthLevel(labState.level);
    var nr = labState.r + stepR;
    var nc = labState.c + stepC;
    var facing = stepC > 0 ? 'right' : (stepC < 0 ? 'left' : (stepR > 0 ? 'down' : 'up'));
    if (nr < 0 || nr >= lvData.rows || nc < 0 || nc >= lvData.cols || lvData.grid[nr][nc] !== 0) {
      return {
        state: Object.assign({}, labState, { facing: facing }),
        moved: false,
        hitWall: true,
        wonNow: false
      };
    }
    var nextVisited = Object.assign({}, labState.visited);
    nextVisited[nr + ',' + nc] = true;
    var reachedFlag = (nr === lvData.flag.r && nc === lvData.flag.c);
    var nextState = Object.assign({}, labState, {
      r: nr,
      c: nc,
      steps: (labState.steps || 0) + 1,
      facing: facing,
      won: reachedFlag,
      visited: nextVisited
    });
    return {
      state: nextState,
      moved: true,
      hitWall: false,
      wonNow: reachedFlag
    };
  }

  function createToyAudio() {
    var ctx = null;
    var masterGain = null;
    var bgmBusGain = null;
    var bgmWarmFilter = null;
    var ganzaNoiseBuf = null;
    var enabled = true;
    var unlocked = false;
    var chillBgmPlaying = false;
    var chillBgmStyleId = 'bossa-sol';
    var chillBgmVolume = 0.23;
    var chillBgmStep = 0;
    var chillBgmNextNoteSec = 0;
    var chillBgmTimer = null;
    var chillBgmStartedAtMs = 0;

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
        bgmBusGain = ctx.createGain();
        bgmBusGain.gain.value = chillBgmVolume;
        if (typeof ctx.createBiquadFilter === 'function') {
          bgmWarmFilter = ctx.createBiquadFilter();
          bgmWarmFilter.type = 'lowpass';
          bgmWarmFilter.frequency.value = 1920;
          bgmWarmFilter.Q.value = 0.65;
          bgmWarmFilter.connect(bgmBusGain);
        }
        bgmBusGain.connect(masterGain);
        ganzaNoiseBuf = null;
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

    function ensureGanzaNoiseBuffer(c) {
      if (ganzaNoiseBuf) return ganzaNoiseBuf;
      try {
        var sr = c.sampleRate || 44100;
        var len = Math.floor(sr * 0.08);
        var buf = c.createBuffer(1, len, sr);
        var ch = buf.getChannelData(0);
        // Deterministic 8-bit LFSR-flavored soft shaker noise (zero Math.random jitter needed)
        var lfsr = 0x5a3c;
        for (var i = 0; i < len; i++) {
          var bit = ((lfsr >> 0) ^ (lfsr >> 2) ^ (lfsr >> 3) ^ (lfsr >> 5)) & 1;
          lfsr = (lfsr >> 1) | (bit << 15);
          ch[i] = ((lfsr & 1) ? 0.55 : -0.55) * (1 - i / len);
        }
        ganzaNoiseBuf = buf;
      } catch (_) {}
      return ganzaNoiseBuf;
    }

    function getActiveChillStyleObj() {
      return MPB_8BIT_STYLES.find(function (s) { return s.id === chillBgmStyleId; }) || MPB_8BIT_STYLES[0];
    }

    function schedule8BitSurdoBass(c, out, freq, when, vel) {
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 1.09, when);
      osc.frequency.exponentialRampToValueAtTime(freq, when + 0.032);
      var peak = 0.24 * Math.max(0.15, vel);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(peak, when + 0.010);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.36);
      osc.connect(g);
      g.connect(out);
      osc.start(when);
      osc.stop(when + 0.39);
    }

    function schedule8BitNylonPluck(c, out, freq, when, durSec, vel) {
      var sq = c.createOscillator();
      var tri = c.createOscillator();
      var sqMix = c.createGain();
      var triMix = c.createGain();
      var env = c.createGain();
      sq.type = 'square';
      tri.type = 'triangle';
      sq.frequency.setValueAtTime(freq, when);
      tri.frequency.setValueAtTime(freq, when);
      sqMix.gain.value = 0.28;
      triMix.gain.value = 0.72;
      var peak = 0.082 * Math.max(0.15, vel);
      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(peak, when + 0.009);
      env.gain.exponentialRampToValueAtTime(0.0001, when + durSec);
      sq.connect(sqMix);
      tri.connect(triMix);
      if (typeof c.createBiquadFilter === 'function') {
        var lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1750, when);
        lp.frequency.exponentialRampToValueAtTime(620, when + durSec);
        sqMix.connect(lp);
        triMix.connect(lp);
        lp.connect(env);
      } else {
        sqMix.connect(env);
        triMix.connect(env);
      }
      env.connect(out);
      sq.start(when);
      tri.start(when);
      sq.stop(when + durSec + 0.03);
      tri.stop(when + durSec + 0.03);
    }

    function schedule8BitRimOrAgogo(c, out, styleId, stepIdx, when, vel) {
      var osc = c.createOscillator();
      var g = c.createGain();
      var isAgogo = styleId === 'mpb-esquina';
      osc.type = isAgogo ? 'triangle' : 'square';
      var baseF = isAgogo ? ((stepIdx % 4 === 0) ? 784 : 1046.5) : ((stepIdx % 6 === 0) ? 610 : 495);
      osc.frequency.setValueAtTime(baseF, when);
      osc.frequency.exponentialRampToValueAtTime(baseF * (isAgogo ? 0.99 : 0.72), when + 0.045);
      var dur = isAgogo ? 0.11 : 0.048;
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime((isAgogo ? 0.055 : 0.036) * vel, when + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      osc.connect(g);
      g.connect(out);
      osc.start(when);
      osc.stop(when + dur + 0.02);
    }

    function schedule8BitGanza(c, out, when, vel) {
      var buf = ensureGanzaNoiseBuffer(c);
      if (!buf) return;
      var src = c.createBufferSource();
      var g = c.createGain();
      src.buffer = buf;
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(0.024 * vel, when + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.048);
      if (typeof c.createBiquadFilter === 'function') {
        var bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 3900;
        bp.Q.value = 1.4;
        src.connect(bp);
        bp.connect(g);
      } else {
        src.connect(g);
      }
      g.connect(out);
      src.start(when);
      src.stop(when + 0.06);
    }

    function schedule8BitFluteLead(c, out, freq, when, durSec) {
      var osc = c.createOscillator();
      var sub = c.createOscillator();
      var lfo = c.createOscillator();
      var lfoGain = c.createGain();
      var g = c.createGain();
      osc.type = 'square';
      sub.type = 'sine';
      osc.frequency.setValueAtTime(freq, when);
      sub.frequency.setValueAtTime(freq, when);
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(5.1, when);
      lfoGain.gain.setValueAtTime(2.8, when);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfoGain.connect(sub.frequency);
      var sqG = c.createGain();
      var sinG = c.createGain();
      sqG.gain.value = 0.25;
      sinG.gain.value = 0.75;
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(0.062, when + 0.032);
      g.gain.setValueAtTime(0.052, when + durSec * 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, when + durSec);
      osc.connect(sqG);
      sub.connect(sinG);
      sqG.connect(g);
      sinG.connect(g);
      g.connect(out);
      lfo.start(when);
      osc.start(when);
      sub.start(when);
      lfo.stop(when + durSec + 0.04);
      osc.stop(when + durSec + 0.04);
      sub.stop(when + durSec + 0.04);
    }

    function scheduleChillBgmStep(c, absStep, when) {
      var st = getActiveChillStyleObj();
      var out = bgmWarmFilter || bgmBusGain || masterGain || c.destination;
      if (bgmWarmFilter && bgmWarmFilter.frequency) {
        bgmWarmFilter.frequency.setTargetAtTime(st.lowpassHz || 1920, when, 0.12);
      }
      var stepInBar = absStep % 16;
      var barIdx = Math.floor(absStep / 16);
      var chord = st.chords[barIdx % st.chords.length];
      var stepDur = (60 / st.bpm) / 4;
      var swingDelay = (stepInBar % 2 === 1) ? stepDur * (st.swing || 0.14) : 0;
      var t = when + swingDelay;

      // 1) NES Triangle Surdo / Zabumba / 7-String Bass
      var bVel = st.bassSteps[stepInBar] || 0;
      if (bVel > 0) {
        var useFifth = (stepInBar >= 6 && stepInBar !== 8) || (barIdx % 2 === 1 && stepInBar === 8);
        schedule8BitSurdoBass(c, out, useFifth ? chord.fifth : chord.bass, t, bVel);
      }

      // 2) Warm 8-Bit Nylon Violão / Rhodes / Cavaquinho Comping
      var cVel = st.compSteps[stepInBar] || 0;
      if (cVel > 0) {
        if (st.arpMode && stepInBar % 4 !== 0) {
          var arpNote = chord.notes[(stepInBar + barIdx) % chord.notes.length];
          schedule8BitNylonPluck(c, out, arpNote, t, stepDur * 2.8, cVel * 0.85);
        } else {
          for (var ni = 0; ni < Math.min(4, chord.notes.length); ni++) {
            schedule8BitNylonPluck(c, out, chord.notes[ni], t + ni * 0.013, stepDur * 3.4, cVel * (ni === 3 ? 0.95 : 0.78));
          }
        }
      }

      // 3) Soft 8-Bit Brazilian Tamborim Clave / Agogô & Whisper Ganzá
      var claveArr = (barIdx % 2 === 0) ? st.rimClaveA : st.rimClaveB;
      var rVel = claveArr[stepInBar] || 0;
      if (rVel > 0) {
        schedule8BitRimOrAgogo(c, out, st.id, stepInBar, t, rVel);
      }
      var sVel = st.shakerSteps[stepInBar] || 0;
      if (sVel > 0) {
        schedule8BitGanza(c, out, t, sVel);
      }

      // 4) Dreamy Lyrical MPB 8-Bit Flute Lead
      var melBar = st.melodyBars[barIdx % st.melodyBars.length];
      var melHz = melBar ? (melBar[stepInBar] || 0) : 0;
      if (melHz > 0) {
        schedule8BitFluteLead(c, out, melHz, t, stepDur * 3.8);
      }
    }

    function tickChillBgmScheduler() {
      if (!chillBgmPlaying || !enabled || typeof window === 'undefined') return;
      var c = ensureContext();
      if (!c) return;
      var st = getActiveChillStyleObj();
      var stepDur = (60 / st.bpm) / 4;
      if (chillBgmNextNoteSec < c.currentTime - 0.12) {
        chillBgmNextNoteSec = c.currentTime + 0.04;
      }
      while (chillBgmNextNoteSec < c.currentTime + 0.24) {
        scheduleChillBgmStep(c, chillBgmStep, chillBgmNextNoteSec);
        chillBgmNextNoteSec += stepDur;
        chillBgmStep += 1;
      }
    }

    function startChillBgm(styleOrPhase) {
      if (styleOrPhase !== undefined && styleOrPhase !== null) {
        if (typeof styleOrPhase === 'number' || /^[123]$/.test(String(styleOrPhase))) {
          chillBgmStyleId = resolveChillBgmStyle('auto', { phaseNum: Number(styleOrPhase) }).id;
        } else {
          chillBgmStyleId = resolveChillBgmStyle(String(styleOrPhase), {}).id;
        }
      }
      if (!enabled) return false;
      var wasPlaying = chillBgmPlaying;
      chillBgmPlaying = true;
      if (!wasPlaying) {
        chillBgmStartedAtMs = Date.now();
        chillBgmStep = 0;
      }
      if (typeof window !== 'undefined') {
        withReadyContext(function (c) {
          if (bgmBusGain) {
            bgmBusGain.gain.setTargetAtTime(chillBgmVolume, c.currentTime, 0.14);
          }
          if (!wasPlaying) {
            chillBgmNextNoteSec = c.currentTime + 0.05;
          }
          tickChillBgmScheduler();
        });
        if (!chillBgmTimer) {
          chillBgmTimer = window.setInterval(tickChillBgmScheduler, 85);
        }
      }
      return true;
    }

    function stopChillBgm() {
      chillBgmPlaying = false;
      if (chillBgmTimer && typeof window !== 'undefined') {
        window.clearInterval(chillBgmTimer);
      }
      chillBgmTimer = null;
      if (ctx && bgmBusGain) {
        try { bgmBusGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.16); } catch (_) {}
      }
      return false;
    }

    function setChillBgmPhase(phaseNum) {
      var target = resolveChillBgmStyle('auto', { phaseNum: Number(phaseNum) || 1 });
      chillBgmStyleId = target.id;
      return chillBgmStyleId;
    }

    function cycleChillBgmStyle() {
      var idx = MPB_8BIT_STYLES.findIndex(function (s) { return s.id === chillBgmStyleId; });
      var next = MPB_8BIT_STYLES[(idx + 1) % MPB_8BIT_STYLES.length];
      chillBgmStyleId = next.id;
      if (chillBgmPlaying) tickChillBgmScheduler();
      return chillBgmStyleId;
    }

    function getChillBeatPulse(nowMs) {
      if (!chillBgmPlaying || !enabled) return 0;
      var st = getActiveChillStyleObj();
      var tMs = Math.max(0, (Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now()) - (chillBgmStartedAtMs || 0));
      var beatPeriodMs = 60000 / st.bpm;
      var phase = (tMs % beatPeriodMs) / beatPeriodMs;
      return Math.round(Math.pow(0.5 + 0.5 * Math.cos(phase * Math.PI * 2), 1.6) * 1000) / 1000;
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

    function playMayaBark() {
      var c = ensureContext();
      if (!c) return;
      [0, 0.21].forEach(function (offset, idx) {
        var now = c.currentTime + offset;
        var osc = c.createOscillator();
        var sub = c.createOscillator();
        var filter = c.createBiquadFilter();
        var gain = c.createGain();
        osc.type = 'sawtooth';
        sub.type = 'triangle';
        var baseF = idx === 0 ? 310 : 345;
        osc.frequency.setValueAtTime(baseF * 0.86, now);
        osc.frequency.exponentialRampToValueAtTime(baseF * 1.48, now + 0.035);
        osc.frequency.exponentialRampToValueAtTime(baseF * 0.62, now + 0.14);
        sub.frequency.setValueAtTime(baseF * 0.45, now);
        sub.frequency.exponentialRampToValueAtTime(baseF * 0.34, now + 0.14);
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(idx === 0 ? 640 : 720, now);
        filter.Q.setValueAtTime(2.6, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.16, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        osc.connect(filter);
        sub.connect(filter);
        filter.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        sub.start(now);
        osc.stop(now + 0.17);
        sub.stop(now + 0.17);
      });
    }

    function playDanceBeatStep(danceId, stepIdx) {
      var c = ensureContext();
      if (!c) return;
      var i = Math.abs(Math.floor(Number(stepIdx) || 0));
      var now = c.currentTime;
      var scale = danceId === 'flow' ? [261.63, 293.66, 329.63, 392.00, 440.00]
        : danceId === 'wave' ? [220.00, 261.63, 329.63, 392.00, 523.25]
        : danceId === 'twirl' ? [329.63, 392.00, 440.00, 523.25, 659.25]
        : [196.00, 261.63, 293.66, 329.63, 392.00];
      // Warm rhythmic bass/woodblock pulse on beat 0/2 + gentle pentatonic chime
      if (i % 2 === 0) {
        var kick = c.createOscillator();
        var kGain = c.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(danceId === 'bounce' ? 148 : 118, now);
        kick.frequency.exponentialRampToValueAtTime(52, now + 0.09);
        kGain.gain.setValueAtTime(0.0001, now);
        kGain.gain.exponentialRampToValueAtTime(danceId === 'flow' ? 0.06 : 0.12, now + 0.008);
        kGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
        kick.connect(kGain);
        kGain.connect(c.destination);
        kick.start(now);
        kick.stop(now + 0.12);
      }
      var noteF = scale[i % scale.length];
      var wave = danceId === 'flow' || danceId === 'mirror' ? 'sine' : 'triangle';
      scheduleTone(c, noteF, danceId === 'flow' ? 0.42 : 0.19, danceId === 'flow' ? 0.055 : 0.075, wave, 0);
    }

    return {
      setEnabled: function (flag) {
        enabled = Boolean(flag);
        if (!enabled && chillBgmPlaying) stopChillBgm();
      },
      isEnabled: function () { return enabled; },
      playMorph: playMorph,
      playJump: playJump,
      playTone: playTone,
      playDrumNote: playDrumNote,
      playDrumMelody: playDrumMelody,
      playDiscovery: playDiscovery,
      playFanfare: playFanfare,
      playMayaYip: playMayaYip,
      playMayaBark: playMayaBark,
      playDanceBeatStep: playDanceBeatStep,
      startChillBgm: startChillBgm,
      stopChillBgm: stopChillBgm,
      toggleChillBgm: function (styleOrPhase) {
        if (chillBgmPlaying) return stopChillBgm();
        return startChillBgm(styleOrPhase);
      },
      setChillBgmPhase: setChillBgmPhase,
      setChillBgmStyle: function (styleId) {
        chillBgmStyleId = resolveChillBgmStyle(styleId, {}).id;
        return chillBgmStyleId;
      },
      cycleChillBgmStyle: cycleChillBgmStyle,
      setChillBgmVolume: function (vol) {
        chillBgmVolume = Math.max(0, Math.min(0.6, Number(vol) || 0));
        if (ctx && bgmBusGain && chillBgmPlaying) {
          try { bgmBusGain.gain.setTargetAtTime(chillBgmVolume, ctx.currentTime, 0.1); } catch (_) {}
        }
        return chillBgmVolume;
      },
      isChillBgmPlaying: function () { return chillBgmPlaying; },
      getChillBgmStyle: function () { return chillBgmStyleId; },
      getChillBeatPulse: getChillBeatPulse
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

  // Offline IndexedDB voice feedback store (audio + attached context screenshot + game telemetry, 100% local)
  var FEEDBACK_DB_NAME = 'paradise_explorer_feedback_v1';
  var FEEDBACK_ENTRY_STORE = 'entries';
  var FEEDBACK_AUDIO_STORE = 'audio';

  function openFeedbackDB() {
    return new Promise(function (resolve, reject) {
      if (typeof indexedDB === 'undefined') { reject(new Error('no-idb')); return; }
      var req = indexedDB.open(FEEDBACK_DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(FEEDBACK_ENTRY_STORE)) db.createObjectStore(FEEDBACK_ENTRY_STORE, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(FEEDBACK_AUDIO_STORE)) db.createObjectStore(FEEDBACK_AUDIO_STORE);
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function saveFeedbackEntry(entry, audioBlob) {
    return openFeedbackDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction([FEEDBACK_ENTRY_STORE, FEEDBACK_AUDIO_STORE], 'readwrite');
        tx.objectStore(FEEDBACK_ENTRY_STORE).put(entry);
        if (audioBlob) tx.objectStore(FEEDBACK_AUDIO_STORE).put(audioBlob, entry.id);
        tx.oncomplete = function () { db.close(); resolve(true); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      });
    });
  }

  function listFeedbackEntries() {
    return openFeedbackDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(FEEDBACK_ENTRY_STORE, 'readonly');
        var req = tx.objectStore(FEEDBACK_ENTRY_STORE).getAll();
        req.onsuccess = function () {
          db.close();
          var items = Array.isArray(req.result) ? req.result : [];
          items.sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });
          resolve(items);
        };
        req.onerror = function () { db.close(); reject(req.error); };
      });
    }).catch(function () { return []; });
  }

  function getFeedbackAudioBlob(entryId) {
    return openFeedbackDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(FEEDBACK_AUDIO_STORE, 'readonly');
        var req = tx.objectStore(FEEDBACK_AUDIO_STORE).get(entryId);
        req.onsuccess = function () { db.close(); resolve(req.result || null); };
        req.onerror = function () { db.close(); reject(req.error); };
      });
    }).catch(function () { return null; });
  }

  function deleteFeedbackEntry(entryId) {
    return openFeedbackDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction([FEEDBACK_ENTRY_STORE, FEEDBACK_AUDIO_STORE], 'readwrite');
        tx.objectStore(FEEDBACK_ENTRY_STORE).delete(entryId);
        tx.objectStore(FEEDBACK_AUDIO_STORE).delete(entryId);
        tx.oncomplete = function () { db.close(); resolve(true); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      });
    }).catch(function () { return false; });
  }

  function clearAllFeedbackEntries() {
    return openFeedbackDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction([FEEDBACK_ENTRY_STORE, FEEDBACK_AUDIO_STORE], 'readwrite');
        tx.objectStore(FEEDBACK_ENTRY_STORE).clear();
        tx.objectStore(FEEDBACK_AUDIO_STORE).clear();
        tx.oncomplete = function () { db.close(); resolve(true); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      });
    }).catch(function () { return false; });
  }

  function getFeedbackBatchKey(entries) {
    if (!Array.isArray(entries) || !entries.length) return '';
    return entries.map(function (e) { return e && e.id ? String(e.id) : ''; }).sort().join('|');
  }

  function buildFeedbackBundle(entries) {
    var list = Array.isArray(entries) ? entries.slice() : [];
    return {
      app: 'paraiso-lote',
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      count: list.length,
      entries: list
    };
  }

  function classifyFeedbackZone(pose) {
    if (!pose || !Number.isFinite(pose.x) || !Number.isFinite(pose.z)) return 'Lote Paraíso';
    var x = pose.x, z = pose.z;
    if (x <= -288 && x >= -386 && z >= -114 && z <= -58) return 'Salto do Rio das Flores';
    if (x <= -200 && x > -288 && z >= -168 && z <= -18) return 'Barragem PCH';
    if (z < 0 && x > -200) return 'Lago / Rio das Flores';
    if (Math.hypot(x - 100.15, z - 18.85) < 4.5) return 'Domo Geodésico';
    if (Math.hypot(x - 66.0, z - 22.55) < 4.5) return 'Domo de Telhas';
    if (Math.hypot(x - 62.64, z - 10.33) < 7.0) return 'Ateliê & Mandala';
    if (Math.hypot(x - 79.35, z - 9.75) < 6.5) return 'Casinha';
    if (Math.hypot(x - 70.65, z - 13.85) < 5.5) return 'Fogueira & Meia-Lua';
    if (Math.hypot(x - 100.75, z - 32.60) < 3.5) return 'Casinha da Maya';
    if (Math.hypot(x - 91.85, z - 22.75) < 9.5) return 'Casa A-Frame';
    return 'Lote Paraíso';
  }

  function getSceneHelpForPose(pose, opts, lang) {
    var o = opts || {};
    var isPt = lang !== 'en';
    if (o.mandala3dActive) {
      return {
        id: 'mandala-3d', emoji: '🌀', hasRouteGuide: false,
        title: isPt ? 'Arena da Mandala 3D' : '3D Mandala Arena',
        summary: isPt ? 'Desvie das pétalas ativas pulando no ritmo do prato giratório!' : 'Jump clear of active petals on the spinning Mandala turntable!',
        tips: isPt
          ? ['Pressione [Espaço] para pular entre as fatias seguras.', 'Use WASD ou Setas para acompanhar a rotação.', 'Clique em Sair para voltar ao Ateliê mantendo sua câmera.']
          : ['Press [Space] to jump across safe slices.', 'Use WASD or Arrows to follow the spin.', 'Click Exit to return to the Ateliê preserving your camera.']
      };
    }
    var x = pose && Number.isFinite(pose.x) ? pose.x : 95.25;
    var z = pose && Number.isFinite(pose.z) ? pose.z : 37.52;
    if (x <= -288 && x >= -386 && z >= -114 && z <= -58) {
      if (x > -312.5) {
        return {
          id: 'salto-marmitas', emoji: '⚠️', hasRouteGuide: true,
          title: isPt ? 'Salto das Marmitas (Lajeado)' : 'Marmitas Potholes',
          summary: isPt ? 'Os caldeirões circulares escuros são mortais! Atravesse pulando nas pedras secas em sequência.' : 'The dark circular potholes are lethal! Hop across the dry stepping stones in sequence.',
          tips: isPt
            ? ['Evite entrar nos anéis laranja tracejados (caldeirões fundos).', 'Use [W] + [Espaço] para pular de pedra em pedra seguindo as setas.', 'Se errar 2 ou mais vezes, as setas amarelas ficam fixas até você passar.']
            : ['Avoid stepping inside the dashed amber rings (deep potholes).', 'Use [W] + [Space] to hop stone-to-stone following the arrows.', 'After repeated misses, yellow arrows stay pinned until you clear it.']
        };
      }
      if (x > -334.5) {
        return {
          id: 'salto-intermediario', emoji: '🪨', hasRouteGuide: true,
          title: isPt ? 'Poço Intermediário' : 'Intermediate Pool',
          summary: isPt ? 'Pule entre as ilhas de basalto até a Beira da Fenda sem cair na água funda.' : 'Hop across the basalt islands to the Fenda ledge without falling in deep water.',
          tips: isPt
            ? ['O explorador ainda não nada em poços fundos (volta ao último apoio seguro).', 'Segure [Espaço] para abrir o salto até a próxima ilha.', 'Ative as setas guias abaixo para visualizar a sequência exata.']
            : ['The explorer cannot swim in deep pools yet (respawns on safe ledge).', 'Hold [Space] for full jump arc to the next island.', 'Toggle route arrows below to see the exact sequence.']
        };
      }
      if (x > -356.5) {
        return {
          id: 'salto-lagoa', emoji: '💧', hasRouteGuide: true,
          title: isPt ? 'Lagoa do Salto & Canal Lateral' : 'Salto Lagoon & Side Channel',
          summary: isPt ? 'Explore a prancha de mergulho, o toboágua natural e as pedras do canal lateral.' : 'Explore the diving shelf, natural water slide and side-channel stones.',
          tips: isPt
            ? ['Use as pedras laterais para contornar a lagoa funda.', 'Na prancha, você pode trocar para Tucano [C] para sobrevoar o cânion.', 'Clique abaixo para ligar as setas do canal lateral.']
            : ['Use the side stones to cross around the deep lagoon.', 'Switch to Toucan [C] to soar over the canyon.', 'Toggle arrows below for the side-channel path.']
        };
      }
      return {
        id: 'salto-veu-duplo', emoji: '🧗', hasRouteGuide: true,
        title: isPt ? 'Poço Inferior & Subida do Saltão' : 'Lower Pool & Saltão Climb',
        summary: isPt ? 'Suba os degraus de basalto ao lado do monólito até o topo ou admire do Mirante do Ofurô.' : 'Climb the basalt steps beside the monolith to the jump lip or view from the Ofurô overlook.',
        tips: isPt
          ? ['A rota segura começa na Base Molhada (-369.6, -78.0) e sobe pela direita.', 'Pule com [W] + [Espaço] degrau a degrau até a Laje do Salto.', 'O poço fundo faz respawn na margem seca — siga as setas amarelas.']
          : ['The safe route starts at the Wet Base (-369.6, -78.0) and climbs right.', 'Jump with [W] + [Space] step-by-step up to the Jump Lip.', 'Deep water respawns on dry rock — follow the yellow arrows.']
      };
    }
    if (x <= -195 && x > -288 && z >= -168 && z <= -18) {
      return {
        id: 'pch-barragem', emoji: '🧱', hasRouteGuide: true,
        title: isPt ? 'Barragem PCH & Vertedouro' : 'PCH Dam & Spillway',
        summary: isPt ? 'Caminhe pela crista e passarela da barragem até o acesso do Salto do Rio das Flores.' : 'Walk along the dam crest and pier toward the Salto trailhead.',
        tips: isPt
          ? ['Evite cair no reservatório fundo fora da passarela de concreto.', 'Use as setas guias para ver o caminho direto até as Marmitas.', 'Você também pode usar [C] para virar Tucano e voar pelo vale.']
          : ['Stay on the concrete walkway above the deep reservoir.', 'Enable route arrows to see the direct path to Marmitas.', 'Press [C] to morph into the Toucan and soar across the valley.']
      };
    }
    if (z < 0 && x > -195) {
      return {
        id: 'lago-rio', emoji: '🛶', hasRouteGuide: true,
        title: isPt ? 'Lago & Rio das Flores' : 'Lake & Rio das Flores',
        summary: isPt ? 'Navegue de caiaque a partir do cais de madeira ou sobrevoe a mata ciliar.' : 'Paddle the kayak from the wooden dock or soar over the riparian forest.',
        tips: isPt
          ? ['Fora do caiaque o explorador não nada na represa funda.', 'Siga as setas amarelas para voltar direto ao Cais do Caiaque.', 'Aproxime-se da ponta do cais para embarcar automaticamente.']
          : ['Outside the kayak the explorer cannot swim in the deep lake.', 'Follow the yellow arrows back to the Kayak Dock.', 'Walk to the dock tip to board automatically.']
      };
    }
    if (Math.hypot(x - 100.15, z - 18.85) < 4.8) {
      return {
        id: 'domo', emoji: '🥬', hasRouteGuide: false,
        title: isPt ? 'Domo Geodésico (Estufa 6 m)' : 'Geodesic Dome (6 m)',
        summary: isPt ? 'Explore os canteiros internos e as 5 figuras escondidas no mosaico trencadís!' : 'Explore the raised beds and 5 hidden figures on the trencadís mosaic wall!',
        tips: isPt
          ? ['Troque para Formiga [C] para passear sob as couves roxas e morangos.', 'Procure a borboleta, cogumelo, cacto, serpente e gatinho no mosaico [E].', 'Use [B] (Lupa) para ver insetos de perto.']
          : ['Morph into the Ant [C] to explore under giant kale and strawberries.', 'Find the butterfly, toadstool, cactus, serpent & cat on the mosaic [E].', 'Use [B] (Loupe) to inspect insects up close.']
      };
    }
    if (Math.hypot(x - 62.64, z - 10.33) < 7.2) {
      return {
        id: 'atelie', emoji: '🥁', hasRouteGuide: false,
        title: isPt ? 'Ateliê & Portal da Mandala' : 'Ateliê & Mandala Portal',
        summary: isPt ? 'Gire a mandala colorida na parede ou entre no minijogo 3D!' : 'Spin the colorful wall mandala or step into the 3D mini-game!',
        tips: isPt
          ? ['Pressione [R] perto da mandala para girá-la e ouvir as notas.', 'Pressione [E] para entrar na Arena da Mandala 3D.', 'Ao sair da arena sua câmera 3ª pessoa é preservada.']
          : ['Press [R] near the mandala to spin and play notes.', 'Press [E] to enter the 3D Mandala Arena.', 'Exiting preserves your 3rd-person camera.']
      };
    }
    if (Math.hypot(x - 79.35, z - 9.75) < 6.8) {
      return {
        id: 'casinha', emoji: '🎃', hasRouteGuide: false,
        title: isPt ? 'Casinha & Horta Oeste' : 'Little House & West Garden',
        summary: isPt ? 'Confira as abóboras e morangas da roça e siga a trilha oeste para o Cais do Caiaque.' : 'Check the pumpkin patch and take the west trail down to the Kayak Dock.',
        tips: isPt
          ? ['Aproxime-se das plantas e placas para abrir detalhes com [E].', 'A trilha à esquerda desce direto até o caiaque no Rio das Flores.', 'Use o microfone 🎙 acima da Lupa para registrar sugestões com screenshot.']
          : ['Walk close to plants/plaques to open details with [E].', 'The trail on the left descends straight to the kayak dock.', 'Use the 🎙 mic above Loupe to save feedback with a screenshot.']
      };
    }
    return {
      id: 'casa', emoji: '🏡', hasRouteGuide: false,
      title: isPt ? 'Casa A-Frame & Lote Paraíso' : 'Casa A-Frame & Paradise Lot',
      summary: isPt ? 'Você está na área central do lote — explore livremente, chame a Maya ou escolha uma fase!' : 'You are in the heart of the lot — roam freely, call Maya, or pick a stage!',
      tips: isPt
        ? ['Use WASD / Setas para levantar da escada e explorar (Espaço pula; duplo W corre).', 'Chame a Maya com [F] para truques, carona e pistas.', 'Use 🎯 no topo para ir direto à Barragem, Caiaque ou Salto do Rio das Flores.']
        : ['Use WASD / Arrows to stand up and explore (Space jumps; double-W sprints).', 'Call Maya with [F] for tricks, rides and clues.', 'Use 🎯 at the top to jump straight to the Dam, Kayak or Salto.']
    };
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
    var onSetBuilderMode = config.onSetBuilderMode || function () {};
    var unifiedMode = config.unifiedMode !== false;
    var announce = config.announce || function () {};

    var browserLang = (typeof navigator !== 'undefined' && String(navigator.language || '').toLowerCase().startsWith('pt')) ? 'pt' : 'en';
    var state = loadGameState(typeof window !== 'undefined' ? window.localStorage : null, browserLang);
    var toyAudio = createToyAudio();
    toyAudio.setEnabled(state.soundEnabled);

    var active = false;
    var mayaEngaged = false;
    var outfitDrawerOpen = false;
    var headlampOn = false;
    var opticsLightMode = 'off'; // 'off' | 'torch' | 'nightvision'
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

    var btnMandala3d = el('button', { type: 'button', className: 'pg-pill pg-pill-mandala', 'aria-pressed': 'false', hidden: true });
    btnMandala3d.appendChild(el('span', { 'aria-hidden': 'true' }, '🌀'));
    var mandala3dBtnLabel = el('span', null, '');
    btnMandala3d.appendChild(mandala3dBtnLabel);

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

    if (!unifiedMode) {
      topRight.appendChild(btnMenu);
      topRight.appendChild(btnTime);
      topRight.appendChild(btnSound);
      topRight.appendChild(btnLang);
    } else {
      btnExit.hidden = true;
      btnTime.hidden = true;
      btnSound.hidden = true;
      btnLang.hidden = true;
      questChip.hidden = true;
      topBar.classList.add('is-unified-top');
    }
    topBar.appendChild(topLeft);
    topBar.appendChild(topRight);
    root.appendChild(topBar);

    // Compact Single-Pill Character Selector (collapses wide strip & hides in Diorama mode!)
    function makeCreatureIconNode(cid, fallbackEmoji) {
      if (cid === 'toucan' || cid === 'toad') {
        var ns = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('width', '16');
        svg.setAttribute('height', '16');
        svg.setAttribute('aria-hidden', 'true');
        svg.style.display = 'inline-block';
        svg.style.verticalAlign = '-3px';
        if (cid === 'toucan') {
          var body = document.createElementNS(ns, 'ellipse');
          body.setAttribute('cx', '9'); body.setAttribute('cy', '14'); body.setAttribute('rx', '5.5'); body.setAttribute('ry', '6.2'); body.setAttribute('fill', '#0f172a');
          var breast = document.createElementNS(ns, 'ellipse');
          breast.setAttribute('cx', '11'); breast.setAttribute('cy', '12.5'); breast.setAttribute('rx', '3.0'); breast.setAttribute('ry', '3.8'); breast.setAttribute('fill', '#fbbf24');
          var beak = document.createElementNS(ns, 'path');
          beak.setAttribute('d', 'M12 8.5 Q19 8 22 11.5 Q18 13.8 12.5 12.5 Z'); beak.setAttribute('fill', '#f97316');
          var tip = document.createElementNS(ns, 'circle');
          tip.setAttribute('cx', '20.5'); tip.setAttribute('cy', '11.2'); tip.setAttribute('r', '1.4'); tip.setAttribute('fill', '#0f172a');
          var eye = document.createElementNS(ns, 'circle');
          eye.setAttribute('cx', '10.8'); eye.setAttribute('cy', '9.6'); eye.setAttribute('r', '1.1'); eye.setAttribute('fill', '#ffffff');
          svg.appendChild(body); svg.appendChild(breast); svg.appendChild(beak); svg.appendChild(tip); svg.appendChild(eye);
        } else {
          var tBody = document.createElementNS(ns, 'ellipse');
          tBody.setAttribute('cx', '12'); tBody.setAttribute('cy', '14.5'); tBody.setAttribute('rx', '7.2'); tBody.setAttribute('ry', '5.0'); tBody.setAttribute('fill', '#785735');
          var tSpot = document.createElementNS(ns, 'ellipse');
          tSpot.setAttribute('cx', '11'); tSpot.setAttribute('cy', '13.5'); tSpot.setAttribute('rx', '3.5'); tSpot.setAttribute('ry', '2.0'); tSpot.setAttribute('fill', '#a17c50');
          var tEyeL = document.createElementNS(ns, 'circle');
          tEyeL.setAttribute('cx', '16.5'); tEyeL.setAttribute('cy', '10.5'); tEyeL.setAttribute('r', '2.0'); tEyeL.setAttribute('fill', '#eab308');
          var tPup = document.createElementNS(ns, 'circle');
          tPup.setAttribute('cx', '17.0'); tPup.setAttribute('cy', '10.5'); tPup.setAttribute('r', '0.9'); tPup.setAttribute('fill', '#0f172a');
          var tLeg = document.createElementNS(ns, 'path');
          tLeg.setAttribute('d', 'M7 17.5 Q4 19.5 6.5 20.5 L10 19.5 Z'); tLeg.setAttribute('fill', '#5c4125');
          svg.appendChild(tLeg); svg.appendChild(tBody); svg.appendChild(tSpot); svg.appendChild(tEyeL); svg.appendChild(tPup);
        }
        return svg;
      }
      return el('span', { 'aria-hidden': 'true' }, fallbackEmoji);
    }

    var morphDock = el('div', { className: 'pg-morph-dock', role: 'group', 'aria-label': 'Transform organism' });
    var morphToggleBtn = el('button', { type: 'button', className: 'pg-morph-btn pg-morph-toggle', 'aria-expanded': 'false', 'aria-haspopup': 'listbox' });
    var morphToggleIcon = el('span', { className: 'pg-morph-toggle-icon' });
    var morphToggleLabel = el('span', null, '');
    morphToggleBtn.appendChild(morphToggleIcon);
    morphToggleBtn.appendChild(morphToggleLabel);
    morphToggleBtn.appendChild(el('span', { 'aria-hidden': 'true' }, ' ▾'));
    var morphMenu = el('div', { className: 'pg-morph-menu', role: 'listbox', hidden: true });
    morphToggleBtn.addEventListener('click', function () {
      var open = morphMenu.hidden;
      morphMenu.hidden = !open;
      morphToggleBtn.setAttribute('aria-expanded', String(open));
    });
    var morphBtns = {};
    CREATURES.forEach(function (creature) {
      var btn = el('button', {
        type: 'button',
        className: 'pg-morph-btn pg-morph-item',
        role: 'option',
        'data-creature-id': creature.id,
        'aria-pressed': String(state.creatureId === creature.id)
      });
      btn.appendChild(makeCreatureIconNode(creature.id, creature.emoji));
      var nm = el('span', null, creature.name[state.lang]);
      btn.appendChild(nm);
      btn.addEventListener('click', function () {
        if (mandala3dActive && creature.id !== 'toad' && creature.id !== 'ant' && creature.id !== 'caterpillar') {
          showShortMayaToast(state.lang === 'pt' ? 'Na Arena Mandala use o Sapo Cururu!' : 'Use the Toad inside Mandala Arena!');
          return;
        }
        var lock = getCreatureLockReason(creature.id, state, getSunHour());
        if (lock) {
          showShortMayaToast('🔒 ' + lock[state.lang]);
          return;
        }
        morphMenu.hidden = true;
        morphToggleBtn.setAttribute('aria-expanded', 'false');
        if (creature.id === 'explorer' && !state.thirdPerson) {
          toggleThirdPerson(true);
        }
        applyCreature(creature.id, true);
      });
      morphMenu.appendChild(btn);
      morphBtns[creature.id] = { btn: btn, label: nm };
    });
    // Per-creature physical max scales (Butterfly up to 50 cm, Toad up to 1.0 m Maya-sized, enlarged Ant & Caterpillar!)
    var CREATURE_SIZE_BOUNDS = {
      ant: { baseCm: 0.8, min: 0.5, max: 12.0 },
      caterpillar: { baseCm: 5.0, min: 0.6, max: 6.0 },
      bee: { baseCm: 1.5, min: 0.5, max: 6.0 },
      butterfly: { baseCm: 11.0, min: 0.6, max: 4.55 },
      toad: { baseCm: 15.0, min: 0.7, max: 6.67 },
      toucan: { baseCm: 48.0, min: 0.7, max: 2.1 },
      maya: { baseCm: 95.0, min: 0.75, max: 1.35 },
      explorer: { baseCm: 122.0, min: 0.85, max: 1.2 },
      ghost: { baseCm: 170.0, min: 0.8, max: 1.3 }
    };
    var creatureSizeMap = {};
    function getActiveCreatureScale(cid) {
      if (mandala3dActive) return 1.0;
      var bounds = CREATURE_SIZE_BOUNDS[cid] || { baseCm: 25, min: 0.7, max: 2.0 };
      var raw = Number(creatureSizeMap[cid]);
      if (!Number.isFinite(raw) || raw <= 0) return 1.0;
      return Math.max(bounds.min, Math.min(bounds.max, raw));
    }
    function formatCreaturePhysicalSize(cid, mult) {
      var bounds = CREATURE_SIZE_BOUNDS[cid] || { baseCm: 25 };
      var cm = bounds.baseCm * mult;
      var sizeStr = cm >= 99.5 ? ((cm / 100).toFixed(2).replace(/\.00$/, '') + ' m')
        : (cm < 3 ? (cm.toFixed(1) + ' cm') : (Math.round(cm) + ' cm'));
      return sizeStr + ' (' + mult.toFixed(1) + '×)';
    }
    var morphScaleRow = el('div', { className: 'pg-morph-scale-row' });
    morphScaleRow.addEventListener('click', function (ev) { ev.stopPropagation(); });
    morphScaleRow.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });
    var morphScaleTop = el('div', { className: 'pg-morph-scale-head' });
    var morphScaleLabel = el('span', { className: 'pg-morph-scale-label' }, '📏 Escala: Natural');
    var morphScaleReset = el('button', { type: 'button', className: 'pg-btn-mini', title: 'Tamanho natural (1×)' }, '1×');
    morphScaleTop.appendChild(morphScaleLabel);
    morphScaleTop.appendChild(morphScaleReset);
    var morphScaleSlider = document.createElement('input');
    morphScaleSlider.type = 'range';
    morphScaleSlider.min = '0.6';
    morphScaleSlider.max = '6.0';
    morphScaleSlider.step = '0.1';
    morphScaleSlider.value = '1.0';
    morphScaleSlider.className = 'pg-morph-scale-slider';
    morphScaleSlider.setAttribute('aria-label', 'Tamanho do avatar 3D');
    function syncMorphScaleUi() {
      var cid = state.creatureId || 'ghost';
      var bounds = CREATURE_SIZE_BOUNDS[cid] || { baseCm: 25, min: 0.7, max: 2.0 };
      var mult = getActiveCreatureScale(cid);
      morphScaleSlider.min = String(bounds.min);
      morphScaleSlider.max = String(bounds.max);
      morphScaleSlider.value = String(mult);
      morphScaleLabel.textContent = '📏 ' + formatCreaturePhysicalSize(cid, mult);
    }
    morphScaleSlider.addEventListener('input', function () {
      var cid = state.creatureId || 'ghost';
      creatureSizeMap[cid] = Number(morphScaleSlider.value) || 1.0;
      syncMorphScaleUi();
      if (!state.thirdPerson && cid !== 'ghost') toggleThirdPerson(true);
      applyCreature(cid, false);
    });
    morphScaleReset.addEventListener('click', function () {
      var cid = state.creatureId || 'ghost';
      creatureSizeMap[cid] = 1.0;
      syncMorphScaleUi();
      applyCreature(cid, false);
    });
    morphScaleRow.appendChild(morphScaleTop);
    morphScaleRow.appendChild(morphScaleSlider);
    morphMenu.appendChild(morphScaleRow);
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

    var btnOutfitToggle = el('button', {
      type: 'button',
      className: 'pg-morph-btn pg-cam-btn',
      'aria-pressed': 'false',
      title: 'Roupas do Explorador',
      hidden: state.creatureId !== 'explorer'
    }, '👕');
    btnOutfitToggle.addEventListener('click', function () {
      outfitDrawerOpen = !outfitDrawerOpen;
      btnOutfitToggle.setAttribute('aria-pressed', String(outfitDrawerOpen));
      outfitDock.hidden = morphDock.hidden || state.creatureId !== 'explorer' || !outfitDrawerOpen;
    });

    var btnHeadlamp = el('button', {
      type: 'button',
      className: 'pg-morph-btn pg-cam-btn pg-headlamp-btn',
      'aria-pressed': 'false',
      title: 'Lanterna de Cabeça [H]',
      hidden: state.creatureId !== 'explorer'
    }, '🔦');
    function toggleHeadlamp() {
      headlampOn = !headlampOn;
      btnHeadlamp.setAttribute('aria-pressed', String(headlampOn));
      btnHeadlamp.classList.toggle('is-lit', headlampOn);
      var vwH = getViewer();
      if (vwH && typeof vwH.setHeadlampEnabled === 'function') vwH.setHeadlampEnabled(headlampOn);
      toyAudio.playMorph(headlampOn ? 780 : 440);
      showShortMayaToast(headlampOn
        ? ('🔦 ' + (state.lang === 'pt' ? 'Lanterna de cabeça ligada! Explore o lote à noite.' : 'Headlamp ON! Explore the lot at night.'))
        : ('🔦 ' + (state.lang === 'pt' ? 'Lanterna de cabeça desligada.' : 'Headlamp OFF.')));
    }
    btnHeadlamp.addEventListener('click', toggleHeadlamp);

    if (unifiedMode) {
      btnOptics.hidden = true;
      btnMenu.className = 'pg-morph-btn pg-cam-btn pg-pill-album';
    }
    morphDock.appendChild(morphToggleBtn);
    morphDock.appendChild(btnOutfitToggle);
    morphDock.appendChild(btnHeadlamp);
    if (!unifiedMode) morphDock.appendChild(btnOptics);
    morphDock.appendChild(btnCamMode);
    if (unifiedMode) morphDock.appendChild(btnMenu);
    morphDock.appendChild(morphMenu);
    root.appendChild(morphDock);

    // Translucent outfit switcher for the unisex Explorador Mirim (toggled cleanly via 👕)
    var outfitDock = el('div', {
      className: 'pg-outfit-dock',
      role: 'group',
      'aria-label': tr('outfitDockLabel'),
      hidden: true
    });
    var outfitBtns = {};
    EXPLORER_OUTFITS.forEach(function (outfit) {
      var oBtn = el('button', {
        type: 'button',
        className: 'pg-outfit-btn',
        'data-outfit-id': outfit.id,
        'aria-pressed': String(getExplorerOutfit(state.explorerOutfit).id === outfit.id),
        title: outfit.desc[state.lang]
      });
      oBtn.appendChild(el('span', { 'aria-hidden': 'true' }, outfit.emoji));
      var oNm = el('span', null, outfit.name[state.lang]);
      oBtn.appendChild(oNm);
      oBtn.addEventListener('click', function () {
        applyExplorerOutfit(outfit.id, true);
      });
      outfitDock.appendChild(oBtn);
      outfitBtns[outfit.id] = { btn: oBtn, label: oNm };
    });
    root.appendChild(outfitDock);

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
    var opticsLockBtn = el('button', { type: 'button', className: 'pg-btn-mini', 'aria-pressed': 'false' }, '🎯 Fixar [L]');
    var opticsTorchBtn = el('button', { type: 'button', className: 'pg-btn-mini', 'aria-pressed': 'false' }, '🔦 Luz [H]');
    var opticsNvBtn = el('button', { type: 'button', className: 'pg-btn-mini', 'aria-pressed': 'false' }, '🟢 Noturno [N]');
    var opticsSnapBtn = el('button', { type: 'button', className: 'pg-btn-mini is-ride' }, '📸 Foto [P]');
    var opticsCloseBtn = el('button', { type: 'button', className: 'pg-btn-mini' }, '✕');
    opticsBar.appendChild(opticsTitle);
    opticsBar.appendChild(opticsSwapBtn);
    opticsBar.appendChild(opticsZoomOut);
    opticsBar.appendChild(opticsZoomIn);
    opticsBar.appendChild(opticsTorchBtn);
    opticsBar.appendChild(opticsNvBtn);
    opticsBar.appendChild(opticsLockBtn);
    opticsBar.appendChild(opticsSnapBtn);
    opticsBar.appendChild(opticsCloseBtn);
    opticsOverlay.appendChild(opticsRing);
    opticsOverlay.appendChild(opticsBar);
    root.appendChild(opticsOverlay);

    function setOpticsLight(nextMode) {
      opticsLightMode = (opticsLightMode === nextMode) ? 'off' : nextMode;
      var v = getViewer();
      if (v && typeof v.setOpticsLightMode === 'function') v.setOpticsLightMode(opticsLightMode);
      syncOpticsUi();
    }
    opticsTorchBtn.addEventListener('click', function () { setOpticsLight('torch'); });
    opticsNvBtn.addEventListener('click', function () { setOpticsLight('nightvision'); });

    function syncOpticsUi() {
      var v = getViewer();
      if (!opticsMode) {
        opticsLightMode = 'off';
        opticsOverlay.hidden = true;
        opticsOverlay.classList.remove('is-binoculars', 'is-loupe', 'is-night-vision');
        btnOptics.setAttribute('aria-pressed', 'false');
        opticsLockBtn.setAttribute('aria-pressed', 'false');
        opticsLockBtn.classList.remove('is-locked-target');
        opticsTorchBtn.setAttribute('aria-pressed', 'false');
        opticsNvBtn.setAttribute('aria-pressed', 'false');
        if (v && typeof v.setOpticsLightMode === 'function') v.setOpticsLightMode('off');
        if (v && typeof v.clearOpticsTargetLock === 'function') v.clearOpticsTargetLock();
        if (v && typeof v.setOpticalZoom === 'function') v.setOpticalZoom(1.0);
        return;
      }
      opticsOverlay.hidden = false;
      opticsOverlay.classList.toggle('is-binoculars', opticsMode === 'binoculars');
      opticsOverlay.classList.toggle('is-loupe', opticsMode === 'loupe');
      opticsOverlay.classList.toggle('is-night-vision', opticsLightMode === 'nightvision');
      if (v && typeof v.setOpticsLightMode === 'function') v.setOpticsLightMode(opticsLightMode);
      buildOpticsMask(opticsMode);
      btnOptics.setAttribute('aria-pressed', 'true');
      var isPt = state.lang === 'pt';
      var lockInfo = (v && typeof v.getOpticsTargetLock === 'function') ? v.getOpticsTargetLock() : { locked: false, label: '' };
      opticsTitle.textContent = (opticsMode === 'binoculars' ? '🔭 ' + (isPt ? 'Binóculo' : 'Binoculars') : '🔍 ' + (isPt ? 'Lupa' : 'Loupe')) + ' ' + opticsZoomLevel.toFixed(1) + '×';
      opticsSwapBtn.textContent = opticsMode === 'binoculars' ? ('🔍 ' + (isPt ? 'Lupa' : 'Loupe')) : ('🔭 ' + (isPt ? 'Binóculo' : 'Binoculars'));
      opticsTorchBtn.textContent = '🔦 ' + (isPt ? 'Luz [H]' : 'Light [H]');
      opticsTorchBtn.setAttribute('aria-pressed', String(opticsLightMode === 'torch'));
      opticsNvBtn.textContent = '🟢 ' + (isPt ? 'Noturno [N]' : 'Night [N]');
      opticsNvBtn.setAttribute('aria-pressed', String(opticsLightMode === 'nightvision'));
      opticsLockBtn.setAttribute('aria-pressed', String(Boolean(lockInfo && lockInfo.locked)));
      opticsLockBtn.classList.toggle('is-locked-target', Boolean(lockInfo && lockInfo.locked));
      opticsLockBtn.textContent = (lockInfo && lockInfo.locked)
        ? ('🎯 ' + String(lockInfo.label || '').slice(0, 16) + ' [L]')
        : ('🎯 ' + (isPt ? 'Observar Ave [L]' : 'Lock Bird [L]'));
      opticsSnapBtn.textContent = '📸 ' + (isPt ? 'Foto [P]' : 'Photo [P]');
      if (v && typeof v.setOpticalZoom === 'function') v.setOpticalZoom(opticsZoomLevel);
    }

    function toggleOpticsLock() {
      var v = getViewer();
      if (!v || typeof v.toggleOpticsTargetLock !== 'function') return;
      var res = v.toggleOpticsTargetLock();
      syncOpticsUi();
      if (res && res.locked) {
        showShortMayaToast('🎯 ' + (state.lang === 'pt'
          ? ('Observando ' + res.label + '! Caminhe devagar [W] para se aproximar sem perdê-lo de vista.')
          : ('Locked onto ' + res.label + '! Walk slowly [W] to get closer while tracking.')));
      } else {
        showShortMayaToast(state.lang === 'pt' ? '🔭 Rastreamento livre no binóculo.' : '🔭 Free binoculars aim.');
      }
    }

    function toggleOptics(forcedKind) {
      if (!forcedKind && activeModal) {
        showShortMayaToast(state.lang === 'pt' ? 'Aperte [E] para fechar os detalhes antes do binóculo.' : 'Press [E] to close details before binoculars.');
        return;
      }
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
    opticsLockBtn.addEventListener('click', toggleOpticsLock);
    opticsSnapBtn.addEventListener('click', captureObservationPhoto);
    opticsCloseBtn.addEventListener('click', function () { opticsMode = ''; syncOpticsUi(); });

    function applyStageJump(stageId) {
      var v = getViewer();
      if (!v) return;
      closeModal();
      closeBuildPanel();
      if (stageId === 'front-stairs-kid') {
        enterWalkMode({ skipDefaultFocus: true });
        state = Object.assign({}, state, { thirdPerson: true });
        persist();
        if (typeof v.setThirdPersonMode === 'function') v.setThirdPersonMode(true);
        applyCreature('explorer', false);
        if (typeof v.seatExplorerOnFrontStairs === 'function') v.seatExplorerOnFrontStairs();
        showShortMayaToast('🪜 ' + (state.lang === 'pt'
          ? 'Sentado na escada em frente à Casa A-Frame! Use WASD/Setas ou Espaço para levantar.'
          : 'Seated on the steps in front of Casa A-Frame! Press WASD/Arrows or Space to stand up.'));
      } else if (stageId === 'sunset-butterfly') {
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
      } else if (stageId === 'dome-mosaic-mystery') {
        startDomeMosaicMystery();
      } else if (stageId === 'star-puzzle') {
        startStarPuzzleGame();
      } else if (stageId === 'tile-dome-build') {
        openBuildPanel();
      } else if (stageId === 'fire-pit') {
        setViewMode('diorama');
        if (typeof v.focusWorldPoint === 'function') v.focusWorldPoint(70.65, 13.85, 5.5, { syncBothModes: true });
        showShortMayaToast('🔥 ' + (state.lang === 'pt' ? 'Fogueira & Meia-Lua com o círculo completo de pedras!' : 'Campfire & Half-Moon with complete closed stone ring!'));
      } else if (stageId === 'mandalas') {
        gotoAtelieMandalaPortal();
      } else if (stageId === 'mandala-3d' || stageId === 'mandala-islands') {
        openMandala3dArena('survival', true);
      } else if (stageId === 'waimiri-labyrinth') {
        gotoHouseJamaxiCorner(false);
      } else if (stageId === 'yoga-bambu') {
        openInWorldYoga('yoga');
      }
      syncStaticLabels();
    }

    function applyExperienceMode(modeId, announceIt) {
      var mode = getExperienceMode(modeId);
      state = setExperienceModeState(state, mode.id);
      persist();
      closeModal();
      var v = getViewer();
      if (mode.id === 'builder') {
        onSetBuilderMode(true);
        openBuildPanel();
      } else {
        onSetBuilderMode(false);
        closeBuildPanel();
        if (mode.id === 'explorer') {
          enterWalkMode({ skipDefaultFocus: true });
          if (state.creatureId !== 'explorer') {
            state = Object.assign({}, state, { thirdPerson: true });
            persist();
            if (v && typeof v.setThirdPersonMode === 'function') v.setThirdPersonMode(true);
            applyCreature('explorer', false);
          }
        } else if (mode.id === 'naturalist') {
          enterWalkMode({ skipDefaultFocus: true });
          if (!opticsMode) toggleOptics('binoculars');
        } else if (mode.id === 'astronomer') {
          state = Object.assign({}, state, { constellationsUnlocked: true });
          persist();
          enterWalkMode({ skipDefaultFocus: true });
          setSunHour(21.75);
          if (v && typeof v.setShowConstellations === 'function') v.setShowConstellations(true);
        } else if (mode.id === 'gamer') {
          enterWalkMode({ skipDefaultFocus: true });
        }
      }
      syncStaticLabels();
      if (announceIt) {
        var msg = mode.emoji + ' ' + (state.lang === 'pt' ? 'Modo ' : 'Mode: ') + mode.title[state.lang] + ' — ' + mode.desc[state.lang];
        showShortMayaToast(msg);
      }
    }

    // Sense readout pill (shows real eye height & pace + Giant Kale quick jump for Ant/Caterpillar)
    var senseBadge = el('div', { className: 'pg-sense-badge', 'aria-live': 'polite' });
    var senseText = el('span', null, '');
    var kaleBtn = el('button', { type: 'button', className: 'pg-kale-btn', hidden: true }, '');
    var mosaicPill = el('button', { type: 'button', className: 'pg-mosaic-pill', hidden: true }, '');
    var pollenPill = el('span', { className: 'pg-pollen-pill', hidden: true }, '');
    var sunsetAltPill = el('span', { className: 'pg-sunset-alt-pill', hidden: true }, '');
    var flowerBtn = el('button', { type: 'button', className: 'pg-flower-btn', hidden: true }, '');
    var perchBtn = el('button', { type: 'button', className: 'pg-flower-btn', hidden: true }, '');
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

    function isOutsideCoreLot(pose) {
      if (!pose || !Number.isFinite(pose.x) || !Number.isFinite(pose.z)) return false;
      // Core Paraíso lot + immediate Kayak Dock approach vs Dam / Apron / Salto / Marmitas
      return pose.x < -80 || pose.x > 165 || pose.z < -60 || pose.z > 120;
    }

    function renderPacManMap(pose, mayaPose) {
      if (!miniMapOpen || !miniMapCanvas) return;
      miniMapWrap.hidden = Boolean(activeModal || buildOpen || opticsMode);
      if (miniMapWrap.hidden) return;
      var ctx = miniMapCanvas.getContext('2d');
      if (!ctx) return;
      var W = miniMapCanvas.width, H = miniMapCanvas.height;
      // Switch minimap automatically to Water World / Barragem / Salto when exploring outside the lot!
      if (pose && Number.isFinite(pose.x) && pose.x < -110) {
        var wwMinX = -392, wwMaxX = -184, wwMinZ = -118, wwMaxZ = -56;
        function wx(m) { return ((m - wwMinX) / (wwMaxX - wwMinX)) * W; }
        function wz(m) { return ((m - wwMinZ) / (wwMaxZ - wwMinZ)) * H; }
        ctx.fillStyle = '#04101c';
        ctx.fillRect(0, 0, W, H);
        // River / Reservoir channel & Dam crest
        ctx.fillStyle = 'rgba(14, 116, 144, 0.42)';
        ctx.fillRect(wx(-205), wz(-114), wx(-184) - wx(-205), wz(-64) - wz(-114));
        ctx.fillStyle = 'rgba(16, 185, 129, 0.34)';
        var poolsWW = [
          [-298.5, -85.0, 6.4, 5.2], [-323.5, -89.0, 9.0, 9.4],
          [-346.5, -90.2, 11.0, 11.4], [-370.4, -92.6, 12.4, 13.2],
          [-363.5, -69.5, 13.5, 5.6]
        ];
        poolsWW.forEach(function (pl) {
          ctx.beginPath();
          ctx.ellipse(wx(pl[0]), wz(pl[1]), Math.max(2, (pl[2] / (wwMaxX - wwMinX)) * W), Math.max(2, (pl[3] / (wwMaxZ - wwMinZ)) * H), 0, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(wx(-205), wz(-114)); ctx.lineTo(wx(-205), wz(-64)); ctx.stroke();
        // Hero Monolith (Saltão) & staircase
        ctx.fillStyle = 'rgba(180, 130, 95, 0.85)';
        ctx.fillRect(wx(-369), wz(-82), Math.max(4, wx(-356) - wx(-369)), Math.max(3, wz(-75) - wz(-82)));
        ctx.fillStyle = '#fde047';
        var pxW = wx(pose.x), pzW = wz(pose.z);
        var angW = Math.atan2(-Math.cos(pose.yawRad || 0), Math.sin(pose.yawRad || 0));
        var mW = 0.42 + Math.sin(Date.now() * 0.01) * 0.14;
        ctx.beginPath();
        ctx.moveTo(pxW, pzW);
        ctx.arc(pxW, pzW, 5.0, angW + mW, angW + Math.PI * 2 - mW);
        ctx.closePath();
        ctx.fill();
        return;
      }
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
    var activePoraoHatch = false;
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
    var activePerchCandidate = null;
    var admiredPerchIds = {};
    function performPerchAndAdmire() {
      var v = getViewer();
      if (!v || !activePerchCandidate || typeof v.perchAt !== 'function') return false;
      if (!state.thirdPerson) toggleThirdPerson(true);
      v.perchAt(activePerchCandidate.x, activePerchCandidate.liftM, activePerchCandidate.z);
      ensureSoundActiveForInstrument();
      if (typeof toyAudio.playTone === 'function') {
        toyAudio.playTone(523.25, 0.45, 0.09, 'sine', 0);
        toyAudio.playTone(659.25, 0.55, 0.08, 'sine', 0.14);
        toyAudio.playTone(783.99, 0.70, 0.08, 'sine', 0.28);
      }
      var isFirstAdmire = !admiredPerchIds[activePerchCandidate.id];
      if (isFirstAdmire) {
        admiredPerchIds[activePerchCandidate.id] = true;
        state = awardStars(state, 1);
        persist();
      }
      showShortMayaToast(activePerchCandidate.icon + ' ' + (state.lang === 'pt'
        ? ('Pousou em ' + activePerchCandidate.label + (isFirstAdmire ? ' (+1 ★ Admiração!)' : '') + ' — arraste o mouse para contemplar em 360° ou aperte [Espaço] para voar.')
        : ('Perched on ' + activePerchCandidate.label + (isFirstAdmire ? ' (+1 ★ Admire!)' : '') + ' — drag to admire in 360° or press [Space] to fly.')));
      updateProximityAndQuest();
      return true;
    }
    perchBtn.addEventListener('click', performPerchAndAdmire);
    senseBadge.appendChild(senseText);
    senseBadge.appendChild(staminaWrap);
    senseBadge.appendChild(kaleBtn);
    senseBadge.appendChild(mosaicPill);
    senseBadge.appendChild(pollenPill);
    senseBadge.appendChild(sunsetAltPill);
    senseBadge.appendChild(flowerBtn);
    senseBadge.appendChild(perchBtn);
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

    var btnMoves = el('button', { type: 'button', className: 'pg-pill pg-pill-moves', 'aria-pressed': 'false', hidden: true });
    btnMoves.appendChild(el('span', { 'aria-hidden': 'true' }, '🎭'));
    var movesLabel = el('span', null, state.lang === 'pt' ? 'Movimentos' : 'Moves');
    btnMoves.appendChild(movesLabel);
    btnMoves.appendChild(el('kbd', { className: 'pg-discover-kbd', 'aria-hidden': 'true' }, 'X'));

    var dockRow = el('div', { className: 'pg-maya-row' });
    dockRow.appendChild(btnDown);
    dockRow.appendChild(btnJump);
    dockRow.appendChild(btnMoves);
    dockRow.appendChild(btnMaya);
    actionDock.appendChild(mayaBubble);
    actionDock.appendChild(dockRow);
    root.appendChild(actionDock);

    // Voice Feedback Microphone + Context Screenshot Widget (accessible across Walk, Diorama, Salto, Dam & Mandala!)
    var feedbackEntries = [];
    var feedbackExportedKey = '';
    var feedbackConfirmClear = false;
    var feedbackExportBusy = false;
    var feedbackDrawerOpen = false;
    var feedbackShowHistory = false;
    var feedbackRecording = false;
    var feedbackRecorder = null;
    var feedbackStream = null;
    var feedbackSpeech = null;
    var feedbackRecTimer = null;
    var feedbackRecStartMs = 0;
    var feedbackDraft = null; // { screenshotDataUrl, context, audioBlob, audioMime, transcript, text }

    var feedbackDock = el('div', { className: 'pg-feedback-dock' });
    var btnFeedback = el('button', {
      type: 'button',
      className: 'pg-feedback-btn',
      'aria-label': state.lang === 'pt' ? 'Gravar feedback por voz com screenshot do jogo' : 'Record voice feedback with game screenshot',
      title: state.lang === 'pt' ? 'Feedback por voz (captura screenshot do jogo)' : 'Voice feedback (captures game screenshot)'
    });
    var feedbackBtnIcon = el('span', { 'aria-hidden': 'true' }, '🎙');
    var feedbackBtnCount = el('span', { className: 'pg-feedback-count', hidden: true }, '0');
    btnFeedback.appendChild(feedbackBtnIcon);
    btnFeedback.appendChild(feedbackBtnCount);

    var feedbackDrawer = el('div', {
      className: 'pg-feedback-drawer',
      role: 'dialog',
      'aria-label': state.lang === 'pt' ? 'Feedback do Jogo' : 'Game Feedback',
      hidden: true
    });
    feedbackDock.appendChild(feedbackDrawer);
    feedbackDock.appendChild(btnFeedback);
    root.appendChild(feedbackDock);

    function formatFeedbackDuration(ms) {
      var sec = Math.max(0, Math.floor((ms || 0) / 1000));
      var mm = String(Math.floor(sec / 60)).padStart(2, '0');
      var ss = String(sec % 60).padStart(2, '0');
      return mm + ':' + ss;
    }

    function captureGameContextSnapshot() {
      var v = getViewer();
      var pose = (v && typeof v.getWalkPosition === 'function') ? v.getWalkPosition() : null;
      var sunH = getSunHour();
      var hStr = String(Math.floor(sunH) % 24).padStart(2, '0') + ':' + String(Math.round((sunH % 1) * 60) % 60).padStart(2, '0');
      var zone = mandala3dActive ? 'Arena da Mandala 3D' : classifyFeedbackZone(pose);
      var screenshotDataUrl = '';
      if (v && typeof v.captureContextScreenshotDataUrl === 'function') {
        screenshotDataUrl = v.captureContextScreenshotDataUrl(720, 440) || '';
      }
      if (!screenshotDataUrl && v && typeof v.captureSnapshotDataUrl === 'function') {
        screenshotDataUrl = v.captureSnapshotDataUrl(360, 240) || '';
      }
      return {
        screenshotDataUrl: screenshotDataUrl,
        context: {
          timestamp: new Date().toISOString(),
          url: window.location.href,
          viewMode: getViewMode(),
          zone: zone,
          creatureId: state.creatureId || 'explorer',
          thirdPerson: Boolean(v && typeof v.getThirdPersonMode === 'function' ? v.getThirdPersonMode() : state.thirdPerson),
          outfit: state.explorerOutfit || '',
          sunHour: Math.round(sunH * 100) / 100,
          clockLabel: hStr,
          mandala3dActive: Boolean(mandala3dActive),
          activeModal: activeModal || '',
          viewport: window.innerWidth + 'x' + window.innerHeight,
          walkPose: pose ? {
            x: Math.round(pose.x * 100) / 100,
            z: Math.round(pose.z * 100) / 100,
            y: Number.isFinite(pose.elevation) ? Math.round(pose.elevation * 100) / 100 : null,
            floorLevel: pose.floorLevel || 0,
            yawDeg: Math.round((pose.yawRad || 0) * (180 / Math.PI))
          } : null
        }
      };
    }

    function stopFeedbackRecording() {
      if (feedbackRecTimer) { window.clearInterval(feedbackRecTimer); feedbackRecTimer = null; }
      if (feedbackSpeech) {
        try { feedbackSpeech.stop(); } catch (_) {}
        feedbackSpeech = null;
      }
      if (feedbackRecorder && feedbackRecorder.state === 'recording') {
        try { feedbackRecorder.stop(); } catch (_) {}
      } else if (feedbackStream) {
        feedbackStream.getTracks().forEach(function (t) { t.stop(); });
        feedbackStream = null;
      }
      feedbackRecording = false;
      btnFeedback.classList.remove('is-recording');
    }

    function refreshFeedbackBadge() {
      var n = feedbackEntries.length;
      feedbackBtnCount.textContent = String(n);
      feedbackBtnCount.hidden = n <= 0;
    }

    function loadFeedbackEntries() {
      return listFeedbackEntries().then(function (items) {
        feedbackEntries = items || [];
        refreshFeedbackBadge();
        if (feedbackDrawerOpen && feedbackShowHistory) renderFeedbackDrawer();
      });
    }

    function downloadFeedbackBlob(blob, filename) {
      try {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      } catch (_) {}
    }

    function blobToDataUrl(blob) {
      return new Promise(function (resolve) {
        if (!blob || typeof FileReader === 'undefined') { resolve(''); return; }
        var reader = new FileReader();
        reader.onload = function () { resolve(typeof reader.result === 'string' ? reader.result : ''); };
        reader.onerror = function () { resolve(''); };
        reader.readAsDataURL(blob);
      });
    }

    function exportAllFeedbackBundle() {
      if (!feedbackEntries.length || feedbackExportBusy) return Promise.resolve(false);
      feedbackExportBusy = true;
      feedbackConfirmClear = false;
      renderFeedbackDrawer();
      var snapshot = feedbackEntries.slice();
      var snapKey = getFeedbackBatchKey(snapshot);
      return Promise.all(snapshot.map(function (entry) {
        var copy = Object.assign({}, entry);
        if (!entry.hasAudio) return Promise.resolve(copy);
        return getFeedbackAudioBlob(entry.id).then(function (blob) {
          if (!blob || blob.size > 2000000) return copy;
          return blobToDataUrl(blob).then(function (dataUrl) {
            if (dataUrl) copy.audioDataUrl = dataUrl;
            return copy;
          });
        }).catch(function () { return copy; });
      })).then(function (enriched) {
        var bundle = buildFeedbackBundle(enriched);
        var stamp = bundle.exportedAt.replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
        var jsonBlob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
        downloadFeedbackBlob(jsonBlob, 'feedback-lote-todos-' + stamp + '.json');
        feedbackExportedKey = snapKey;
        feedbackExportBusy = false;
        showShortMayaToast(state.lang === 'pt'
          ? ('⬇ ' + enriched.length + ' feedback(s) baixados em JSON! Agora você pode limpar a lista.')
          : ('⬇ ' + enriched.length + ' feedback item(s) downloaded as JSON! You can now clear the list.'));
        if (feedbackDrawerOpen && feedbackShowHistory) renderFeedbackDrawer();
        return true;
      }).catch(function () {
        feedbackExportBusy = false;
        if (feedbackDrawerOpen && feedbackShowHistory) renderFeedbackDrawer();
        return false;
      });
    }

    function buildFeedbackSummaryText(entry) {
      var c = entry.context || {};
      var pos = c.walkPose ? ('(' + c.walkPose.x + ', ' + c.walkPose.z + ')') : '-';
      return [
        '[Feedback Lote] ' + (c.zone || 'Lote Paraíso') + ' • ' + pos + ' • ' + (c.creatureId || '') + ' • ' + (c.clockLabel || ''),
        'Data: ' + (entry.createdAt || ''),
        'Nota: ' + (entry.text || entry.transcript || '(áudio anexo)'),
        'Screenshot: ' + (entry.screenshotDataUrl ? 'anexado' : 'indisponível')
      ].join('\n');
    }

    function closeFeedbackDrawer() {
      stopFeedbackRecording();
      feedbackDrawerOpen = false;
      feedbackDrawer.hidden = true;
      btnFeedback.setAttribute('aria-expanded', 'false');
    }

    function openScreenshotPreviewModal(dataUrl, title) {
      if (!dataUrl) return;
      var ov = el('div', { className: 'pg-feedback-lightbox', role: 'dialog', 'aria-label': title || 'Screenshot' });
      var img = el('img', { src: dataUrl, alt: title || 'Screenshot do contexto do jogo' });
      var closeB = el('button', { type: 'button', className: 'pg-btn-mini' }, state.lang === 'pt' ? 'Fechar ×' : 'Close ×');
      closeB.addEventListener('click', function () { if (ov.parentNode) ov.parentNode.removeChild(ov); });
      ov.addEventListener('click', function (ev) { if (ev.target === ov && ov.parentNode) ov.parentNode.removeChild(ov); });
      ov.appendChild(img);
      ov.appendChild(closeB);
      root.appendChild(ov);
    }

    function startFeedbackRecording() {
      if (feedbackRecording) return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
        if (feedbackDraft) {
          feedbackDraft.statusMsg = state.lang === 'pt'
            ? 'Microfone indisponível neste navegador — screenshot capturado, escreva sua nota abaixo.'
            : 'Microphone unavailable — screenshot captured, type your note below.';
        }
        renderFeedbackDrawer();
        return;
      }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        feedbackStream = stream;
        var chunks = [];
        var rec = new MediaRecorder(stream);
        feedbackRecorder = rec;
        feedbackRecording = true;
        feedbackRecStartMs = Date.now();
        btnFeedback.classList.add('is-recording');
        if (feedbackDraft) feedbackDraft.statusMsg = '';
        var autoStop = window.setTimeout(function () {
          if (rec.state === 'recording') { try { rec.stop(); } catch (_) {} }
        }, 60000);
        rec.ondataavailable = function (ev) { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = function () {
          window.clearTimeout(autoStop);
          if (feedbackRecTimer) { window.clearInterval(feedbackRecTimer); feedbackRecTimer = null; }
          if (feedbackStream) {
            feedbackStream.getTracks().forEach(function (t) { t.stop(); });
            feedbackStream = null;
          }
          feedbackRecording = false;
          feedbackRecorder = null;
          btnFeedback.classList.remove('is-recording');
          if (chunks.length > 0 && feedbackDraft) {
            var mime = rec.mimeType || 'audio/webm';
            feedbackDraft.audioBlob = new Blob(chunks, { type: mime });
            feedbackDraft.audioMime = mime;
          }
          if (feedbackDrawerOpen) renderFeedbackDrawer();
        };
        rec.start();
        // Optional live speech-to-text transcription (gracefully skipped if browser lacks Web Speech API)
        var SpeechCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechCtor) {
          try {
            var sr = new SpeechCtor();
            sr.lang = state.lang === 'pt' ? 'pt-BR' : 'en-US';
            sr.continuous = true;
            sr.interimResults = true;
            sr.onresult = function (ev) {
              var out = '';
              for (var i = 0; i < ev.results.length; i++) {
                out += ev.results[i][0].transcript;
              }
              if (feedbackDraft) {
                feedbackDraft.transcript = out.trim();
                var ta = feedbackDrawer.querySelector('.pg-feedback-textarea');
                if (ta && !ta.dataset.userEdited) {
                  ta.value = feedbackDraft.transcript;
                  feedbackDraft.text = feedbackDraft.transcript;
                }
              }
            };
            sr.onerror = function () {};
            sr.start();
            feedbackSpeech = sr;
          } catch (_) {}
        }
        if (feedbackRecTimer) window.clearInterval(feedbackRecTimer);
        feedbackRecTimer = window.setInterval(function () {
          var timerEl = feedbackDrawer.querySelector('.pg-feedback-timer');
          if (timerEl) timerEl.textContent = formatFeedbackDuration(Date.now() - feedbackRecStartMs);
        }, 250);
        if (feedbackDrawerOpen) renderFeedbackDrawer();
      }).catch(function () {
        feedbackRecording = false;
        btnFeedback.classList.remove('is-recording');
        if (feedbackDraft) {
          feedbackDraft.statusMsg = state.lang === 'pt'
            ? 'Permissão de microfone negada — screenshot anexado! Escreva o feedback abaixo.'
            : 'Microphone denied — screenshot attached! Type your feedback below.';
        }
        if (feedbackDrawerOpen) renderFeedbackDrawer();
      });
    }

    function renderFeedbackDrawer() {
      clearNode(feedbackDrawer);
      var hdr = el('div', { className: 'pg-feedback-hdr' });
      hdr.appendChild(el('span', { className: 'pg-feedback-title' },
        feedbackShowHistory
          ? (state.lang === 'pt' ? '📋 Feedbacks salvos (' + feedbackEntries.length + ')' : '📋 Saved feedback (' + feedbackEntries.length + ')')
          : (state.lang === 'pt' ? '🎙 Novo feedback' : '🎙 New feedback')));
      var hdrBtns = el('div', { className: 'd-flex gap-1' });
      var histToggle = el('button', { type: 'button', className: 'pg-btn-mini' },
        feedbackShowHistory
          ? (state.lang === 'pt' ? 'Voltar' : 'Back')
          : ((state.lang === 'pt' ? 'Salvos' : 'Saved') + ' (' + feedbackEntries.length + ')'));
      histToggle.addEventListener('click', function () {
        feedbackShowHistory = !feedbackShowHistory;
        renderFeedbackDrawer();
      });
      var closeBtn = el('button', { type: 'button', className: 'pg-btn-mini', 'aria-label': tr('close') }, '×');
      closeBtn.addEventListener('click', closeFeedbackDrawer);
      hdrBtns.appendChild(histToggle);
      hdrBtns.appendChild(closeBtn);
      hdr.appendChild(hdrBtns);
      feedbackDrawer.appendChild(hdr);

      if (feedbackShowHistory) {
        var list = el('div', { className: 'pg-feedback-list' });
        if (!feedbackEntries.length) {
          list.appendChild(el('div', { className: 'pg-feedback-empty' },
            state.lang === 'pt' ? 'Nenhum feedback salvo ainda.' : 'No saved feedback yet.'));
        } else {
          var currentKey = getFeedbackBatchKey(feedbackEntries);
          var canClearAll = Boolean(currentKey && feedbackExportedKey === currentKey);
          var bulkBar = el('div', { className: 'pg-feedback-bulkbar' });
          var dlAllBtn = el('button', {
            type: 'button',
            className: 'pg-btn-mini is-export'
          }, feedbackExportBusy
            ? (state.lang === 'pt' ? '⏳ Gerando JSON...' : '⏳ Building JSON...')
            : ('⬇ ' + (state.lang === 'pt'
              ? 'Baixar todos (JSON · ' + feedbackEntries.length + ')'
              : 'Download all (JSON · ' + feedbackEntries.length + ')')));
          dlAllBtn.disabled = Boolean(feedbackExportBusy);
          dlAllBtn.addEventListener('click', exportAllFeedbackBundle);
          bulkBar.appendChild(dlAllBtn);

          if (feedbackConfirmClear && canClearAll) {
            var confirmRow = el('div', { className: 'pg-feedback-confirm' });
            confirmRow.appendChild(el('span', null,
              state.lang === 'pt' ? 'Limpar todos os ' + feedbackEntries.length + ' itens?' : 'Clear all ' + feedbackEntries.length + ' items?'));
            var yesClearBtn = el('button', { type: 'button', className: 'pg-btn-mini is-danger' },
              state.lang === 'pt' ? 'Sim, limpar' : 'Yes, clear');
            yesClearBtn.addEventListener('click', function () {
              stopActiveMedia();
              clearAllFeedbackEntries().then(function () {
                feedbackExportedKey = '';
                feedbackConfirmClear = false;
                return loadFeedbackEntries();
              }).then(function () {
                showShortMayaToast(state.lang === 'pt'
                  ? '🗑 Todos os feedbacks foram limpos!'
                  : '🗑 All saved feedback cleared!');
                renderFeedbackDrawer();
              });
            });
            var cancelClearBtn = el('button', { type: 'button', className: 'pg-btn-mini' },
              state.lang === 'pt' ? 'Cancelar' : 'Cancel');
            cancelClearBtn.addEventListener('click', function () {
              feedbackConfirmClear = false;
              renderFeedbackDrawer();
            });
            confirmRow.appendChild(yesClearBtn);
            confirmRow.appendChild(cancelClearBtn);
            bulkBar.appendChild(confirmRow);
          } else {
            var clearAllBtn = el('button', {
              type: 'button',
              className: 'pg-btn-mini is-danger',
              title: canClearAll
                ? (state.lang === 'pt' ? 'Limpar todos os feedbacks após o download' : 'Clear all feedback after downloading')
                : (state.lang === 'pt' ? 'Baixe o JSON primeiro para liberar a limpeza' : 'Download the JSON first to unlock clearing')
            }, '🗑 ' + (state.lang === 'pt' ? 'Limpar todos' : 'Clear all'));
            clearAllBtn.disabled = !canClearAll;
            clearAllBtn.addEventListener('click', function () {
              if (!canClearAll) return;
              feedbackConfirmClear = true;
              renderFeedbackDrawer();
            });
            bulkBar.appendChild(clearAllBtn);
          }
          if (!canClearAll) {
            bulkBar.appendChild(el('div', { className: 'pg-feedback-bulk-hint' },
              state.lang === 'pt'
                ? 'Baixe o JSON único acima para liberar "Limpar todos".'
                : 'Download the single JSON above to unlock "Clear all".'));
          }
          feedbackDrawer.appendChild(bulkBar);

          feedbackEntries.forEach(function (entry) {
            var card = el('div', { className: 'pg-feedback-item' });
            var top = el('div', { className: 'pg-feedback-item-top' });
            if (entry.screenshotDataUrl) {
              var th = el('img', { src: entry.screenshotDataUrl, className: 'pg-feedback-thumb-sm', alt: 'Screenshot' });
              th.addEventListener('click', function () { openScreenshotPreviewModal(entry.screenshotDataUrl, entry.context && entry.context.zone); });
              top.appendChild(th);
            }
            var meta = el('div', { className: 'pg-feedback-item-meta' });
            var c = entry.context || {};
            meta.appendChild(el('div', { className: 'pg-feedback-zone' },
              (c.zone || 'Lote') + (c.walkPose ? ' · (' + c.walkPose.x + ', ' + c.walkPose.z + ')' : '')));
            meta.appendChild(el('div', { className: 'pg-feedback-time' },
              (entry.createdAt || '').replace('T', ' ').slice(0, 19)));
            if (entry.text || entry.transcript) {
              meta.appendChild(el('div', { className: 'pg-feedback-note' }, entry.text || entry.transcript));
            }
            top.appendChild(meta);
            card.appendChild(top);

            var acts = el('div', { className: 'pg-feedback-item-acts' });
            if (entry.hasAudio) {
              var playB = el('button', { type: 'button', className: 'pg-btn-mini' }, '▶ ' + (state.lang === 'pt' ? 'Ouvir' : 'Play'));
              playB.addEventListener('click', function () {
                getFeedbackAudioBlob(entry.id).then(function (blob) {
                  if (!blob) return;
                  stopActiveMedia();
                  var url = URL.createObjectURL(blob);
                  var a = new Audio(url);
                  activeAudioEl = a;
                  a.onended = function () { URL.revokeObjectURL(url); activeAudioEl = null; };
                  a.play().catch(function () { URL.revokeObjectURL(url); });
                });
              });
              acts.appendChild(playB);
            }
            var delB = el('button', {
              type: 'button',
              className: 'pg-btn-mini is-danger',
              'aria-label': state.lang === 'pt' ? 'Remover feedback' : 'Remove feedback'
            }, '🗑 ' + (state.lang === 'pt' ? 'Remover' : 'Remove'));
            delB.addEventListener('click', function () {
              feedbackConfirmClear = false;
              deleteFeedbackEntry(entry.id).then(loadFeedbackEntries);
            });
            acts.appendChild(delB);
            card.appendChild(acts);
            list.appendChild(card);
          });
        }
        feedbackDrawer.appendChild(list);
        return;
      }

      var draft = feedbackDraft;
      if (!draft) return;
      var shotWrap = el('div', { className: 'pg-feedback-shot-wrap' });
      if (draft.screenshotDataUrl) {
        var shotImg = el('img', { src: draft.screenshotDataUrl, className: 'pg-feedback-shot', alt: 'Screenshot do contexto do jogo' });
        shotImg.addEventListener('click', function () { openScreenshotPreviewModal(draft.screenshotDataUrl, draft.context && draft.context.zone); });
        shotWrap.appendChild(shotImg);
        shotWrap.appendChild(el('span', { className: 'pg-feedback-shot-badge' },
          state.lang === 'pt' ? '📸 Screenshot anexado' : '📸 Screenshot attached'));
      } else {
        shotWrap.appendChild(el('div', { className: 'pg-feedback-empty' },
          state.lang === 'pt' ? 'Sem screenshot disponível.' : 'No screenshot available.'));
      }
      feedbackDrawer.appendChild(shotWrap);

      var ctx = draft.context || {};
      feedbackDrawer.appendChild(el('div', { className: 'pg-feedback-ctx' },
        (ctx.zone || 'Lote') +
        (ctx.walkPose ? ' · (' + ctx.walkPose.x + ', ' + ctx.walkPose.z + ')' : '') +
        ' · ' + (ctx.creatureId || '') + ' · ' + (ctx.clockLabel || '')));

      var recBar = el('div', { className: 'pg-feedback-recbar' });
      if (feedbackRecording) {
        var dot = el('span', { className: 'pg-feedback-dot', 'aria-hidden': 'true' });
        var timer = el('span', { className: 'pg-feedback-timer' }, formatFeedbackDuration(Date.now() - feedbackRecStartMs));
        var stopBtn = el('button', { type: 'button', className: 'pg-btn-mini is-recording-btn' },
          '⏹ ' + (state.lang === 'pt' ? 'Parar' : 'Stop'));
        stopBtn.addEventListener('click', stopFeedbackRecording);
        recBar.appendChild(dot);
        recBar.appendChild(el('span', null, state.lang === 'pt' ? 'Gravando...' : 'Recording...'));
        recBar.appendChild(timer);
        recBar.appendChild(stopBtn);
      } else {
        var reRecBtn = el('button', { type: 'button', className: 'pg-btn-mini' },
          '🎙 ' + (draft.audioBlob
            ? (state.lang === 'pt' ? 'Regravar áudio' : 'Re-record')
            : (state.lang === 'pt' ? 'Gravar áudio' : 'Record audio')));
        reRecBtn.addEventListener('click', startFeedbackRecording);
        recBar.appendChild(reRecBtn);
        if (draft.audioBlob) {
          var playDraftBtn = el('button', { type: 'button', className: 'pg-btn-mini' },
            '▶ ' + (state.lang === 'pt' ? 'Ouvir' : 'Play'));
          playDraftBtn.addEventListener('click', function () {
            stopActiveMedia();
            var url = URL.createObjectURL(draft.audioBlob);
            var a = new Audio(url);
            activeAudioEl = a;
            a.onended = function () { URL.revokeObjectURL(url); activeAudioEl = null; };
            a.play().catch(function () { URL.revokeObjectURL(url); });
          });
          recBar.appendChild(playDraftBtn);
        }
      }
      feedbackDrawer.appendChild(recBar);

      if (draft.statusMsg) {
        feedbackDrawer.appendChild(el('div', { className: 'pg-feedback-status' }, draft.statusMsg));
      }

      var textarea = el('textarea', {
        className: 'pg-feedback-textarea',
        rows: '2',
        placeholder: state.lang === 'pt'
          ? 'Observação ou bug (transcrição automática ou digite aqui)...'
          : 'Note or bug (auto-transcript or type here)...'
      });
      textarea.value = draft.text || draft.transcript || '';
      textarea.addEventListener('input', function () {
        textarea.dataset.userEdited = '1';
        draft.text = textarea.value;
      });
      feedbackDrawer.appendChild(textarea);

      var foot = el('div', { className: 'pg-feedback-foot' });
      var copyBtn = el('button', { type: 'button', className: 'pg-btn-mini' },
        state.lang === 'pt' ? 'Copiar contexto' : 'Copy context');
      copyBtn.addEventListener('click', function () {
        var txt = buildFeedbackSummaryText({ createdAt: new Date().toISOString(), text: draft.text, transcript: draft.transcript, context: draft.context, screenshotDataUrl: draft.screenshotDataUrl });
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).catch(function () {});
        }
        copyBtn.textContent = state.lang === 'pt' ? '✓ Copiado!' : '✓ Copied!';
      });
      var discBtn = el('button', { type: 'button', className: 'pg-btn-mini' },
        state.lang === 'pt' ? 'Descartar' : 'Discard');
      discBtn.addEventListener('click', function () {
        feedbackDraft = null;
        closeFeedbackDrawer();
      });
      var saveBtn = el('button', { type: 'button', className: 'pg-btn-mini is-save' },
        state.lang === 'pt' ? '💾 Salvar feedback' : '💾 Save feedback');
      saveBtn.addEventListener('click', function () {
        stopFeedbackRecording();
        var id = 'fb-' + Date.now();
        var entry = {
          id: id,
          createdAt: new Date().toISOString(),
          text: (draft.text || textarea.value || '').trim(),
          transcript: draft.transcript || '',
          screenshotDataUrl: draft.screenshotDataUrl || '',
          audioMime: draft.audioMime || '',
          hasAudio: Boolean(draft.audioBlob),
          context: draft.context || {}
        };
        saveFeedbackEntry(entry, draft.audioBlob || null).then(function () {
          feedbackDraft = null;
          feedbackShowHistory = true;
          feedbackConfirmClear = false;
          return loadFeedbackEntries();
        }).then(function () {
          showShortMayaToast(state.lang === 'pt'
            ? '🎙 Feedback + screenshot salvos localmente!'
            : '🎙 Feedback + screenshot saved locally!');
          renderFeedbackDrawer();
        }).catch(function () {
          draft.statusMsg = state.lang === 'pt' ? 'Falha ao salvar no navegador.' : 'Failed to save locally.';
          renderFeedbackDrawer();
        });
      });
      foot.appendChild(copyBtn);
      foot.appendChild(discBtn);
      foot.appendChild(saveBtn);
      feedbackDrawer.appendChild(foot);
    }

    function openFeedbackRecorder() {
      // Toggle stop if currently recording
      if (feedbackRecording) {
        stopFeedbackRecording();
        return;
      }
      // 1) Capture the clean game screenshot + context FIRST (before opening the drawer!)
      var snap = captureGameContextSnapshot();
      feedbackDraft = {
        screenshotDataUrl: snap.screenshotDataUrl,
        context: snap.context,
        audioBlob: null,
        audioMime: '',
        transcript: '',
        text: '',
        statusMsg: ''
      };
      feedbackShowHistory = false;
      feedbackDrawerOpen = true;
      feedbackDrawer.hidden = false;
      btnFeedback.setAttribute('aria-expanded', 'true');
      renderFeedbackDrawer();
      // 2) Immediately start microphone recording + optional live transcription
      startFeedbackRecording();
    }

    btnFeedback.addEventListener('click', openFeedbackRecorder);
    loadFeedbackEntries();

    // Subtle non-blocking 1-line intro whisper pill when seated on the front stairs
    var stairsIntroPill = el('div', { className: 'pg-stairs-intro-pill', hidden: true });
    var stairsIntroText = el('span', null, '');
    var stairsIntroHelpBtn = el('button', { type: 'button', className: 'pg-btn-mini' }, '?');
    stairsIntroPill.appendChild(stairsIntroText);
    stairsIntroPill.appendChild(stairsIntroHelpBtn);
    root.appendChild(stairsIntroPill);

    // Non-blocking side Diorama Builder panel (leaves center 3D dome wide open!)
    var buildPanel = el('div', { className: 'pg-build-panel', role: 'region', 'aria-label': tr('buildTitle'), hidden: true });
    var buildOpen = false;
    root.appendChild(buildPanel);

    // Floating 3D-tracked Guidance Arrow above Maya / active target
    var worldArrowEl = el('div', { className: 'pg-world-arrow', hidden: true });
    var worldArrowPill = el('span', { className: 'pg-world-arrow-pill' }, '');
    var worldArrowTip = el('span', { className: 'pg-world-arrow-tip', 'aria-hidden': 'true' }, '▾');
    worldArrowEl.appendChild(worldArrowPill);
    worldArrowEl.appendChild(worldArrowTip);
    root.appendChild(worldArrowEl);

    // Butterfly Catcher / Specimen Alignment Reticle
    var catcherReticle = el('div', { className: 'pg-catcher-reticle', hidden: true });
    var catcherLabel = el('span', { className: 'pg-catcher-label' }, '');
    catcherReticle.appendChild(catcherLabel);
    root.appendChild(catcherReticle);

    // LIVE 3D-Projected Yoga Stickman & Breathing Sheet Overlay (NO modal! Directly on Bambu & Redes sheet!)
    var yogaSheetOverlay = el('div', { className: 'pg-yoga-sheet-overlay', hidden: true });
    root.appendChild(yogaSheetOverlay);

    // Compact Translucent Floating In-World Docks (Yoga/Breathing, Ateliê Drum, House Blinds)
    var yogaDock = el('div', { className: 'pg-world-dock', role: 'region', 'aria-label': 'Yoga & Respiração', hidden: true });
    root.appendChild(yogaDock);

    var drumDock = el('div', { className: 'pg-world-dock', role: 'region', 'aria-label': 'Tambor de Língua', hidden: true });
    root.appendChild(drumDock);

    var blindsDock = el('div', { className: 'pg-world-dock', role: 'region', 'aria-label': 'Persianas da Casa', hidden: true });
    root.appendChild(blindsDock);

    var motionDock = el('div', { className: 'pg-world-dock pg-motion-dock', role: 'region', 'aria-label': 'Movimentos, Yoga & Dança', hidden: true });
    root.appendChild(motionDock);

    var motionTab = 'maya'; // 'maya' | 'kid' | 'mirror' | 'dance'
    var yogaMirrorEnabled = true;
    var yogaMirrorSpecies = 'all'; // 'all' | 'explorer' | 'dog' | 'ant'
    var activeDanceId = '';
    var danceBeatTimer = null;
    var danceBeatStep = 0;
    var dancePaused = false;
    var reducedMotionQuery = (typeof window !== 'undefined' && window.matchMedia)
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

    var worldOverlayRaf = 0;
    var activeWorldDockMode = ''; // '', 'yoga', 'drum', 'blinds'
    var playgroundPeekActive = false; // Allows Drum & Wall Mandala Playground in standard 3D mode outside Game Mode!
    var activeModalAnchor = null;     // { x, z, maxDistM } auto-closes proximity modals when player walks away!
    var drumMemoryState = null;
    var drumMemoryTimers = [];
    var drumBestLevel = 1;

    function clearDrumMemoryTimers() {
      while (drumMemoryTimers.length) {
        window.clearTimeout(drumMemoryTimers.pop());
      }
    }

    function notifyCloseOuterPopups() {
      if (typeof window !== 'undefined' && window.dispatchEvent) {
        window.dispatchEvent(new CustomEvent('paraiso:close-outer-popups'));
      }
    }

    function closeAllWorldDocks(exceptDock) {
      if (exceptDock !== 'drum') {
        drumDock.hidden = true;
        clearDrumMemoryTimers();
        if (drumMemoryState) drumMemoryState.active = false;
      }
      if (exceptDock !== 'yoga') {
        yogaDock.hidden = true;
      }
      var vwSupp = getViewer();
      if (vwSupp && typeof vwSupp.setSuppressedHudTargetId === 'function') {
        vwSupp.setSuppressedHudTargetId((exceptDock === 'yoga' || exceptDock === 'motion') ? 'bamboo-structure' : '');
      }
      if (exceptDock !== 'blinds') {
        blindsDock.hidden = true;
      }
      if (exceptDock !== 'motion') {
        motionDock.hidden = true;
        root.classList.remove('is-motion-open');
        if (typeof btnMoves !== 'undefined' && btnMoves) btnMoves.setAttribute('aria-pressed', 'false');
      }
      if (exceptDock !== 'portal') {
        mandalaPortalDock.hidden = true;
      }
      if (exceptDock !== 'mandala-hd' && typeof mandalaHdPanel !== 'undefined') {
        mandalaHdPanel.hidden = true;
        mandalaHdOpen = false;
      }
      if (exceptDock !== 'labyrinth-wall' && typeof labyrinthWallDock !== 'undefined') {
        labyrinthWallDock.hidden = true;
      }
      if (exceptDock !== 'labyrinth' && typeof labyrinthPanel !== 'undefined') {
        if (labyrinthOpen) closeWaimiriLabyrinthPanel();
        else labyrinthPanel.hidden = true;
      }
      if (!exceptDock) {
        activeWorldDockMode = '';
        if (playgroundPeekActive && !active) {
          playgroundPeekActive = false;
          root.classList.remove('is-playground-peek');
          root.hidden = true;
        }
      }
    }
    var yogaSheetMode = 'yoga'; // 'yoga' | 'breathe'
    var yogaPoseIdx = 0;
    var yogaSeqIdx = 0;
    var yogaAutoTimer = null;
    var yogaLoadedSequences = null;
    var activeYogaSeqKey = 'sun-a';
    var DEFAULT_YOGA_SEQUENCES = [
      {
        id: 'sun-a',
        name: 'Sun Salutation A (Padrão)',
        poses: ['tadasana', 'urdhva-hastasana', 'uttanasana-a', 'ardha-uttanasana', 'chaturanga-dandasana', 'urdhva-mukha-svanasana', 'adho-mukha-svanasana', 'ardha-uttanasana', 'uttanasana-a', 'urdhva-hastasana', 'tadasana']
      },
      {
        id: 'standing',
        name: 'Standing Sequence',
        poses: ['padangusthasana', 'padahastasana', 'trikonasana', 'parivrtta-trikonasana', 'utthita-parsvakonasana', 'parivrtta-parsvakonasana', 'prasarita-padottanasana', 'parsvottanasana']
      },
      {
        id: 'seated',
        name: 'Seated Sequence',
        poses: ['dandasana', 'paschimottanasana', 'purvottanasana', 'janu-sirsasana', 'marichyasana-a', 'navasana', 'kurmasana']
      },
      {
        id: 'finishing',
        name: 'Finishing Sequence',
        poses: ['urdhva-dhanurasana', 'paschimottanasana', 'salamba-sarvangasana', 'halasana', 'sirsasana', 'balasana', 'padmasana', 'savasana']
      }
    ];

    function getYogaSequenceList() {
      return (Array.isArray(yogaLoadedSequences) && yogaLoadedSequences.length > 0)
        ? yogaLoadedSequences
        : DEFAULT_YOGA_SEQUENCES;
    }

    function getActiveYogaSequence() {
      var list = getYogaSequenceList();
      var found = list.find(function (s) { return s.id === activeYogaSeqKey; });
      return found || list[0];
    }

    function loadSavedYogaSequencesFromApp() {
      var savedKey = '';
      try { savedKey = localStorage.getItem('yoga-session-sequence') || ''; } catch (_e) {}
      if (typeof indexedDB === 'undefined') return;
      try {
        var req = indexedDB.open('YogaSequences', 1);
        req.onupgradeneeded = function (e) {
          var db = e.target.result;
          if (!db.objectStoreNames.contains('sequences')) {
            db.createObjectStore('sequences', { keyPath: 'id' });
          }
        };
        req.onsuccess = function (e) {
          var db = e.target.result;
          if (!db.objectStoreNames.contains('sequences')) return;
          var tx = db.transaction('sequences', 'readonly');
          var getAll = tx.objectStore('sequences').getAll();
          getAll.onsuccess = function () {
            var rows = Array.isArray(getAll.result)
              ? getAll.result.filter(function (r) { return r && r.id && Array.isArray(r.poses) && r.poses.length > 0; })
              : [];
            if (rows.length > 0) {
              var merged = rows.slice();
              DEFAULT_YOGA_SEQUENCES.forEach(function (def) {
                if (!merged.some(function (m) { return m.id === def.id; })) merged.push(def);
              });
              yogaLoadedSequences = merged;
              activeYogaSeqKey = (savedKey && merged.some(function (m) { return m.id === savedKey; }))
                ? savedKey
                : rows[0].id;
            } else if (savedKey && DEFAULT_YOGA_SEQUENCES.some(function (d) { return d.id === savedKey; })) {
              activeYogaSeqKey = savedKey;
            }
            if (activeWorldDockMode === 'yoga') renderYogaDock();
          };
        };
      } catch (_e) {}
    }

    function getActiveYogaStepPoseObj() {
      var allPoses = getRealYogaPoses();
      var seq = getActiveYogaSequence();
      if (seq && Array.isArray(seq.poses) && seq.poses.length > 0) {
        var pid = seq.poses[yogaSeqIdx % seq.poses.length];
        var match = allPoses.find(function (x) { return x.id === pid; });
        if (match) return { pose: match, label: (yogaSeqIdx % seq.poses.length + 1) + '/' + seq.poses.length + ' · ' + seq.name };
      }
      return { pose: allPoses[yogaPoseIdx % allPoses.length], label: (yogaPoseIdx + 1) + '/' + allPoses.length };
    }
    var breatheCfgIdx = 0;
    var breathePhaseIdx = 0;
    var breatheTimer = null;
    var breatheRunning = false;
    var blindsState = { forest: 0, dome: 0, atelie: 0 };

    function getRealYogaPoses() {
      try {
        if (typeof POSES !== 'undefined' && Array.isArray(POSES) && POSES.length > 0) return POSES;
      } catch (_e) {}
      if (typeof window !== 'undefined' && Array.isArray(window.POSES) && window.POSES.length > 0) return window.POSES;
      return YOGA_FLOW;
    }

    function getRealBreatheConfigs() {
      try {
        if (typeof PREDEFINED_CONFIGS !== 'undefined' && Array.isArray(PREDEFINED_CONFIGS) && PREDEFINED_CONFIGS.length > 0) return PREDEFINED_CONFIGS;
      } catch (_e) {}
      if (typeof window !== 'undefined' && Array.isArray(window.PREDEFINED_CONFIGS) && window.PREDEFINED_CONFIGS.length > 0) return window.PREDEFINED_CONFIGS;
      return [];
    }

    function resolveYogaPoseVars(poseObj, seen) {
      if (!poseObj) return {};
      var map = seen || {};
      var base = {};
      if (poseObj.inherit && !map[poseObj.inherit]) {
        map[poseObj.inherit] = true;
        var allP = getRealYogaPoses();
        var parent = allP.find(function (x) { return x.id === poseObj.inherit; });
        if (parent) Object.assign(base, resolveYogaPoseVars(parent, map));
      }
      if (poseObj.vars) Object.assign(base, poseObj.vars);
      return base;
    }

    var sheetSvgBuilt = false;
    var sheetStickFig = null;
    var sheetCaptionEl = null;
    var sheetBreatheWrap = null;
    var sheetBreatheOrb = null;
    var sheetBreatheLabel = null;
    var sheetBreatheHint = null;
    var sheetSvgEl = null;
    var sheetCfgLink = null;
    var sheetDetailsShown = false;

    function ensureYogaSheetDom() {
      if (sheetSvgBuilt) return;
      sheetSvgBuilt = true;
      var ns = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '-40 -10 280 395');
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      sheetSvgEl = svg;

      function mkG(origin) {
        var g = document.createElementNS(ns, 'g');
        g.setAttribute('class', 'joint-group');
        g.style.transformOrigin = origin;
        return g;
      }
      function mkLine(x1, y1, x2, y2, w, col, cls) {
        var ln = document.createElementNS(ns, 'line');
        ln.setAttribute('x1', String(x1)); ln.setAttribute('y1', String(y1));
        ln.setAttribute('x2', String(x2)); ln.setAttribute('y2', String(y2));
        ln.setAttribute('stroke', col); ln.setAttribute('stroke-width', String(w));
        ln.setAttribute('stroke-linecap', 'round');
        if (cls) ln.setAttribute('class', cls);
        return ln;
      }

      var fig = mkG('100px 200px');
      sheetStickFig = fig;
      var ll = mkG('100px 200px'); ll.appendChild(mkLine(100, 200, 100, 280, 13, '#57534e', 'stick-back'));
      var lk = mkG('100px 280px'); lk.appendChild(mkLine(100, 280, 100, 360, 11, '#57534e', 'stick-back'));
      ll.appendChild(lk);

      var rl = mkG('100px 200px'); rl.appendChild(mkLine(100, 200, 100, 280, 13, '#0d9488', 'stick-front'));
      var rk = mkG('100px 280px'); rk.appendChild(mkLine(100, 280, 100, 360, 11, '#0d9488', 'stick-front'));
      rl.appendChild(rk);

      var ub = mkG('100px 200px');
      var la = mkG('100px 100px'); la.appendChild(mkLine(100, 100, 100, 160, 11, '#57534e', 'stick-back'));
      var le = mkG('100px 160px'); le.appendChild(mkLine(100, 160, 100, 220, 9, '#57534e', 'stick-back'));
      la.appendChild(le);

      var torso = mkLine(100, 200, 100, 100, 16, '#0f766e', 'stick-torso');
      var hg = mkG('100px 100px');
      hg.appendChild(mkLine(100, 100, 100, 80, 10, '#0f766e', 'stick-torso'));
      var head = document.createElementNS(ns, 'circle');
      head.setAttribute('cx', '100'); head.setAttribute('cy', '62'); head.setAttribute('r', '20');
      head.setAttribute('fill', '#0d9488');
      head.setAttribute('class', 'stick-head');
      hg.appendChild(head);

      var ra = mkG('100px 100px'); ra.appendChild(mkLine(100, 100, 100, 160, 11, '#0d9488', 'stick-front'));
      var re = mkG('100px 160px'); re.appendChild(mkLine(100, 160, 100, 220, 9, '#0d9488', 'stick-front'));
      ra.appendChild(re);

      ub.appendChild(la); ub.appendChild(torso); ub.appendChild(hg); ub.appendChild(ra);
      fig.appendChild(ll); fig.appendChild(rl); fig.appendChild(ub);

      var matLn = mkLine(-10, 366, 210, 366, 8, '#14b8a6', 'stick-mat');
      svg.appendChild(matLn);
      svg.appendChild(fig);

      fig._parts = { ll: ll, lk: lk, rl: rl, rk: rk, ub: ub, la: la, le: le, ra: ra, re: re, hg: hg };

      sheetBreatheWrap = el('div', { className: 'pg-breathe-orb-wrap', hidden: true });
      sheetBreatheOrb = el('div', { className: 'pg-breathe-orb' });
      sheetBreatheLabel = el('div', { className: 'pg-breathe-label' }, 'INHALE');
      sheetBreatheHint = el('div', { className: 'pg-yoga-sheet-caption' }, '');
      sheetBreatheWrap.appendChild(sheetBreatheOrb);
      sheetBreatheWrap.appendChild(sheetBreatheLabel);
      sheetBreatheWrap.appendChild(sheetBreatheHint);

      sheetCaptionEl = el('div', { className: 'pg-yoga-sheet-caption', hidden: true }, '');
      var cfgLink = document.createElement('a');
      cfgLink.href = '/yoga.html';
      cfgLink.target = '_blank';
      cfgLink.rel = 'noopener noreferrer';
      cfgLink.className = 'pg-yoga-sheet-config-btn';
      cfgLink.setAttribute('aria-label', state.lang === 'pt' ? 'Abrir app de Yoga para configurar série' : 'Open Yoga App to configure sequence');
      cfgLink.textContent = '⚙ ' + (state.lang === 'pt' ? 'Configurar série' : 'Configure');
      cfgLink.hidden = true;
      sheetCfgLink = cfgLink;

      // Tap / hover on the Stickman sheet to toggle pose name + /yoga.html link!
      yogaSheetOverlay.style.pointerEvents = 'auto';
      yogaSheetOverlay.style.cursor = 'pointer';
      yogaSheetOverlay.setAttribute('title', state.lang === 'pt' ? 'Clique para ver nome da postura e configurar série' : 'Click to show pose name & configure sequence');
      yogaSheetOverlay.addEventListener('click', function (ev) {
        if (ev.target === cfgLink) return;
        sheetDetailsShown = !sheetDetailsShown;
        if (sheetCaptionEl) sheetCaptionEl.hidden = !sheetDetailsShown || yogaSheetMode !== 'yoga';
        if (sheetCfgLink) sheetCfgLink.hidden = !sheetDetailsShown;
      });
      yogaSheetOverlay.appendChild(cfgLink);
      yogaSheetOverlay.appendChild(svg);
      yogaSheetOverlay.appendChild(sheetBreatheWrap);
      yogaSheetOverlay.appendChild(sheetCaptionEl);
    }

    function applyYogaPoseToSheet(poseObj, playChime) {
      ensureYogaSheetDom();
      if (!poseObj || !sheetStickFig) return;
      var v = resolveYogaPoseVars(poseObj);
      var num = function (k) { return Number(v[k]) || 0; };
      sheetStickFig.style.transform = 'translate(' + num('--fig-x') + 'px,' + num('--fig-y') + 'px) rotate(' + num('--fig-rot') + 'deg)';
      var p = sheetStickFig._parts;
      p.ub.style.transform = 'rotate(' + num('--ub-rot') + 'deg)';
      p.hg.style.transform = 'rotate(' + num('--head-rot') + 'deg)';
      p.la.style.transform = 'rotate(' + num('--la-rot') + 'deg)';
      p.le.style.transform = 'rotate(' + num('--le-rot') + 'deg)';
      p.ra.style.transform = 'rotate(' + num('--ra-rot') + 'deg)';
      p.re.style.transform = 'rotate(' + num('--re-rot') + 'deg)';
      p.ll.style.transform = 'rotate(' + num('--ll-rot') + 'deg)';
      p.lk.style.transform = 'rotate(' + num('--lk-rot') + 'deg)';
      p.rl.style.transform = 'rotate(' + num('--rl-rot') + 'deg)';
      p.rk.style.transform = 'rotate(' + num('--rk-rot') + 'deg)';
      sheetCaptionEl.textContent = (yogaPoseIdx + 1) + '/' + getRealYogaPoses().length + ' · ' + (poseObj.name || poseObj.en || '');
      if (yogaMirrorEnabled) {
        var vm = getViewer();
        if (vm && typeof vm.setMirrorYogaPose === 'function') {
          vm.setMirrorYogaPose(poseObj, { allPoses: getRealYogaPoses(), species: yogaMirrorSpecies, active: true });
        }
        var resP = recordMirroredPose(state, poseObj.id || poseObj.name || 'pose');
        if (resP.isNew) {
          state = resP.state;
          persist();
          if (resP.unlockedNow && resP.unlockedNow.length) {
            var dNew = MotionLib && MotionLib.getDanceMeta(resP.unlockedNow[0]);
            var uLabel = dNew ? dNew.label[state.lang] : resP.unlockedNow[0];
            showShortMayaToast('🎉 ' + (state.lang === 'pt' ? 'Nova dança desbloqueada: ' : 'New dance unlocked: ') + uLabel + '!');
            if (typeof toyAudio.playFanfare === 'function') toyAudio.playFanfare();
            announce(uLabel);
          }
        }
      }
      if (playChime && typeof toyAudio.playTone === 'function') {
        ensureSoundActiveForInstrument();
        toyAudio.playTone(261.63 + ((yogaPoseIdx % 7) * 32), 0.55, 0.10, 'sine', 0);
      }
    }

    function stopDanceLoop() {
      if (danceBeatTimer) { window.clearInterval(danceBeatTimer); danceBeatTimer = null; }
      danceBeatStep = 0;
    }

    function startDanceLoop(danceId) {
      stopDanceLoop();
      var meta = MotionLib && MotionLib.getDanceMeta(danceId);
      if (!meta || dancePaused) return;
      var stepMs = Math.max(220, Math.round(60000 / Math.max(60, meta.bpm)));
      ensureSoundActiveForInstrument();
      if (typeof toyAudio.playDanceBeatStep === 'function') toyAudio.playDanceBeatStep(danceId, danceBeatStep++);
      danceBeatTimer = window.setInterval(function () {
        if (!active || !activeDanceId || dancePaused) {
          stopDanceLoop();
          return;
        }
        if (typeof toyAudio.playDanceBeatStep === 'function') toyAudio.playDanceBeatStep(danceId, danceBeatStep++);
      }, stepMs);
    }

    function toggleDance(danceId) {
      var v = getViewer();
      if (!danceId || activeDanceId === danceId) {
        stopDanceLoop();
        activeDanceId = '';
        dancePaused = false;
        if (v && typeof v.setDanceMode === 'function') v.setDanceMode('', false);
        announce(state.lang === 'pt' ? 'Dança pausada.' : 'Dance stopped.');
        if (!motionDock.hidden) renderMotionDock();
        return;
      }
      activeDanceId = danceId;
      dancePaused = false;
      var rd = recordDanceTried(state, danceId);
      if (rd.isNew) { state = rd.state; persist(); }
      if (v && typeof v.setDanceMode === 'function') v.setDanceMode(danceId, true);
      if (mayaEngaged && v && typeof v.summonMaya === 'function') v.summonMaya();
      if (!reducedMotionQuery || !reducedMotionQuery.matches) startDanceLoop(danceId);
      var dm = MotionLib && MotionLib.getDanceMeta(danceId);
      var dMsg = (dm ? dm.emoji + ' ' + dm.label[state.lang] : danceId) + ' (' + (dm ? dm.bpm : 100) + ' BPM)';
      showShortMayaToast(dMsg);
      announce(dMsg);
      if (!motionDock.hidden) renderMotionDock();
    }

    function triggerMayaTrickUi(actionId) {
      var v = getViewer();
      if (!v || typeof v.triggerMayaAction !== 'function') return;
      if (activeDanceId) {
        stopDanceLoop();
        activeDanceId = '';
        if (typeof v.setDanceMode === 'function') v.setDanceMode('', false);
      }
      if (typeof v.setMirrorYogaPose === 'function') v.setMirrorYogaPose(null, { active: false });
      v.triggerMayaAction(actionId, 4.8);
      if (actionId === 'bark') {
        ensureSoundActiveForInstrument();
        if (typeof toyAudio.playMayaBark === 'function') toyAudio.playMayaBark();
      } else if (actionId === 'wag' || actionId === 'circle' || actionId === 'roll') {
        ensureSoundActiveForInstrument();
        if (typeof toyAudio.playMayaYip === 'function') toyAudio.playMayaYip();
      }
      var res = recordMayaTrick(state, actionId);
      if (res.isNew) {
        state = res.state;
        persist();
        syncStaticLabels();
        if (res.unlockedNow && res.unlockedNow.length) {
          var dm = MotionLib && MotionLib.getDanceMeta(res.unlockedNow[0]);
          showShortMayaToast('🎉 ' + (state.lang === 'pt' ? 'Dança desbloqueada: ' : 'Dance unlocked: ') + (dm ? dm.label[state.lang] : res.unlockedNow[0]) + '!');
          if (typeof toyAudio.playFanfare === 'function') toyAudio.playFanfare();
        }
      }
      var meta = MotionLib && MotionLib.getActionMeta(actionId);
      var msg = '🐕 Maya: ' + (meta ? meta.activity[state.lang] : actionId);
      showShortMayaToast(msg);
      announce(msg);
    }

    function renderMotionDock() {
      while (motionDock.firstChild) motionDock.removeChild(motionDock.firstChild);
      var lang = state.lang === 'pt' ? 'pt' : 'en';
      var mLib = MotionLib;
      var mastery = mLib ? mLib.computeMotionMastery(state) : { points: 0, unlockedDances: ['flow', 'bounce', 'mirror'], allUnlocked: false, nextUnlock: null };

      var tabRow = el('div', { className: 'pg-motion-row' });
      [
        { id: 'maya', label: '🐕 Maya' },
        { id: 'kid', label: lang === 'pt' ? '🧒 Criança' : '🧒 Kid' },
        { id: 'mirror', label: lang === 'pt' ? '🪞 Yoga Espelho' : '🪞 Yoga Mirror' },
        { id: 'dance', label: lang === 'pt' ? '💃 Dança' : '💃 Dance' }
      ].forEach(function (tb) {
        var b = el('button', { type: 'button', className: 'pg-world-dock-btn', 'aria-pressed': String(motionTab === tb.id) }, tb.label);
        b.addEventListener('click', function () {
          motionTab = tb.id;
          renderMotionDock();
        });
        tabRow.appendChild(b);
      });
      tabRow.appendChild(el('span', { className: 'pg-motion-mastery', 'aria-live': 'polite' }, '★ ' + mastery.points + (mastery.nextUnlock ? ' · +' + mastery.nextUnlock.remaining + '→' + mastery.nextUnlock.label[lang] : ' · MAX')));
      var closeM = el('button', { type: 'button', className: 'pg-world-dock-btn', 'aria-label': lang === 'pt' ? 'Fechar movimentos' : 'Close moves' }, '✕');
      closeM.addEventListener('click', function () {
        closeAllWorldDocks('');
      });
      tabRow.appendChild(closeM);
      motionDock.appendChild(tabRow);

      var actRow = el('div', { className: 'pg-motion-row' });
      var v = getViewer();

      if (motionTab === 'maya') {
        if (!mayaEngaged) {
          var wakeMayaBtn = el('button', { type: 'button', className: 'pg-world-dock-btn' },
            lang === 'pt' ? '🐕 Chamar Maya [F] para brincar' : '🐕 Call Maya [F] to engage');
          wakeMayaBtn.addEventListener('click', function () {
            engageMaya(true);
            renderMotionDock();
          });
          actRow.appendChild(wakeMayaBtn);
        } else {
          var callM = el('button', { type: 'button', className: 'pg-world-dock-btn' }, lang === 'pt' ? '📍 Chamar Maya' : '📍 Call Maya');
          callM.addEventListener('click', function () {
            if (v && typeof v.summonMaya === 'function') v.summonMaya();
            ensureSoundActiveForInstrument();
            if (typeof toyAudio.playMayaYip === 'function') toyAudio.playMayaYip();
            announce(lang === 'pt' ? 'Maya está vindo!' : 'Maya is coming!');
          });
          actRow.appendChild(callM);
          var mActs = mLib ? mLib.MAYA_ACTIONS : [];
          mActs.forEach(function (act, idx) {
            var ab = el('button', { type: 'button', className: 'pg-world-dock-btn', title: idx < 5 ? ('Tecla ' + (idx + 1)) : '' }, act.emoji + ' ' + act.label[lang]);
            ab.addEventListener('click', function () { triggerMayaTrickUi(act.id); });
            actRow.appendChild(ab);
          });
        }
      } else if (motionTab === 'kid') {
        if (state.creatureId !== 'explorer') {
          var morphK = el('button', { type: 'button', className: 'pg-world-dock-btn' }, lang === 'pt' ? '🧒 Virar Criança (3ª pessoa)' : '🧒 Play as Kid (3rd person)');
          morphK.addEventListener('click', function () {
            state = Object.assign({}, state, { thirdPerson: true });
            persist();
            applyCreature('explorer', true);
            if (v && typeof v.setThirdPersonMode === 'function') v.setThirdPersonMode(true);
            renderMotionDock();
          });
          actRow.appendChild(morphK);
        }
        var kActs = mLib ? mLib.KID_IDLE_ACTIONS : [];
        kActs.forEach(function (act) {
          var kb = el('button', { type: 'button', className: 'pg-world-dock-btn' }, act.emoji + ' ' + act.label[lang]);
          kb.addEventListener('click', function () {
            if (state.creatureId !== 'explorer') {
              state = Object.assign({}, state, { thirdPerson: true });
              applyCreature('explorer', false);
              if (v && typeof v.setThirdPersonMode === 'function') v.setThirdPersonMode(true);
            }
            if (v && typeof v.triggerKidAction === 'function') v.triggerKidAction(act.id, 4.8);
            showShortMayaToast(act.emoji + ' ' + act.activity[lang]);
            announce(act.activity[lang]);
          });
          actRow.appendChild(kb);
        });
      } else if (motionTab === 'mirror') {
        var spOpts = [
          { id: 'all', label: lang === 'pt' ? 'Todos' : 'All' },
          { id: 'explorer', label: lang === 'pt' ? '🧒 Criança' : '🧒 Kid' },
          { id: 'dog', label: '🐕 Maya' },
          { id: 'ant', label: lang === 'pt' ? '🐜 Formiga' : '🐜 Ant' }
        ];
        spOpts.forEach(function (so) {
          var sb = el('button', { type: 'button', className: 'pg-world-dock-btn', 'aria-pressed': String(yogaMirrorSpecies === so.id) }, so.label);
          sb.addEventListener('click', function () {
            yogaMirrorSpecies = so.id;
            if (so.id === 'explorer' || so.id === 'dog' || so.id === 'ant') {
              var cid = so.id === 'dog' ? 'maya' : so.id;
              state = Object.assign({}, state, { thirdPerson: true });
              applyCreature(cid, false);
              if (v && typeof v.setThirdPersonMode === 'function') v.setThirdPersonMode(true);
            }
            if (v && typeof v.setMirrorYogaPose === 'function') {
              var stepNow = getActiveYogaStepPoseObj();
              v.setMirrorYogaPose(stepNow.pose, { allPoses: getRealYogaPoses(), species: yogaMirrorSpecies, active: true });
            }
            renderMotionDock();
          });
          actRow.appendChild(sb);
        });
        var allP = getRealYogaPoses();
        ['tadasana', 'urdhva-hastasana', 'vrksasana', 'adho-mukha-svanasana', 'urdhva-mukha-svanasana', 'virabhadrasana-i', 'balasana', 'savasana'].forEach(function (pid) {
          var pObj = allP.find(function (x) { return x && x.id === pid; });
          if (!pObj) return;
          var shortName = String(pObj.name || pid).split('(')[0].trim();
          var pb = el('button', { type: 'button', className: 'pg-world-dock-btn' }, shortName);
          pb.addEventListener('click', function () {
            yogaMirrorEnabled = true;
            if (activeDanceId) { stopDanceLoop(); activeDanceId = ''; if (v && typeof v.setDanceMode === 'function') v.setDanceMode('', false); }
            if (v && typeof v.setMirrorYogaPose === 'function') {
              v.setMirrorYogaPose(pObj, { allPoses: allP, species: yogaMirrorSpecies, active: true });
            }
            if (v && typeof v.summonMaya === 'function' && (yogaMirrorSpecies === 'all' || yogaMirrorSpecies === 'dog')) v.summonMaya();
            var pr = recordMirroredPose(state, pObj.id);
            if (pr.isNew) {
              state = pr.state;
              persist();
              syncStaticLabels();
              if (pr.unlockedNow && pr.unlockedNow.length) {
                var dm = mLib && mLib.getDanceMeta(pr.unlockedNow[0]);
                showShortMayaToast('🎉 ' + (lang === 'pt' ? 'Dança desbloqueada: ' : 'Dance unlocked: ') + (dm ? dm.label[lang] : pr.unlockedNow[0]) + '!');
                if (typeof toyAudio.playFanfare === 'function') toyAudio.playFanfare();
              }
            }
            showShortMayaToast('🪞 ' + shortName);
            announce(shortName);
            renderMotionDock();
          });
          actRow.appendChild(pb);
        });
        var goYogaBtn = el('button', { type: 'button', className: 'pg-world-dock-btn is-active' }, lang === 'pt' ? '🧘 Lençol (76)' : '🧘 Sheet (76)');
        goYogaBtn.addEventListener('click', function () { openInWorldYoga('yoga'); });
        actRow.appendChild(goYogaBtn);
        var clearMir = el('button', { type: 'button', className: 'pg-world-dock-btn' }, lang === 'pt' ? 'Livre' : 'Free');
        clearMir.addEventListener('click', function () {
          if (v && typeof v.setMirrorYogaPose === 'function') v.setMirrorYogaPose(null, { active: false });
          announce(lang === 'pt' ? 'Posturas livres.' : 'Free movement.');
        });
        actRow.appendChild(clearMir);
      } else if (motionTab === 'dance') {
        var dModes = mLib ? mLib.DANCE_MODES : [];
        dModes.forEach(function (dm) {
          var isUnlocked = mastery.unlockedDances.indexOf(dm.id) >= 0;
          var lbl = (isUnlocked ? dm.emoji + ' ' : '🔒 ') + dm.label[lang];
          var db = el('button', {
            type: 'button',
            className: 'pg-world-dock-btn' + (activeDanceId === dm.id ? ' is-active' : ''),
            'aria-pressed': String(activeDanceId === dm.id),
            title: isUnlocked ? dm.desc[lang] : (lang === 'pt' ? 'Desbloqueie com ' + dm.unlockAt + ' truques/posturas!' : 'Unlock at ' + dm.unlockAt + ' tricks/poses!')
          }, lbl);
          db.addEventListener('click', function () {
            if (!isUnlocked) {
              showShortMayaToast(lang === 'pt' ? 'Pratique mais ' + (dm.unlockAt - mastery.points) + ' truques/posturas para desbloquear ' + dm.label.pt + '!' : 'Try ' + (dm.unlockAt - mastery.points) + ' more tricks/poses to unlock ' + dm.label.en + '!');
              return;
            }
            toggleDance(dm.id);
          });
          actRow.appendChild(db);
        });
        if (activeDanceId) {
          var pauseBtn = el('button', { type: 'button', className: 'pg-world-dock-btn' }, dancePaused ? (lang === 'pt' ? '▶ Retomar Som' : '▶ Resume Beat') : (lang === 'pt' ? '⏸ Pausar Som' : '⏸ Mute Beat'));
          pauseBtn.addEventListener('click', function () {
            dancePaused = !dancePaused;
            if (dancePaused) stopDanceLoop();
            else startDanceLoop(activeDanceId);
            renderMotionDock();
          });
          actRow.appendChild(pauseBtn);
          var stopBtn = el('button', { type: 'button', className: 'pg-world-dock-btn' }, lang === 'pt' ? '⏹ Parar' : '⏹ Stop');
          stopBtn.addEventListener('click', function () { toggleDance(''); });
          actRow.appendChild(stopBtn);
        } else if (!mastery.allUnlocked) {
          var unlockAll = el('button', { type: 'button', className: 'pg-world-dock-btn' }, lang === 'pt' ? '✨ Liberar Tudo' : '✨ Unlock All');
          unlockAll.addEventListener('click', function () {
            state = Object.assign({}, state, { motionMastery: Object.assign({}, sanitizeMotionMastery(state.motionMastery), { allUnlocked: true }) });
            persist();
            if (typeof toyAudio.playFanfare === 'function') toyAudio.playFanfare();
            showShortMayaToast(lang === 'pt' ? '🎉 Todas as danças liberadas!' : '🎉 All dances unlocked!');
            renderMotionDock();
          });
          actRow.appendChild(unlockAll);
        }
      }
      motionDock.appendChild(actRow);
    }

    function toggleMotionDock(tab) {
      if (!motionDock.hidden && (!tab || motionTab === tab)) {
        closeAllWorldDocks('');
        return;
      }
      if (tab) motionTab = tab;
      else if (!mayaEngaged && motionTab === 'maya') motionTab = 'kid';
      closeModal();
      closeBuildPanel();
      closeAllWorldDocks('motion');
      activeWorldDockMode = 'motion';
      motionDock.hidden = false;
      root.classList.add('is-motion-open');
      btnMoves.setAttribute('aria-pressed', 'true');
      renderMotionDock();
      startWorldOverlayLoop();
    }

    function stopBreatheLoop() {
      breatheRunning = false;
      if (breatheTimer) { window.clearTimeout(breatheTimer); breatheTimer = null; }
    }

    function stepBreathePhase() {
      if (!breatheRunning || yogaSheetMode !== 'breathe') return;
      var cfgs = getRealBreatheConfigs();
      var cfg = cfgs[breatheCfgIdx];
      if (!cfg || !Array.isArray(cfg.phases) || !cfg.phases.length) return;
      ensureYogaSheetDom();
      var ph = cfg.phases[breathePhaseIdx % cfg.phases.length];
      sheetBreatheLabel.textContent = ph.label || '';
      sheetBreatheHint.textContent = (cfg.name || '') + ' · ' + (ph.hint || '');
      var s0 = Number(ph.s0) || 0.54;
      var s1 = Number(ph.s1) || 1.0;
      var ms = Math.max(600, Number(ph.ms) || 4000);
      var isInhale = s1 > s0 + 0.03;
      var isExhale = s1 < s0 - 0.03;
      var sunsetMid = isInhale ? '#fb923c' : (isExhale ? '#d95d6e' : '#f59e0b');
      var sunsetGlow = isInhale ? 'rgba(251, 146, 60, 0.55)' : (isExhale ? 'rgba(217, 93, 110, 0.48)' : 'rgba(245, 158, 11, 0.52)');
      sheetBreatheOrb.style.transition = 'none';
      sheetBreatheOrb.style.transform = 'scale(' + s0 + ')';
      sheetBreatheOrb.style.setProperty('--orb-mid', ph.color || '#14b8a6');
      sheetBreatheOrb.style.setProperty('--orb-sunset-mid', sunsetMid);
      sheetBreatheOrb.style.setProperty('--orb-sunset-glow', sunsetGlow);
      void sheetBreatheOrb.offsetWidth;
      sheetBreatheOrb.style.transition = 'transform ' + (ms / 1000).toFixed(2) + 's ease-in-out';
      sheetBreatheOrb.style.transform = 'scale(' + s1 + ')';
      if (typeof toyAudio.playTone === 'function') {
        toyAudio.playTone(s1 > s0 ? 329.6 : (s1 < s0 ? 220.0 : 261.6), 0.65, 0.08, 'sine', 0);
      }
      breathePhaseIdx = (breathePhaseIdx + 1) % cfg.phases.length;
      breatheTimer = window.setTimeout(stepBreathePhase, ms);
    }

    function renderYogaDock() {
      while (yogaDock.firstChild) yogaDock.removeChild(yogaDock.firstChild);
      var allPoses = getRealYogaPoses();
      var allBreaths = getRealBreatheConfigs();

      var modeYogaBtn = el('button', { type: 'button', className: 'pg-world-dock-btn', 'aria-pressed': String(yogaSheetMode === 'yoga') }, '🧘 Yoga (' + allPoses.length + ')');
      var modeBreathBtn = el('button', { type: 'button', className: 'pg-world-dock-btn', 'aria-pressed': String(yogaSheetMode === 'breathe') }, '🌬️ ' + (state.lang === 'pt' ? 'Respiração' : 'Breathing') + ' (' + allBreaths.length + ')');

      modeYogaBtn.addEventListener('click', function () {
        stopBreatheLoop();
        yogaSheetMode = 'yoga';
        ensureYogaSheetDom();
        sheetSvgEl.hidden = false;
        sheetCaptionEl.hidden = false;
        sheetBreatheWrap.hidden = true;
        applyYogaPoseToSheet(allPoses[yogaPoseIdx], true);
        renderYogaDock();
      });
      modeBreathBtn.addEventListener('click', function () {
        stopYogaTimer();
        yogaSheetMode = 'breathe';
        ensureYogaSheetDom();
        sheetSvgEl.hidden = true;
        sheetCaptionEl.hidden = true;
        sheetBreatheWrap.hidden = false;
        breathePhaseIdx = 0;
        breatheRunning = true;
        stepBreathePhase();
        renderYogaDock();
      });

      yogaDock.appendChild(modeYogaBtn);
      yogaDock.appendChild(modeBreathBtn);

      if (yogaSheetMode === 'yoga') {
        var seqList = getYogaSequenceList();
        var curSeq = getActiveYogaSequence();
        var seqSel = document.createElement('select');
        seqSel.setAttribute('aria-label', state.lang === 'pt' ? 'Sequência de Yoga' : 'Yoga Sequence');
        seqList.forEach(function (sq) {
          var opt = document.createElement('option');
          opt.value = sq.id;
          opt.textContent = (sq.name || sq.id) + ' (' + sq.poses.length + ')';
          if (curSeq && sq.id === curSeq.id) opt.selected = true;
          seqSel.appendChild(opt);
        });
        seqSel.addEventListener('change', function () {
          activeYogaSeqKey = seqSel.value;
          yogaSeqIdx = 0;
          var step = getActiveYogaStepPoseObj();
          applyYogaPoseToSheet(step.pose, true);
          sheetCaptionEl.textContent = step.label + ' · ' + (step.pose.name || '');
          renderYogaDock();
        });

        var prevBtn = el('button', { type: 'button', className: 'pg-world-dock-btn', 'aria-label': tr('yogaPrev') }, '←');
        var playBtn = el('button', { type: 'button', className: 'pg-world-dock-btn' + (yogaAutoTimer ? ' is-active' : ''), 'aria-pressed': String(Boolean(yogaAutoTimer)) }, yogaAutoTimer ? '⏸ Pausar' : '▶ Play');
        var nextBtn = el('button', { type: 'button', className: 'pg-world-dock-btn', 'aria-label': tr('yogaNext') }, '→');

        function showCurrentSeqStep(playChime) {
          var step = getActiveYogaStepPoseObj();
          applyYogaPoseToSheet(step.pose, playChime);
          sheetCaptionEl.textContent = step.label + ' · ' + (step.pose.name || '');
        }

        prevBtn.addEventListener('click', function () {
          var len = (curSeq && curSeq.poses && curSeq.poses.length) || 1;
          yogaSeqIdx = (yogaSeqIdx + len - 1) % len;
          showCurrentSeqStep(true);
        });
        nextBtn.addEventListener('click', function () {
          var len = (curSeq && curSeq.poses && curSeq.poses.length) || 1;
          yogaSeqIdx = (yogaSeqIdx + 1) % len;
          showCurrentSeqStep(true);
        });
        playBtn.addEventListener('click', function () {
          if (yogaAutoTimer) {
            window.clearInterval(yogaAutoTimer);
            yogaAutoTimer = null;
          } else {
            ensureSoundActiveForInstrument();
            showCurrentSeqStep(true);
            yogaAutoTimer = window.setInterval(function () {
              if (activeWorldDockMode !== 'yoga' || yogaSheetMode !== 'yoga') {
                window.clearInterval(yogaAutoTimer); yogaAutoTimer = null; return;
              }
              var activeSq = getActiveYogaSequence();
              var len = (activeSq && activeSq.poses && activeSq.poses.length) || 1;
              yogaSeqIdx = (yogaSeqIdx + 1) % len;
              showCurrentSeqStep(true);
            }, 4500);
          }
          renderYogaDock();
        });
        yogaDock.appendChild(prevBtn);
        yogaDock.appendChild(seqSel);
        yogaDock.appendChild(playBtn);
        yogaDock.appendChild(nextBtn);
        var mirBtn = el('button', { type: 'button', className: 'pg-world-dock-btn', 'aria-pressed': String(yogaMirrorEnabled) }, state.lang === 'pt' ? '🪞 Espelhar' : '🪞 Mirror');
        mirBtn.addEventListener('click', function () {
          yogaMirrorEnabled = !yogaMirrorEnabled;
          var vm = getViewer();
          if (yogaMirrorEnabled) {
            var curS = getActiveYogaStepPoseObj();
            if (vm && typeof vm.setMirrorYogaPose === 'function') vm.setMirrorYogaPose(curS.pose, { allPoses: allPoses, species: yogaMirrorSpecies, active: true });
            if (vm && typeof vm.summonMaya === 'function') vm.summonMaya();
          } else if (vm && typeof vm.setMirrorYogaPose === 'function') {
            vm.setMirrorYogaPose(null, { active: false });
          }
          renderYogaDock();
        });
        var danceLinkBtn = el('button', { type: 'button', className: 'pg-world-dock-btn' }, '💃');
        danceLinkBtn.setAttribute('aria-label', state.lang === 'pt' ? 'Abrir danças e truques' : 'Open dances and tricks');
        danceLinkBtn.addEventListener('click', function () { toggleMotionDock('dance'); });
        yogaDock.appendChild(mirBtn);
        yogaDock.appendChild(danceLinkBtn);
      } else {
        var bSel = document.createElement('select');
        bSel.setAttribute('aria-label', 'Exercício de respiração');
        allBreaths.forEach(function (bc, idx) {
          var opt = document.createElement('option');
          opt.value = String(idx);
          opt.textContent = bc.name;
          if (idx === breatheCfgIdx) opt.selected = true;
          bSel.appendChild(opt);
        });
        bSel.addEventListener('change', function () {
          stopBreatheLoop();
          breatheCfgIdx = Math.max(0, Math.min(allBreaths.length - 1, Number(bSel.value) || 0));
          breathePhaseIdx = 0;
          breatheRunning = true;
          stepBreathePhase();
        });
        var bToggle = el('button', { type: 'button', className: 'pg-world-dock-btn', 'aria-pressed': String(breatheRunning) }, breatheRunning ? '⏸' : '▶');
        bToggle.addEventListener('click', function () {
          if (breatheRunning) stopBreatheLoop();
          else { breatheRunning = true; stepBreathePhase(); }
          renderYogaDock();
        });
        yogaDock.appendChild(bSel);
        yogaDock.appendChild(bToggle);
      }

      var closeD = el('button', { type: 'button', className: 'pg-world-dock-btn', 'aria-label': 'Fechar' }, '✕');
      closeD.addEventListener('click', function () {
        stopBreatheLoop();
        if (yogaAutoTimer) { window.clearInterval(yogaAutoTimer); yogaAutoTimer = null; }
        closeAllWorldDocks('');
        yogaSheetOverlay.hidden = true;
      });
      yogaDock.appendChild(closeD);
    }

    function openInWorldYoga(mode) {
      closeModal();
      closeBuildPanel();
      stopMandalaSpin();
      stopBreatheLoop();
      if (yogaAutoTimer) { window.clearInterval(yogaAutoTimer); yogaAutoTimer = null; }
      notifyCloseOuterPopups();
      closeAllWorldDocks('yoga');
      activeWorldDockMode = 'yoga';
      yogaSheetMode = mode === 'breathe' ? 'breathe' : 'yoga';
      var v = getViewer();
      if (v) {
        enterWalkMode();
        if (typeof v.teleportWalkPreset === 'function') v.teleportWalkPreset('yoga-bambu');
      }
      ensureYogaSheetDom();
      sheetSvgEl.hidden = yogaSheetMode !== 'yoga';
      if (sheetCaptionEl) sheetCaptionEl.hidden = !(sheetDetailsShown && yogaSheetMode === 'yoga');
      sheetBreatheWrap.hidden = yogaSheetMode !== 'breathe';
      yogaDock.hidden = false;
      loadSavedYogaSequencesFromApp();
      if (yogaSheetMode === 'yoga') {
        var initStep = getActiveYogaStepPoseObj();
        applyYogaPoseToSheet(initStep.pose, true);
        sheetCaptionEl.textContent = initStep.label + ' · ' + (initStep.pose.name || '');
      }
      else { breathePhaseIdx = 0; breatheRunning = true; stepBreathePhase(); }
      renderYogaDock();
      startWorldOverlayLoop();
    }

    function flashDrumTongueButton(idx, durMs) {
      var btns = drumDock.querySelectorAll('.pg-drum-tongue-btn');
      var b = btns[idx];
      if (!b) return;
      b.classList.add('is-hit', 'is-flash');
      drumMemoryTimers.push(window.setTimeout(function () {
        b.classList.remove('is-hit', 'is-flash');
      }, durMs || 280));
    }

    function playDrumMemorySequence() {
      clearDrumMemoryTimers();
      if (!drumMemoryState || !drumMemoryState.active) return;
      drumMemoryState.phase = 'showing';
      renderDrumDock();
      var seq = drumMemoryState.sequence.slice();
      var stepMs = Math.max(300, 520 - (drumMemoryState.level - 1) * 24);
      seq.forEach(function (tIdx, i) {
        drumMemoryTimers.push(window.setTimeout(function () {
          if (!drumMemoryState || !drumMemoryState.active) return;
          ensureSoundActiveForInstrument();
          toyAudio.playDrumNote(tIdx, 0);
          flashDrumTongueButton(tIdx, Math.round(stepMs * 0.68));
        }, 280 + i * stepMs));
      });
      drumMemoryTimers.push(window.setTimeout(function () {
        if (!drumMemoryState || !drumMemoryState.active) return;
        drumMemoryState.phase = 'input';
        renderDrumDock();
      }, 320 + seq.length * stepMs));
    }

    function handleDrumTongueHit(idx) {
      ensureSoundActiveForInstrument();
      toyAudio.playDrumNote(idx, 0);
      flashDrumTongueButton(idx, 180);
      if (drumMemoryState && drumMemoryState.active) {
        if (drumMemoryState.phase !== 'input') return;
        var res = advanceDrumMemoryInput(drumMemoryState, idx);
        drumMemoryState = res.state;
        drumBestLevel = Math.max(drumBestLevel, drumMemoryState.bestLevel || 1);
        if (res.event === 'wrong') {
          if (typeof toyAudio.playTone === 'function') toyAudio.playTone(145, 0.28, 0.16, 'sawtooth', 0.05);
          flashDrumTongueButton(res.expected, 460);
          renderDrumDock();
        } else if (res.event === 'level_up') {
          renderDrumDock();
          drumMemoryTimers.push(window.setTimeout(function () {
            playDrumMemorySequence();
          }, 520));
        } else {
          renderDrumDock();
        }
      }
    }

    function startDrumMemoryGame() {
      drumMemoryState = createDrumMemoryState({ bestLevel: drumBestLevel });
      playDrumMemorySequence();
    }

    function renderDrumDock() {
      while (drumDock.firstChild) drumDock.removeChild(drumDock.firstChild);
      var titleTxt = drumMemoryState && drumMemoryState.active
        ? (drumMemoryState.phase === 'showing'
          ? ('🔦 Observe Nível ' + drumMemoryState.level + '…')
          : (drumMemoryState.phase === 'failed'
            ? ('❌ Fim! Recorde Nv.' + drumBestLevel)
            : ('🧠 Repita (' + drumMemoryState.inputIdx + '/' + drumMemoryState.sequence.length + ') · Nv.' + drumMemoryState.level)))
        : '🥁 Tambor (Ateliê)';
      drumDock.appendChild(el('span', { style: 'font-size:0.78rem;font-weight:800;color:#fde68a;', 'aria-live': 'polite' }, titleTxt));
      var tongueCols = ['#dc7a33', '#eab308', '#34d399', '#38bdf8'];
      for (var ti = 0; ti < 4; ti++) {
        (function (idx) {
          var note = DRUM_NOTES[idx];
          var tb = el('button', { type: 'button', className: 'pg-drum-tongue-btn', 'aria-label': note.label + ' (' + (idx + 1) + ')' }, note.label + ' [' + (idx + 1) + ']');
          tb.style.background = tongueCols[idx];
          tb.addEventListener('click', function () { handleDrumTongueHit(idx); });
          drumDock.appendChild(tb);
        })(ti);
      }
      var memBtn = el('button', {
        type: 'button',
        className: 'pg-world-dock-btn',
        'aria-pressed': String(Boolean(drumMemoryState && drumMemoryState.active && drumMemoryState.phase !== 'failed'))
      }, (drumMemoryState && drumMemoryState.active && drumMemoryState.phase === 'failed') ? '↻ Tentar de Novo' : '🧠 Memória');
      memBtn.addEventListener('click', startDrumMemoryGame);
      var melBtn = el('button', { type: 'button', className: 'pg-world-dock-btn' }, '🎵 Melodia');
      melBtn.addEventListener('click', function () {
        clearDrumMemoryTimers();
        if (drumMemoryState) drumMemoryState.active = false;
        renderDrumDock();
        ensureSoundActiveForInstrument();
        if (typeof toyAudio.playDrumMelody === 'function') toyAudio.playDrumMelody([0, 2, 1, 3, 2, 0], 0.25);
      });
      var closeD = el('button', { type: 'button', className: 'pg-world-dock-btn', 'aria-label': 'Fechar' }, '✕');
      closeD.addEventListener('click', function () {
        closeAllWorldDocks('');
      });
      drumDock.appendChild(memBtn);
      drumDock.appendChild(melBtn);
      drumDock.appendChild(closeD);
    }

    function openInWorldDrum(skipTeleport) {
      closeModal();
      closeBuildPanel();
      if (mandala3dActive) closeMandala3dArena(true);
      stopBreatheLoop();
      if (yogaAutoTimer) { window.clearInterval(yogaAutoTimer); yogaAutoTimer = null; }
      notifyCloseOuterPopups();
      closeAllWorldDocks('drum');
      activeWorldDockMode = 'drum';
      var v = getViewer();
      if (v && !skipTeleport) {
        enterWalkMode();
        if (typeof v.teleportWalkPreset === 'function') v.teleportWalkPreset('atelie-drum');
      }
      drumDock.hidden = false;
      renderDrumDock();
      startWorldOverlayLoop();
    }

    function renderBlindsDock() {
      while (blindsDock.firstChild) blindsDock.removeChild(blindsDock.firstChild);
      blindsDock.appendChild(el('span', { style: 'font-size:0.78rem;font-weight:800;color:#bae6fd;' }, '🪟 Persianas'));
      var zones = [
        { k: 'forest', label: state.lang === 'pt' ? 'Reserva (Fundos)' : 'Forest (North)' },
        { k: 'dome', label: state.lang === 'pt' ? 'Domo (Leste)' : 'Dome (East)' },
        { k: 'atelie', label: state.lang === 'pt' ? 'Ateliê (Oeste)' : 'Ateliê (West)' }
      ];
      zones.forEach(function (z) {
        var wrap = el('label', { style: 'display:inline-flex;align-items:center;gap:0.28rem;font-size:0.75rem;font-weight:700;color:#e2e8f0;' });
        wrap.appendChild(document.createTextNode(z.label));
        var rng = document.createElement('input');
        rng.type = 'range'; rng.min = '0'; rng.max = '100'; rng.step = '10';
        rng.value = String(Math.round((blindsState[z.k] || 0) * 100));
        rng.style.width = '70px';
        rng.addEventListener('input', function () {
          blindsState[z.k] = Number(rng.value) / 100;
          var vw = getViewer();
          if (vw && typeof vw.updateWorldState === 'function') {
            vw.updateWorldState({ houseBlinds: Object.assign({}, blindsState) });
          }
        });
        wrap.appendChild(rng);
        blindsDock.appendChild(wrap);
      });
      var closeD = el('button', { type: 'button', className: 'pg-world-dock-btn', 'aria-label': 'Fechar' }, '✕');
      closeD.addEventListener('click', function () {
        activeWorldDockMode = '';
        blindsDock.hidden = true;
      });
      blindsDock.appendChild(closeD);
    }

    function openBlindsDock() {
      closeModal();
      closeBuildPanel();
      notifyCloseOuterPopups();
      closeAllWorldDocks('blinds');
      activeWorldDockMode = 'blinds';
      blindsDock.hidden = false;
      renderBlindsDock();
    }

    // Direct 3D Ateliê Slit Drum & Wall Mandala Playground interaction (works in BOTH Game Mode & standard 3D mode!)
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('paraiso:atelier-drum-hit', function (ev) {
        var tIdx = (ev && ev.detail && Number.isFinite(ev.detail.tongueIndex)) ? ev.detail.tongueIndex : 0;
        if (!active) {
          playgroundPeekActive = true;
          root.classList.add('is-playground-peek');
          root.hidden = false;
        }
        if (activeWorldDockMode !== 'drum') {
          openInWorldDrum(true);
        }
        handleDrumTongueHit(tIdx);
      });
      window.addEventListener('paraiso:atelier-mandala-touch', function () {
        if (!active) {
          playgroundPeekActive = true;
          root.classList.add('is-playground-peek');
          root.hidden = false;
        }
        closeModal();
        closeBuildPanel();
        notifyCloseOuterPopups();
        closeAllWorldDocks('portal');
        spinWallMandala();
        startWorldOverlayLoop();
      });
      window.addEventListener('paraiso:jamaxi-backpack-touch', function () {
        if (!active) {
          playgroundPeekActive = true;
          root.classList.add('is-playground-peek');
          root.hidden = false;
        }
        openWaimiriLabyrinthPanel(labyrinthState ? labyrinthState.level : 1);
      });
    }

    function startWorldOverlayLoop() {
      if (worldOverlayRaf) return;
      lastM3dFrameMs = 0;
      function tick(nowMs) {
        if (!active && !playgroundPeekActive) {
          worldOverlayRaf = 0;
          yogaSheetOverlay.hidden = true;
          worldArrowEl.hidden = true;
          catcherReticle.hidden = true;
          clearMandala3dCanvas();
          mandalaPortalDock.hidden = true;
          mandala3dHud.hidden = true;
          mandala3dDock.hidden = true;
          mandala3dGameOver.hidden = true;
          if (typeof labyrinthWallDock !== 'undefined') labyrinthWallDock.hidden = true;
          return;
        }
        var dtSec = lastM3dFrameMs ? Math.min(0.08, Math.max(0.001, (nowMs - lastM3dFrameMs) / 1000)) : 0.016;
        lastM3dFrameMs = nowMs;
        var v = getViewer();
        var rectW = root.clientWidth || window.innerWidth || 1280;
        var rectH = root.clientHeight || window.innerHeight || 720;

        renderMandalaWorldAndArena(v, rectW, rectH, dtSec);
        updateWaimiriLabyrinthWallAndGame(v, dtSec);

        if (activeWorldDockMode === 'drum' && v && typeof v.getAtelieDrumWorldPos === 'function') {
          var dPos = v.getAtelieDrumWorldPos();
          // Tight intelligent proximity invalidation: auto-close drum dock as soon as player walks > 2.8m away!
          if (dPos && v.getMode && v.getMode() === 'walk' && dPos.distM > 2.85) {
            closeAllWorldDocks('');
          }
        }
        if (activeWorldDockMode === 'blinds' && v && typeof v.getWalkPosition === 'function' && v.getMode && v.getMode() === 'walk') {
          var bpNow = v.getWalkPosition();
          if (Math.hypot(bpNow.x - 91.85, bpNow.z - 22.75) > 8.8) {
            closeAllWorldDocks('');
          }
        }
        if (activeModal && activeModalAnchor && v && typeof v.getWalkPosition === 'function' && v.getMode && v.getMode() === 'walk') {
          var mpNow = v.getWalkPosition();
          if (Math.hypot(mpNow.x - activeModalAnchor.x, mpNow.z - activeModalAnchor.z) > (activeModalAnchor.maxDistM || 2.3)) {
            closeModal();
          }
        }
        if (active && v && typeof v.getYogaSheetScreenRect === 'function' && !activeModal) {
          var sRect = v.getYogaSheetScreenRect(rectW, rectH);
          if (sRect) {
            ensureYogaSheetDom();
            yogaSheetOverlay.hidden = false;
            var twGlow = Number(sRect.twilightGlow) || 0;
            var nBlend = Number(sRect.nightBlend) || 0;
            var isSunsetSheet = twGlow >= 0.28 && !(nBlend > 0.86 && twGlow < 0.55);
            var isNightSheet = !isSunsetSheet && Boolean(sRect.isNight || nBlend >= 0.65);
            yogaSheetOverlay.classList.toggle('is-sunset', isSunsetSheet);
            yogaSheetOverlay.classList.toggle('is-night', isNightSheet);
            yogaSheetOverlay.style.left = Math.round(sRect.x) + 'px';
            yogaSheetOverlay.style.top = Math.round(sRect.y) + 'px';
            yogaSheetOverlay.style.width = Math.round(sRect.width) + 'px';
            yogaSheetOverlay.style.height = Math.round(sRect.height) + 'px';
            // Keep pose name & corner config link hidden by default — show ONLY on close interaction!
            var canShowSheetUi = sRect.distM <= 5.2 && sRect.width >= 150 && sRect.height >= 100;
            if (!canShowSheetUi) sheetDetailsShown = false;
            if (sheetCfgLink) sheetCfgLink.hidden = !(canShowSheetUi && sheetDetailsShown);
            if (sheetCaptionEl && yogaSheetMode === 'yoga') sheetCaptionEl.hidden = !(canShowSheetUi && sheetDetailsShown);
            if (activeWorldDockMode === '' && sRect.distM < 4.6) {
              notifyCloseOuterPopups();
              closeAllWorldDocks('yoga');
              activeWorldDockMode = 'yoga';
              yogaDock.hidden = false;
              applyYogaPoseToSheet(getRealYogaPoses()[yogaPoseIdx], false);
              renderYogaDock();
            } else if (activeWorldDockMode === 'yoga' && sRect.distM > 5.4) {
              closeAllWorldDocks('');
            }
          } else {
            yogaSheetOverlay.hidden = true;
            if (activeWorldDockMode === 'yoga') closeAllWorldDocks('');
          }
        } else {
          yogaSheetOverlay.hidden = true;
        }

        if (v && typeof v.projectWorldPoint === 'function' && !activeModal) {
          var arrowPos = null;
          var arrowTxt = '';
          if (mayaEngaged && !mayaBubble.hidden && typeof v.getMayaWorldPose === 'function') {
            var mp = v.getMayaWorldPose();
            if (mp && mp.found) {
              arrowPos = v.projectWorldPoint(mp.x, mp.y + 0.92, mp.z, rectW, rectH);
              arrowTxt = '🐾 Maya';
            }
          } else if (currentNearby && currentNearby.sticker) {
            var sLive = typeof v.getLiveSpecimenPositions === 'function' ? (v.getLiveSpecimenPositions()[currentNearby.sticker.csvId] || currentNearby.sticker) : currentNearby.sticker;
            if (sLive && Number.isFinite(sLive.x)) {
              arrowPos = v.projectWorldPoint(sLive.x, (sLive.y || 3.0) + 0.55, sLive.z, rectW, rectH);
              arrowTxt = currentNearby.sticker.emoji + ' [E]';
            }
          }
          if (arrowPos && arrowPos.x > 30 && arrowPos.x < rectW - 30 && arrowPos.y > 40 && arrowPos.y < rectH - 40) {
            worldArrowEl.hidden = false;
            worldArrowEl.style.left = Math.round(arrowPos.x) + 'px';
            worldArrowEl.style.top = Math.round(arrowPos.y) + 'px';
            worldArrowPill.textContent = arrowTxt;
          } else {
            worldArrowEl.hidden = true;
          }
        } else {
          worldArrowEl.hidden = true;
        }

        if (v && typeof v.projectWorldPoint === 'function' && currentNearby && !activeModal && !opticsMode && currentNearby.sticker.category === 'insect') {
          var lp = typeof v.getLiveSpecimenPositions === 'function' ? (v.getLiveSpecimenPositions()[currentNearby.sticker.csvId] || currentNearby.sticker) : currentNearby.sticker;
          var sp = lp && Number.isFinite(lp.x) ? v.projectWorldPoint(lp.x, (lp.y || 2.8) + 0.15, lp.z, rectW, rectH) : null;
          var locked = Boolean(sp && Math.hypot(sp.x - rectW * 0.5, sp.y - rectH * 0.48) < 72);
          catcherReticle.hidden = false;
          catcherReticle.classList.toggle('is-locked', locked);
          catcherLabel.textContent = locked
            ? (state.lang === 'pt' ? '✨ ENCAIXOU! [E]' : '✨ LOCKED! [E]')
            : (currentNearby.sticker.emoji + ' ' + (state.lang === 'pt' ? 'Alinhe no círculo' : 'Align in ring'));
        } else {
          catcherReticle.hidden = true;
        }

        worldOverlayRaf = window.requestAnimationFrame(tick);
      }
      worldOverlayRaf = window.requestAnimationFrame(tick);
    }

    // Shared modal container
    var modalBackdrop = el('div', { className: 'pg-modal-backdrop', hidden: true });
    var modalCard = el('div', { className: 'pg-card', role: 'dialog', 'aria-modal': 'true', tabindex: '-1' });
    modalBackdrop.appendChild(modalCard);
    root.appendChild(modalBackdrop);

    stageEl.appendChild(root);

    function applyExplorerOutfit(outfitId, announceIt) {
      var outfit = getExplorerOutfit(outfitId);
      state = setExplorerOutfitState(state, outfit.id);
      persist();
      if (!state.thirdPerson) {
        toggleThirdPerson(true);
      }
      var vwOut = getViewer();
      if (vwOut && typeof vwOut.setExplorerOutfit === 'function') {
        vwOut.setExplorerOutfit(outfit.id);
      }
      syncStaticLabels();
      if (announceIt) {
        toyAudio.playMorph(640);
        trackEvent('explorer_outfit_change', { outfit_id: outfit.id });
        var toastMsg = tr('outfitChangedToast', { name: outfit.emoji + ' ' + outfit.name[state.lang] });
        showShortMayaToast(toastMsg + ' — ' + outfit.desc[state.lang]);
        announce(toastMsg);
      }
    }

    function applyCreature(creatureId, announceIt) {
      var creature = getCreature(creatureId);
      state = setCreatureState(state, creature.id);
      persist();
      root.setAttribute('data-creature', creature.id);
      if (typeof morphToggleIcon !== 'undefined' && typeof morphToggleLabel !== 'undefined') {
        while (morphToggleIcon.firstChild) morphToggleIcon.removeChild(morphToggleIcon.firstChild);
        morphToggleIcon.appendChild(makeCreatureIconNode(creature.id, creature.emoji));
        morphToggleLabel.textContent = creature.name[state.lang];
      }
      var vwCheck = getViewer();
      var inIso = (vwCheck && typeof vwCheck.getMode === 'function' && vwCheck.getMode() === 'isometric') || getViewMode() === 'diorama';
      morphDock.hidden = Boolean(inIso && !mandala3dActive);
      btnOutfitToggle.hidden = morphDock.hidden || creature.id !== 'explorer';
      btnHeadlamp.hidden = morphDock.hidden || creature.id !== 'explorer';
      outfitDock.hidden = morphDock.hidden || creature.id !== 'explorer' || !outfitDrawerOpen;

      var activeScale = getActiveCreatureScale(creature.id);
      if (typeof syncMorphScaleUi === 'function') syncMorphScaleUi();
      var viewer = getViewer();
      if (viewer && typeof viewer.setCreatureProfile === 'function') {
        viewer.setCreatureProfile({
          id: creature.id,
          outfit: creature.id === 'explorer' ? getExplorerOutfit(state.explorerOutfit).id : undefined,
          modelScale: activeScale,
          eyeHeightM: creature.eyeHeightM * Math.pow(activeScale, 0.85),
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

      if (announceIt && !mandala3dActive) {
        toyAudio.playMorph(creature.soundPitch);
        trackEvent('creature_morph', { creature_id: creature.id, view_mode: state.thirdPerson ? '3p' : '1p' });
        var crRoleInfo = BioEdu && BioEdu.CREATURE_ROLES && BioEdu.CREATURE_ROLES[creature.id];
        var crRoleBadge = crRoleInfo ? BioEdu.getRole(crRoleInfo.role) : null;
        var baseMsg = tr('mayaMorphed', { name: creature.emoji + ' ' + creature.name[state.lang], note: creature.note[state.lang] });
        var msg = crRoleBadge
          ? baseMsg + ' — ' + crRoleBadge.emoji + ' ' + crRoleBadge.label[state.lang] + ': ' + crRoleInfo.tip[state.lang]
          : baseMsg;
        mayaAvatar.hidden = !mayaEngaged;
        mayaNameEl.textContent = mayaEngaged ? tr('mayaTitle') : (state.lang === 'pt' ? '🌿 Paraíso' : '🌿 Paradise');
        mayaDirPill.hidden = true;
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
      else if (activeModal === 'mandalas') openMandalaModal();
      else if (activeModal === 'yoga') openYogaModal();
      else if (activeModal === 'plant') openPlantModal();
      else if (activeModal === 'timeline') openTimelineModal();
      else if (activeModal === 'build-tab') openBuildTabModal();
      else if (activeModal === 'sunset') openSunsetPhotoModal(false);
      else if (activeModal === 'experiences') openExperiencesModal();
      else if (activeModal === 'shortcuts') openShortcutsIntroModal();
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
      mandala3dBtnLabel.textContent = tr('mandala3dBtn');
      btnMandala3d.setAttribute('aria-label', tr('mandala3dTitle'));
      btnMandala3d.setAttribute('aria-pressed', String(Boolean(mandala3dActive)));
      menuLabel.textContent = tr('menuBtn') + ' ' + state.foundIds.length + '/' + STICKERS.length;
      btnMenu.setAttribute('aria-label', tr('menuTitle') + ' (' + state.foundIds.length + '/' + STICKERS.length + ')');
      btnMenu.setAttribute('aria-pressed', String(activeModal === 'album' || activeModal === 'guide' || activeModal === 'plant' || activeModal === 'timeline' || activeModal === 'drum' || activeModal === 'mandalas' || activeModal === 'yoga' || activeModal === 'build-tab' || buildOpen));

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
      if (typeof movesLabel !== 'undefined' && movesLabel) {
        movesLabel.textContent = state.lang === 'pt' ? 'Movimentos' : 'Moves';
        btnMoves.setAttribute('aria-label', movesLabel.textContent + ' (X)');
      }
      if (typeof motionDock !== 'undefined' && motionDock && !motionDock.hidden) {
        renderMotionDock();
      }

      CREATURES.forEach(function (c) {
        var entry = morphBtns[c.id];
        if (!entry) return;
        var lock = getCreatureLockReason(c.id, state, getSunHour());
        entry.btn.setAttribute('aria-pressed', String(c.id === creature.id));
        entry.btn.classList.toggle('is-locked', Boolean(lock));
        entry.label.textContent = (lock ? '🔒 ' : '') + c.name[state.lang];
      });
      var activeOutfit = getExplorerOutfit(state.explorerOutfit).id;
      var inDioramaNow = getViewMode() === 'diorama';
      morphDock.hidden = Boolean(inDioramaNow && !mandala3dActive);
      actionDock.hidden = Boolean(inDioramaNow && !mandala3dActive);
      btnOutfitToggle.hidden = morphDock.hidden || creature.id !== 'explorer';
      btnHeadlamp.hidden = morphDock.hidden || creature.id !== 'explorer';
      btnHeadlamp.title = state.lang === 'pt' ? 'Lanterna de Cabeça [H]' : 'Headlamp [H]';
      btnHeadlamp.setAttribute('aria-label', btnHeadlamp.title);
      outfitDock.setAttribute('aria-label', tr('outfitDockLabel'));
      outfitDock.hidden = morphDock.hidden || creature.id !== 'explorer' || !outfitDrawerOpen;
      btnMoves.hidden = !mayaEngaged || isOutsideCoreLot(getPlayerPose());
      btnMenu.hidden = unifiedMode && !(state.experienceMode === 'gamer' || state.foundIds.length > 0 || mayaEngaged);
      questChip.hidden = (unifiedMode && !(state.experienceMode === 'gamer' || mayaEngaged)) || Boolean(mandala3dActive) || inDioramaNow;
      stairsIntroText.textContent = state.lang === 'pt'
        ? '🧒 Sentado na escada da Casa · WASD/Setas para levantar · [F] Chamar Maya · [🎯] Experiências'
        : '🧒 Seated on the House Steps · WASD/Arrows to stand · [F] Call Maya · [🎯] Experiences';
      stairsIntroHelpBtn.textContent = state.lang === 'pt' ? '? Atalhos' : '? Shortcuts';
      EXPLORER_OUTFITS.forEach(function (o) {
        var oEntry = outfitBtns[o.id];
        if (!oEntry) return;
        oEntry.btn.setAttribute('aria-pressed', String(o.id === activeOutfit));
        oEntry.btn.setAttribute('title', o.desc[state.lang]);
        oEntry.label.textContent = o.name[state.lang];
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
            if (mayaEngaged && !isOutsideCoreLot(getPlayerPose()) && newPhase === 'sunset' && !sunsetAutoPrompted && !state.sunsetPhotoUnlocked && !mandala3dActive && !activeWorldDockMode && !mandalaHdOpen) {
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

      var topoLabel = '';
      if (cInfo.id === 'explorer' && v && typeof v.getExplorerTopology === 'function') {
        var tp = v.getExplorerTopology();
        if (tp && tp.surface) {
          var tKey = tp.surface === 'water' ? 'topoWater'
            : tp.surface === 'path' ? 'topoPath'
            : tp.surface === 'deck' ? 'topoDeck'
            : tp.surface === 'stairs' ? 'topoStairs'
            : tp.surface === 'slope' ? 'topoSlope'
            : 'topoGrass';
          topoLabel = tr(tKey) + ' · ';
        }
      }
      var trStNow = (cInfo.id === 'explorer' && v && typeof v.getTraversalState === 'function') ? v.getTraversalState() : null;
      var livePace = cInfo.paceLabel[state.lang];
      var liveEmoji = cInfo.emoji;
      if (trStNow) {
        if (trStNow.gliding) {
          livePace = state.lang === 'pt' ? 'Planando' : 'Gliding';
          liveEmoji = '🪂';
        } else if (trStNow.mode === 'fall') {
          livePace = state.lang === 'pt' ? 'No ar' : 'Airborne';
        } else if (trStNow.sprinting) {
          livePace = state.lang === 'pt' ? 'Corrida!' : 'Running!';
          liveEmoji = '🏃';
        }
      }
      senseText.textContent = (vs && vs.isClimbing ? tr('climbingBadge') + ' · ' : '') + topoLabel + tr('senseFormat', {
        emoji: liveEmoji,
        name: cInfo.name[state.lang],
        height: cInfo.heightLabel[state.lang],
        pace: livePace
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

      // Perch & Admire mechanic: Toucan perches on orchard tree branches; Butterfly/Bee perches on flowers!
      activePerchCandidate = null;
      if (!mandala3dActive && v) {
        var ctNow = typeof v.getClosestTarget === 'function' ? v.getClosestTarget() : null;
        if (cInfo.id === 'toucan' && ctNow && ctNow.type === 'plant' && Number.isFinite(ctNow.x) && Number.isFinite(ctNow.z)) {
          var dTree = Math.hypot(pose.x - ctNow.x, pose.z - ctNow.z);
          var treeH = (ctNow.ontogeny && Number(ctNow.ontogeny.heightM)) || 1.8;
          if (dTree <= 6.2 && treeH >= 0.45) {
            activePerchCandidate = {
              id: 'tree:' + (ctNow.id || ctNow.label),
              icon: '🌿',
              label: ctNow.label || 'Galho',
              x: ctNow.x,
              z: ctNow.z,
              liftM: Math.max(0.42, treeH * 0.68)
            };
          }
        } else if (cInfo.id === 'butterfly' || cInfo.id === 'bee') {
          var bestFl = null, bestFlD = 4.6;
          POLLINATION_FLOWERS.forEach(function (fl) {
            var df = Math.hypot(pose.x - fl.x, pose.z - fl.z);
            if (df < bestFlD) { bestFlD = df; bestFl = fl; }
          });
          if (bestFl) {
            activePerchCandidate = {
              id: 'flower:' + bestFl.id,
              icon: '🌸',
              label: bestFl.name[state.lang],
              x: bestFl.x,
              z: bestFl.z,
              liftM: 0.24
            };
          } else if (ctNow && ctNow.type === 'bio' && ctNow.bio && ctNow.bio.grupo_elemento === 'flores') {
            var dBioFl = Math.hypot(pose.x - ctNow.x, pose.z - ctNow.z);
            if (dBioFl <= 4.6) {
              activePerchCandidate = {
                id: 'biofl:' + ctNow.id,
                icon: '🌸',
                label: ctNow.label || 'Flor',
                x: ctNow.x,
                z: ctNow.z,
                liftM: 0.28
              };
            }
          }
        }
      }
      var isPerchedNow = Boolean(v && typeof v.isPerched === 'function' && v.isPerched());
      if (activePerchCandidate && !mandala3dActive) {
        perchBtn.hidden = false;
        perchBtn.textContent = isPerchedNow
          ? ('✨ ' + (state.lang === 'pt' ? 'Admirando ' : 'Admiring ') + activePerchCandidate.label)
          : (activePerchCandidate.icon + ' ' + (state.lang === 'pt'
            ? (cInfo.id === 'toucan' ? 'Pousar no Galho [G]' : 'Pousar na Flor [G]')
            : 'Perch & Admire [G]'));
      } else {
        perchBtn.hidden = true;
      }

      var awayFromLot = isOutsideCoreLot(pose);
      var mayaSticker = STICKERS.find(function (s) { return s.id === 'maya'; });
      // Suppress Maya companion HUD, bubble, compass, and lot-only prompts when exploring Barragem / Salto / Marmitas!
      var isoWalkOn = Boolean(v && typeof v.getIsoWalkMode === 'function' && v.getIsoWalkMode());
      btnMaya.hidden = Boolean(awayFromLot || mandala3dActive || (getViewMode() === 'diorama' && !isoWalkOn));
      if (awayFromLot) {
        mayaBubble.hidden = true;
        mayaDirPill.hidden = true;
        mayaEars.hidden = true;
        rideBanner.hidden = true;
        if (activeWorldDockMode === 'motion' && motionTab === 'maya') {
          closeAllWorldDocks('');
        }
        if (btnMoves && !btnMoves.hidden && mayaEngaged) btnMoves.hidden = true;
      } else if (mayaEngaged && !mayaBubble.hidden && mayaSticker) {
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
      activePoraoHatch = false;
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
      var poraoHatchInfo = null;
      if (!awayFromLot && (pose.floorLevel === 1 || pose.floorLevel === 2) && v && typeof v.getPoraoHatchWorldPos === 'function') {
        poraoHatchInfo = v.getPoraoHatchWorldPos();
        if (poraoHatchInfo && poraoHatchInfo.distM <= 3.2) {
          activePoraoHatch = true;
        }
      }
      var popupBusy = Boolean(activeModal || buildOpen || opticsMode || !mayaBubble.hidden);
      if (awayFromLot || (rideSt && rideSt.active)) {
        discoverPrompt.hidden = true;
      } else if (popupBusy) {
        discoverPrompt.hidden = true;
      } else if (activeFlower) {
        discoverEmoji.textContent = carryingPollen && carryingPollen.id !== activeFlower.id ? '✨' : '🟡';
        discoverText.textContent = carryingPollen && carryingPollen.id !== activeFlower.id
          ? tr('pollinateBtn', { name: activeFlower.name[state.lang] })
          : tr('collectPollenBtn', { name: activeFlower.name[state.lang] });
        discoverPrompt.hidden = false;
      } else if (activePoraoHatch && poraoHatchInfo) {
        discoverEmoji.textContent = poraoHatchInfo.open ? '🪵' : '🟡';
        discoverText.textContent = state.lang === 'pt'
          ? (poraoHatchInfo.open ? 'Fechar tampão do porão' : 'Abrir tampão do porão')
          : (poraoHatchInfo.open ? 'Close basement hatch' : 'Open basement hatch');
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

      var isSeatedIntro = Boolean(v && typeof v.isExplorerSeatedOnStairs === 'function' && v.isExplorerSeatedOnStairs());
      stairsIntroPill.hidden = awayFromLot || !isSeatedIntro || mayaEngaged || Boolean(activeModal) || buildOpen || Boolean(mandala3dActive) || getViewMode() !== 'walk';

      currentQuest = computeNextQuest(state.foundIds, STICKERS, sunHour, pose, livePos);
      var baseQuestHidden = awayFromLot || (unifiedMode && !(state.experienceMode === 'gamer' || mayaEngaged)) || Boolean(mandala3dActive) || getViewMode() === 'diorama';
      if (currentQuest.complete) {
        questChip.hidden = baseQuestHidden;
        compassArrow.textContent = '⭐';
        compassArrow.style.transform = 'none';
        questText.textContent = tr('questAllDone');
        questDist.textContent = state.foundIds.length + '/' + STICKERS.length;
      } else if (currentQuest.needsTimeFlip) {
        var needNight = currentQuest.sticker.timeWindow === 'night';
        questChip.hidden = baseQuestHidden;
        compassArrow.textContent = needNight ? '🌙' : '☀️';
        compassArrow.style.transform = 'none';
        questText.textContent = tr(needNight ? 'questTimeTipNight' : 'questTimeTipDay');
        questDist.textContent = currentQuest.sticker.emoji;
      } else {
        var guidance = computeCompassGuidance(pose, { x: currentQuest.x, z: currentQuest.z });
        // Hide off-zone quest nagging when exploring far-away areas (e.g. Dam or Salto > 80m from core lot)
        questChip.hidden = baseQuestHidden || guidance.distanceM > 80;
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
      activeModalAnchor = null;
      revealedSticker = null;
      modalBackdrop.hidden = true;
      modalCard.classList.remove('is-wide');
      clearNode(modalCard);
      syncStaticLabels();
    }

    function openModal(kind, isWide) {
      // Unified Non-Stacking Modal Manager: opening ANY modal closes all floating docks, build panels & outer cards!
      closeBuildPanel();
      closeAllWorldDocks('');
      notifyCloseOuterPopups();
      mayaBubble.hidden = true;
      activeModal = kind;
      if (kind === 'reveal' || kind === 'biofact') {
        var pAnchor = getPlayerPose();
        activeModalAnchor = { x: pAnchor.x, z: pAnchor.z, maxDistM: 2.35 };
      } else {
        activeModalAnchor = null;
      }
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
      ['sunset-butterfly', 'ant-dome', 'winter-stars', 'fire-pit', 'mandalas', 'mandala-3d', 'yoga-bambu'].forEach(function (sid) {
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
      var loupeActBtn = el('button', { type: 'button', className: 'pg-secondary-btn' },
        (sticker.category === 'insect' ? '🔍 ' : '🔭 ') + (state.lang === 'pt' ? 'Observar de perto' : 'Inspect closer'));
      loupeActBtn.addEventListener('click', function () {
        closeModal();
        focusStickerInWorld(sticker, 2.2);
        toggleOptics(sticker.category === 'insect' ? 'loupe' : 'binoculars');
      });
      extraRow.appendChild(loupeActBtn);
      if (sticker.opensDrum) {
        var drumBtn = el('button', { type: 'button', className: 'pg-secondary-btn' }, '🥁 ' + tr('drumTitle'));
        drumBtn.addEventListener('click', openInWorldDrum);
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
        { key: 'drum', icon: '🥁', label: tr('drum'), open: openInWorldDrum },
        { key: 'blinds', icon: '🪟', label: state.lang === 'pt' ? 'Persianas' : 'Blinds', open: openBlindsDock }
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

    var sunsetFsOverlay = null;

    function closeSunsetFullscreenViewer() {
      if (sunsetFsOverlay && sunsetFsOverlay.parentNode) {
        if (typeof sunsetFsOverlay._cleanup === 'function') sunsetFsOverlay._cleanup();
        sunsetFsOverlay.parentNode.removeChild(sunsetFsOverlay);
      }
      sunsetFsOverlay = null;
    }

    function openSunsetFullscreenViewer() {
      closeSunsetFullscreenViewer();
      var overlay = el('div', {
        className: 'pg-sunset-fs-overlay',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': tr('sunsetModalTitle')
      });
      var topBar = el('div', { className: 'pg-sunset-fs-topbar' });
      var titlePill = el('div', { className: 'pg-sunset-fs-title' }, '🌅 ' + tr('sunsetModalStamp') + ' (2000×1500 HD)');
      var ctrls = el('div', { className: 'pg-sunset-fs-controls' });
      var btnOut = el('button', { type: 'button', className: 'pg-sunset-fs-btn', 'aria-label': 'Zoom out' }, '−');
      var zoomReadout = el('span', { className: 'pg-sunset-fs-readout' }, '100%');
      var btnIn = el('button', { type: 'button', className: 'pg-sunset-fs-btn', 'aria-label': 'Zoom in' }, '+');
      var btnDetail = el('button', { type: 'button', className: 'pg-sunset-fs-btn' }, tr('sunsetZoom1to1'));
      var btnFit = el('button', { type: 'button', className: 'pg-sunset-fs-btn' }, tr('sunsetZoomFit'));
      var btnClose = el('button', { type: 'button', className: 'pg-sunset-fs-btn is-close', 'aria-label': 'Close' }, '✕');
      ctrls.appendChild(btnOut);
      ctrls.appendChild(zoomReadout);
      ctrls.appendChild(btnIn);
      ctrls.appendChild(btnDetail);
      ctrls.appendChild(btnFit);
      ctrls.appendChild(btnClose);
      topBar.appendChild(titlePill);
      topBar.appendChild(ctrls);

      var stage = el('div', { className: 'pg-sunset-fs-stage', tabIndex: 0 });
      var img = el('img', {
        src: SUNSET_PHOTO_URL,
        alt: tr('sunsetModalStamp'),
        className: 'pg-sunset-fs-img',
        draggable: false
      });
      stage.appendChild(img);

      var hintBar = el('div', { className: 'pg-sunset-fs-hint' }, tr('sunsetZoomHint'));
      overlay.appendChild(topBar);
      overlay.appendChild(stage);
      overlay.appendChild(hintBar);
      (document.body || rootEl).appendChild(overlay);
      sunsetFsOverlay = overlay;

      var zScale = 1.0, panX = 0, panY = 0;
      var dragging = false, lastX = 0, lastY = 0;
      var pointers = {};
      var lastPinch = 0;

      function clampPan() {
        var sw = stage.clientWidth || window.innerWidth || 1280;
        var sh = stage.clientHeight || window.innerHeight || 800;
        var maxX = Math.max(0, (sw * zScale - sw) * 0.52);
        var maxY = Math.max(0, (sh * zScale - sh) * 0.52);
        panX = Math.max(-maxX, Math.min(maxX, panX));
        panY = Math.max(-maxY, Math.min(maxY, panY));
      }

      function applyTransform() {
        clampPan();
        img.style.transform = 'translate3d(' + panX.toFixed(1) + 'px, ' + panY.toFixed(1) + 'px, 0) scale(' + zScale.toFixed(3) + ')';
        stage.classList.toggle('is-zoomed', zScale > 1.02);
        zoomReadout.textContent = Math.round(zScale * 100) + '%';
      }

      function zoomAt(nextScale, focalClientX, focalClientY) {
        var clamped = Math.max(1.0, Math.min(6.0, nextScale));
        var rect = stage.getBoundingClientRect();
        var cx = (Number.isFinite(focalClientX) ? focalClientX : (rect.left + rect.width * 0.5)) - (rect.left + rect.width * 0.5);
        var cy = (Number.isFinite(focalClientY) ? focalClientY : (rect.top + rect.height * 0.5)) - (rect.top + rect.height * 0.5);
        var ratio = clamped / zScale;
        panX = cx - (cx - panX) * ratio;
        panY = cy - (cy - panY) * ratio;
        zScale = clamped;
        if (zScale <= 1.01) { zScale = 1.0; panX = 0; panY = 0; }
        applyTransform();
      }

      btnIn.addEventListener('click', function () { zoomAt(zScale * 1.35); });
      btnOut.addEventListener('click', function () { zoomAt(zScale / 1.35); });
      btnDetail.addEventListener('click', function () {
        // Focus zoom onto the Paraíso homestead (A-Frame, Geodesic Dome & Bambu structure in lower center!)
        zScale = 1.0; panX = 0; panY = 0;
        var rect = stage.getBoundingClientRect();
        zoomAt(2.6, rect.left + rect.width * 0.46, rect.top + rect.height * 0.78);
      });
      btnFit.addEventListener('click', function () { zScale = 1.0; panX = 0; panY = 0; applyTransform(); });
      btnClose.addEventListener('click', closeSunsetFullscreenViewer);

      stage.addEventListener('wheel', function (ev) {
        ev.preventDefault();
        var factor = Math.exp(-ev.deltaY * 0.0022);
        zoomAt(zScale * factor, ev.clientX, ev.clientY);
      }, { passive: false });

      stage.addEventListener('dblclick', function (ev) {
        ev.preventDefault();
        if (zScale > 1.35) {
          zScale = 1.0; panX = 0; panY = 0; applyTransform();
        } else {
          zoomAt(2.6, ev.clientX, ev.clientY);
        }
      });

      stage.addEventListener('pointerdown', function (ev) {
        pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
        var keys = Object.keys(pointers);
        if (keys.length === 2) {
          var a = pointers[keys[0]], b = pointers[keys[1]];
          lastPinch = Math.hypot(a.x - b.x, a.y - b.y);
          dragging = false;
        } else {
          dragging = true;
          lastX = ev.clientX;
          lastY = ev.clientY;
        }
        try { stage.setPointerCapture(ev.pointerId); } catch (_e) {}
      });

      stage.addEventListener('pointermove', function (ev) {
        if (!pointers[ev.pointerId]) return;
        pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
        var keys = Object.keys(pointers);
        if (keys.length >= 2) {
          var a = pointers[keys[0]], b = pointers[keys[1]];
          var dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (lastPinch > 10 && dist > 10) {
            zoomAt(zScale * (dist / lastPinch), (a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
          }
          lastPinch = dist;
          return;
        }
        if (!dragging) return;
        var dx = ev.clientX - lastX, dy = ev.clientY - lastY;
        lastX = ev.clientX; lastY = ev.clientY;
        if (zScale <= 1.01 && Math.hypot(dx, dy) > 2) {
          // Gentle auto-zoom if user starts dragging right away to pan around the original photo!
          zScale = 1.85;
        }
        panX += dx;
        panY += dy;
        applyTransform();
      });

      function endPtr(ev) {
        delete pointers[ev.pointerId];
        if (Object.keys(pointers).length < 2) lastPinch = 0;
        if (Object.keys(pointers).length === 0) dragging = false;
      }
      stage.addEventListener('pointerup', endPtr);
      stage.addEventListener('pointercancel', endPtr);

      function onFsKey(ev) {
        if (!sunsetFsOverlay) return;
        if (ev.key === 'Escape') {
          ev.preventDefault();
          ev.stopPropagation();
          closeSunsetFullscreenViewer();
          return;
        }
        var panStep = 64;
        if (ev.key === '+' || ev.key === '=') { ev.preventDefault(); zoomAt(zScale * 1.28); }
        else if (ev.key === '-') { ev.preventDefault(); zoomAt(zScale / 1.28); }
        else if (ev.key === '0') { ev.preventDefault(); zScale = 1.0; panX = 0; panY = 0; applyTransform(); }
        else if (ev.key === 'ArrowLeft' || ev.code === 'KeyA') { ev.preventDefault(); if (zScale <= 1.01) zScale = 1.8; panX += panStep; applyTransform(); }
        else if (ev.key === 'ArrowRight' || ev.code === 'KeyD') { ev.preventDefault(); if (zScale <= 1.01) zScale = 1.8; panX -= panStep; applyTransform(); }
        else if (ev.key === 'ArrowUp' || ev.code === 'KeyW') { ev.preventDefault(); if (zScale <= 1.01) zScale = 1.8; panY += panStep; applyTransform(); }
        else if (ev.key === 'ArrowDown' || ev.code === 'KeyS') { ev.preventDefault(); if (zScale <= 1.01) zScale = 1.8; panY -= panStep; applyTransform(); }
      }
      window.addEventListener('keydown', onFsKey, true);
      overlay._cleanup = function () {
        window.removeEventListener('keydown', onFsKey, true);
      };
      applyTransform();
      stage.focus({ preventScroll: true });
    }

    function openSunsetPhotoModal(isJustUnlocked) {
      openModal('sunset', false);
      modalCard.appendChild(makeModalHeader('🌅 ' + tr('sunsetModalTitle'), true));

      var frame = el('div', { className: 'pg-poke-frame pg-sunset-frame' });
      var media = el('div', { className: 'pg-reveal-media pg-sunset-media pg-sunset-clickable-media', title: tr('sunsetFullscreenBtn') });
      var img = el('img', {
        src: SUNSET_PHOTO_URL,
        alt: tr('sunsetModalStamp')
      });
      media.appendChild(img);
      media.appendChild(el('span', { className: 'pg-reveal-stamp pg-sunset-stamp' },
        isJustUnlocked ? '✨ ' + tr('sunsetModalStamp') : tr('sunsetModalStamp')));
      var zoomPill = el('button', { type: 'button', className: 'pg-sunset-zoom-badge' }, '🔍 ' + tr('sunsetFullscreenBtn'));
      zoomPill.addEventListener('click', function (ev) {
        ev.stopPropagation();
        openSunsetFullscreenViewer();
      });
      media.appendChild(zoomPill);
      media.addEventListener('click', function () {
        openSunsetFullscreenViewer();
      });
      frame.appendChild(media);
      frame.appendChild(el('div', { className: 'pg-fact-box' }, tr('sunsetModalSubtitle')));
      modalCard.appendChild(frame);

      var actions = el('div', { className: 'pg-sunset-actions' });
      var fsBtn = el('button', { type: 'button', className: 'pg-secondary-btn' }, '🔍 ' + tr('sunsetFullscreenBtn'));
      fsBtn.addEventListener('click', function () {
        openSunsetFullscreenViewer();
      });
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
      actions.appendChild(fsBtn);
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

    function openExperiencesModal() {
      if (activeModal === 'experiences') {
        closeModal();
        return;
      }
      openModal('experiences', true);
      var isPt = state.lang === 'pt';
      modalCard.appendChild(makeModalHeader('🎯 ' + (isPt ? 'Experiências & Fases' : 'Experiences & Stages'), true));

      modalCard.appendChild(el('p', { className: 'small opacity-75 mb-2' }, isPt
        ? 'Explorar e jogar agora são uma única experiência no Paraíso. Escolha seu modo ou pule direto para qualquer lugar:'
        : 'Exploring and playing are unified into one seamless experience. Pick a mode or jump straight to any place:'));

      modalCard.appendChild(el('h3', { className: 'h6 mt-2 mb-2' }, '🧭 ' + (isPt ? 'Modo de Experiência' : 'Experience Mode')));
      var modeGrid = el('div', { className: 'pg-exp-mode-grid' });
      var curMode = getExperienceMode(state.experienceMode).id;
      EXPERIENCE_MODES.forEach(function (m) {
        var isCur = m.id === curMode;
        var mBtn = el('button', {
          type: 'button',
          className: 'pg-exp-mode-card' + (isCur ? ' is-active' : ''),
          'aria-pressed': String(isCur)
        });
        var head = el('div', { className: 'pg-exp-mode-head' });
        head.appendChild(el('span', { className: 'pg-exp-mode-emoji', 'aria-hidden': 'true' }, m.emoji));
        head.appendChild(el('strong', null, m.title[state.lang]));
        if (isCur) head.appendChild(el('span', { className: 'pg-exp-mode-badge' }, isPt ? 'Ativo' : 'Active'));
        mBtn.appendChild(head);
        mBtn.appendChild(el('div', { className: 'pg-exp-mode-desc' }, m.desc[state.lang]));
        mBtn.addEventListener('click', function () { applyExperienceMode(m.id, true); });
        modeGrid.appendChild(mBtn);
      });
      modalCard.appendChild(modeGrid);

      modalCard.appendChild(el('h3', { className: 'h6 mt-3 mb-2' }, '🎯 ' + (isPt ? 'Mudar de Fase ou Lugar' : 'Jump to Stage or Place')));
      var sGrid = el('div', { className: 'pg-stage-grid' });

      var homeCard = el('div', { className: 'pg-stage-card pg-stage-card-home' });
      homeCard.appendChild(el('strong', null, '🪜 ' + (isPt ? 'Criança na Escada da Casa (Início)' : 'Child on Front House Steps (Start)')));
      homeCard.appendChild(el('div', { className: 'small opacity-75 mb-1' }, isPt
        ? 'Volte ao ponto inicial sentado nos degraus de arenito em frente à Casa A-Frame.'
        : 'Return to the starting point seated on the sandstone steps facing Casa A-Frame.'));
      var homeBtn = el('button', { type: 'button', className: 'pg-btn-mini is-ride' }, isPt ? 'Ir agora' : 'Go now');
      homeBtn.addEventListener('click', function () { applyStageJump('front-stairs-kid'); });
      homeCard.appendChild(homeBtn);
      sGrid.appendChild(homeCard);

      STAGE_LINKS.forEach(function (st) {
        var card = el('div', { className: 'pg-stage-card' });
        card.appendChild(el('strong', null, st.emoji + ' ' + st[state.lang]));
        card.appendChild(el('div', { className: 'small opacity-75 mb-1' }, st.desc[state.lang]));
        var row = el('div', { className: 'd-flex gap-2 flex-wrap' });
        var goBtn = el('button', { type: 'button', className: 'pg-btn-mini is-ride' }, isPt ? 'Ir agora' : 'Go now');
        goBtn.addEventListener('click', function () { applyStageJump(st.id); });
        row.appendChild(goBtn);
        card.appendChild(row);
        sGrid.appendChild(card);
      });
      modalCard.appendChild(sGrid);

      var footerRow = el('div', { className: 'd-flex gap-2 flex-wrap mt-3 pt-2 border-top border-secondary border-opacity-25' });
      var albumBtn = el('button', { type: 'button', className: 'pg-btn-mini' },
        '🎒 ' + (isPt ? 'Coleção & Guia (' + state.foundIds.length + '/' + STICKERS.length + ')' : 'Collection & Guide (' + state.foundIds.length + '/' + STICKERS.length + ')'));
      albumBtn.addEventListener('click', function () { openAlbumModal(); });
      var helpBtn = el('button', { type: 'button', className: 'pg-btn-mini' },
        '❓ ' + (isPt ? 'Como Começar & Atalhos [?]' : 'How to Start & Shortcuts [?]'));
      helpBtn.addEventListener('click', function () { openShortcutsIntroModal(); });
      footerRow.appendChild(albumBtn);
      footerRow.appendChild(helpBtn);
      modalCard.appendChild(footerRow);
    }

    // Non-blocking in-scene 3D coach strip (replaces blurred modals so the player sees the real 3D rocks & arrows live!)
    var coachBanner = el('div', { className: 'pg-coach-banner', role: 'status', 'aria-live': 'polite', hidden: true });
    var coachText = el('span', { className: 'pg-coach-text' }, '');
    var coachKeysBtn = el('button', { type: 'button', className: 'pg-btn-mini', title: 'Atalhos gerais' }, '⌨️');
    var coachHideBtn = el('button', { type: 'button', className: 'pg-btn-mini', title: 'Fechar guia' }, '✓');
    coachBanner.appendChild(coachText);
    coachBanner.appendChild(coachKeysBtn);
    coachBanner.appendChild(coachHideBtn);
    root.appendChild(coachBanner);

    var coachBannerZoneId = '';
    function hideCoachBanner(alsoHideArrows) {
      coachBanner.hidden = true;
      if (alsoHideArrows) {
        var vH = getViewer();
        if (vH && typeof vH.setRouteGuide === 'function') vH.setRouteGuide(false);
      }
    }
    coachHideBtn.addEventListener('click', function () {
      if (coachBannerZoneId) sessionHelp.mutedZones[coachBannerZoneId] = true;
      hideCoachBanner(false);
    });
    coachKeysBtn.addEventListener('click', function () {
      hideCoachBanner(false);
      openShortcutsIntroModal(true);
    });

    // === Mini-Game 1: Dome Mosaic Mystery (100% in-scene 3D riddle hunt, ZERO blocking modals!) ===
    var domeMysteryState = null;
    var domeGameBar = el('div', { className: 'pg-coach-banner pg-dome-game-bar', role: 'status', 'aria-live': 'polite', hidden: true });
    var domeGameText = el('span', { className: 'pg-coach-text' }, '');
    var domeHintBtn = el('button', { type: 'button', className: 'pg-btn-mini', title: 'Apontar seta 3D' }, '🧭 ?');
    var domeCloseBtn = el('button', { type: 'button', className: 'pg-btn-mini', title: 'Sair' }, '✕');
    domeGameBar.appendChild(domeGameText);
    domeGameBar.appendChild(domeHintBtn);
    domeGameBar.appendChild(domeCloseBtn);
    root.appendChild(domeGameBar);

    function syncDomeGameBar() {
      if (!domeMysteryState || !domeMysteryState.active) {
        domeGameBar.hidden = true;
        return;
      }
      var isPt = state.lang === 'pt';
      var idx = Math.min(domeMysteryState.currentIndex, domeMysteryState.order.length - 1);
      var item = domeMysteryState.order[idx];
      domeGameText.textContent = '🧩 (' + (idx + 1) + '/' + domeMysteryState.order.length + ') ' + (item ? item.riddle[isPt ? 'pt' : 'en'] : '');
      domeGameBar.hidden = false;
    }

    function stopDomeMosaicMystery() {
      domeMysteryState = null;
      domeGameBar.hidden = true;
      var vNow = getViewer();
      if (vNow && typeof vNow.setCustomRouteTarget === 'function') vNow.setCustomRouteTarget(null);
    }

    function startDomeMosaicMystery() {
      stopStarPuzzleGame();
      var vNow = getViewer();
      domeMysteryState = createDomeMosaicGameState();
      enterWalkMode();
      if (vNow && typeof vNow.focusWorldPoint === 'function') {
        vNow.focusWorldPoint(100.15, 19.85, 6.0, {
          syncBothModes: true,
          walkPose: { x: 99.65, z: 18.65, floorLevel: 0, yawRad: 2.65, pitchRad: -0.22 }
        });
      }
      syncDomeGameBar();
      showShortMayaToast(state.lang === 'pt'
        ? '🧩 Mistério do Domo iniciado! Aproxime-se do mosaico certo e aperte [E].'
        : '🧩 Dome Mystery started! Walk to the matching mosaic and press [E].');
    }

    domeHintBtn.addEventListener('click', function () {
      if (!domeMysteryState || !domeMysteryState.active) return;
      var cur = domeMysteryState.order[domeMysteryState.currentIndex];
      var vNow = getViewer();
      if (cur && vNow && typeof vNow.setCustomRouteTarget === 'function') {
        vNow.setCustomRouteTarget({ id: 'mosaic-' + cur.id, labelPt: cur.emoji + ' ' + cur.name[state.lang], x: cur.x, z: cur.z, zoneKey: 'domo' });
      }
    });
    domeCloseBtn.addEventListener('click', stopDomeMosaicMystery);

    // === Mini-Game 2: Night Sky Connect-the-Dots Constellation Puzzle (100% in-scene 3D sky, ZERO modals!) ===
    var skyGameBar = el('div', { className: 'pg-coach-banner pg-sky-game-bar', role: 'status', 'aria-live': 'polite', hidden: true });
    var skyGameText = el('span', { className: 'pg-coach-text' }, '');
    var skyLookBtn = el('button', { type: 'button', className: 'pg-btn-mini', title: 'Olhar para constelação' }, '👀 Céu');
    var skyCloseBtn = el('button', { type: 'button', className: 'pg-btn-mini', title: 'Sair' }, '✕');
    skyGameBar.appendChild(skyGameText);
    skyGameBar.appendChild(skyLookBtn);
    skyGameBar.appendChild(skyCloseBtn);
    root.appendChild(skyGameBar);

    function syncSkyGameBar(st) {
      if (!st || !st.active) { skyGameBar.hidden = true; return; }
      var isPt = state.lang === 'pt';
      var con = st.constellation;
      var name = con ? (isPt ? con.pt : con.en) : '';
      var step = (st.nextStarIdx || 0) + 1;
      var tot = con && con.stars ? con.stars.length : 0;
      skyGameText.textContent = '✨ ' + name + ' (' + (st.completedIds ? st.completedIds.length : 0) + '/' + (st.totalCount || 4) + ') · ' +
        (isPt ? ('Clique na estrela ' + step + '/' + tot) : ('Click star ' + step + '/' + tot));
      skyGameBar.hidden = false;
    }

    function stopStarPuzzleGame() {
      skyGameBar.hidden = true;
      var vNow = getViewer();
      if (vNow && typeof vNow.setStarPuzzle === 'function') vNow.setStarPuzzle(false);
    }

    function startStarPuzzleGame() {
      stopDomeMosaicMystery();
      state = Object.assign({}, state, { constellationsUnlocked: true });
      persist();
      enterWalkMode();
      setSunHour(22.35);
      var vNow = getViewer();
      if (vNow && typeof vNow.focusWorldPoint === 'function') {
        vNow.focusWorldPoint(84.0, 24.0, 2.0, { syncBothModes: true });
      }
      if (vNow && typeof vNow.setStarPuzzle === 'function') {
        var st = vNow.setStarPuzzle(true);
        syncSkyGameBar(st);
      }
    }

    function handleStarPuzzleEvent(ev) {
      if (!ev) return;
      var isPt = state.lang === 'pt';
      if (ev.kind === 'planet' && ev.planet) {
        showShortMayaToast('🪐 ' + (isPt ? ev.planet.pt : ev.planet.en) + ': ' + ev.planet.tip[state.lang]);
        return;
      }
      var vNow = getViewer();
      var stNow = vNow && typeof vNow.getStarPuzzleState === 'function' ? vNow.getStarPuzzleState() : null;
      if (ev.kind === 'star-hit') {
        syncSkyGameBar(stNow);
      } else if (ev.kind === 'wrong-star') {
        showShortMayaToast(isPt ? ('Siga o círculo amarelo → estrela ' + ev.expectedIdx) : ('Follow the yellow ring → star ' + ev.expectedIdx));
      } else if (ev.kind === 'constellation-complete') {
        state = awardStars(state, 3);
        persist();
        toyAudio.playFanfare();
        showShortMayaToast('✨ ' + (isPt ? ev.constellation.pt : ev.constellation.en) + '! (+3 ★) ' + ev.constellation.tip[state.lang]);
        syncSkyGameBar(stNow);
      } else if (ev.kind === 'all-complete') {
        state = awardStars(state, 6);
        persist();
        toyAudio.playFanfare();
        skyGameText.textContent = isPt ? '🏆 Todas as 4 constelações conectadas! (+6 ★)' : '🏆 All 4 constellations connected! (+6 ★)';
        showShortMayaToast(isPt ? '🏆 Parabéns Astrônomo! Você conectou todo o céu de inverno! (+6 ★)' : '🏆 Amazing Astronomer! All winter constellations connected! (+6 ★)');
      }
    }

    skyLookBtn.addEventListener('click', function () {
      var vNow = getViewer();
      if (vNow && typeof vNow.lookAtActiveConstellation === 'function') vNow.lookAtActiveConstellation();
    });
    skyCloseBtn.addEventListener('click', stopStarPuzzleGame);

    function showInSceneCoachBanner(sc, info, zoneCount) {
      var isPt = state.lang === 'pt';
      coachBannerZoneId = sc.id;
      var nextName = (info && info.nextTarget && info.nextTarget.labelPt) ? info.nextTarget.labelPt : '';
      var tipShort = (sc.tips && sc.tips[0]) ? sc.tips[0] : (isPt ? 'Siga as setas amarelas na tela.' : 'Follow the yellow arrows on screen.');
      var head = sc.emoji + ' ' + sc.title + (zoneCount ? (' (' + zoneCount + '×)') : '');
      if (info && info.kind === 'wall-stuck') {
        coachText.textContent = isPt
          ? ('🧭 Preso por 5s — reposicionei você e a câmera! Siga a seta amarela → ' + (nextName || 'área aberta'))
          : ('🧭 Stuck 5s — repositioned you & camera! Follow the yellow arrow → ' + (nextName || 'open space'));
      } else {
        coachText.textContent = nextName
          ? (head + ' → ' + nextName + ' · ' + (isPt ? 'Use [W] + [Espaço]' : 'Use [W] + [Space]'))
          : (head + ' · ' + tipShort);
      }
      coachBanner.hidden = false;
    }

    function openShortcutsIntroModal(forceModal) {
      var isPt = state.lang === 'pt';
      var vNow = getViewer();
      var curPose = vNow && typeof vNow.getWalkPosition === 'function' ? vNow.getWalkPosition() : null;
      var sc = getSceneHelpForPose(curPose, { mandala3dActive: mandala3dActive }, state.lang);
      // In active route-guided 3D scenes (Salto / PCH / Lago), clicking ? launches NON-BLOCKING in-scene 3D arrows + top coach strip!
      if (!forceModal && !activeModal && sc.hasRouteGuide && vNow && typeof vNow.setRouteGuide === 'function') {
        var rgSt0 = typeof vNow.getRouteGuideState === 'function' ? vNow.getRouteGuideState() : { active: false };
        if (!rgSt0.active) {
          vNow.setRouteGuide(true, { pinned: true });
          showInSceneCoachBanner(sc, { nextTarget: vNow.getRouteGuideState().nextTarget }, 0);
        } else {
          hideCoachBanner(true);
        }
        return;
      }
      if (activeModal === 'shortcuts') {
        closeModal();
        return;
      }
      openModal('shortcuts', true);
      modalCard.appendChild(makeModalHeader('❓ ' + (isPt ? 'Ajuda desta cena' : 'Help for this scene') + ' · ' + sc.emoji + ' ' + sc.title, true));

      // PRIMARY FOCUS: Current Scene Explanation & How to Use Here
      var sceneBox = el('div', { className: 'pg-rank-banner mb-3' });
      sceneBox.appendChild(el('strong', null, sc.emoji + ' ' + sc.title));
      sceneBox.appendChild(el('div', { className: 'small mt-1' }, sc.summary));
      var scList = el('ul', { className: 'pg-intro-steps mb-2 mt-2 ps-3 small' });
      sc.tips.forEach(function (tip) {
        scList.appendChild(el('li', { className: 'mb-1' }, tip));
      });
      sceneBox.appendChild(scList);

      if (sc.hasRouteGuide && vNow && typeof vNow.setRouteGuide === 'function') {
        var rgSt = typeof vNow.getRouteGuideState === 'function' ? vNow.getRouteGuideState() : { active: false };
        var rgBtn = el('button', { type: 'button', className: 'pg-btn-mini is-ride mt-1' },
          rgSt.active
            ? ('🧭 ' + (isPt ? 'Esconder setas do caminho' : 'Hide route arrows'))
            : ('🧭 ' + (isPt ? 'Mostrar setas 3D na cena' : 'Show 3D route arrows in scene')));
        rgBtn.addEventListener('click', function () {
          vNow.setRouteGuide(!rgSt.active, { pinned: true });
          closeModal();
          if (!rgSt.active) showInSceneCoachBanner(sc, { nextTarget: vNow.getRouteGuideState().nextTarget }, 0);
          else hideCoachBanner(false);
        });
        sceneBox.appendChild(rgBtn);
      }
      modalCard.appendChild(sceneBox);

      // SECONDARY (collapsible so scene help stays focused & uncluttered!)
      var moreDetails = el('details', { className: 'mt-2' });
      moreDetails.appendChild(el('summary', { className: 'small fw-semibold opacity-75', style: 'cursor:pointer;' },
        isPt ? '⌨️ Ver todos os ícones & atalhos gerais' : '⌨️ Show all icons & general shortcuts'));

      moreDetails.appendChild(el('h3', { className: 'h6 mt-3 mb-2' }, '🧭 ' + (isPt ? 'Ícones da Barra Superior' : 'Top Bar Icons')));
      var iconGrid = el('div', { className: 'pg-shortcut-grid mb-3' });
      [
        ['🌍 / 📦 / 🚶', isPt ? 'Alternar visão 2D Satélite, Maquete Diorama (corte dos andares) e Caminhada 3D.' : 'Switch 2D Satellite, Diorama Cutaway, and 3D Walk view.'],
        ['🔭 Binóculo [B]', isPt ? 'Ativar binóculo ou lupa macro ([L] travar em ave/bicho, [P] salvar foto).' : 'Toggle binoculars or macro loupe ([L] lock onto bird/bug, [P] snap photo).'],
        ['📖 Catálogo 3D', isPt ? 'Inspecionar árvores, flores, frutos, fungos e construções do lote em 3D.' : 'Inspect lot trees, flowers, fruits, fungi & structures in 3D.'],
        ['🎯 Experiências', isPt ? 'Mudar entre Explorador, Naturalista, Astrônomo, Gamer, Construtor ou fases.' : 'Switch Explorer, Naturalist, Astronomer, Gamer, Builder or stages.'],
        ['🎙 Feedback', isPt ? 'Gravar áudio de feedback anexando automaticamente um screenshot da cena atual.' : 'Record voice feedback with an auto-attached context screenshot.'],
        ['⚙ Configurações', isPt ? 'Data/hora e estrelas, áudio noturno real, camadas e Modo Manutenção.' : 'Date/time & stars, real night audio, layers & Maintenance Mode.']
      ].forEach(function (pair) {
        var c = el('div', { className: 'pg-shortcut-item' });
        c.appendChild(el('strong', null, pair[0]));
        c.appendChild(el('div', { className: 'small opacity-75' }, pair[1]));
        iconGrid.appendChild(c);
      });
      moreDetails.appendChild(iconGrid);

      moreDetails.appendChild(el('h3', { className: 'h6 mt-2 mb-2' }, '⌨️ ' + (isPt ? 'Atalhos de Teclado' : 'Keyboard Shortcuts')));
      var keyGrid = el('div', { className: 'pg-shortcut-grid' });
      [
        ['WASD / Setas', isPt ? 'Levantar da escada e andar / voar' : 'Stand up from steps & walk / fly'],
        ['Espaço / Shift', isPt ? 'Pular / Subir voo · Shift: correr ou descer' : 'Jump / Fly up · Shift: sprint or descend'],
        ['[F]', isPt ? 'Chamar a Maya e ativar engajamento com ela' : 'Call Maya & activate Maya engagement'],
        ['[H]', isPt ? 'Lanterna de cabeça do menino (ou Farol no Binóculo)' : 'Boy headlamp (or Torch inside Binoculars)'],
        ['[V] ou [O]', isPt ? 'Alternar câmera entre 1ª e 3ª pessoa' : 'Toggle 1st / 3rd person camera'],
        ['[C]', isPt ? 'Trocar de criatura / personagem 3D' : 'Cycle 3D creature / character'],
        ['[B] · [N] · [L] · [P]', isPt ? 'Binóculo · Visão Noturna [N] · Travar [L] · Foto [P]' : 'Binoculars · Night Vision [N] · Lock [L] · Photo [P]'],
        ['[E] · [R]', isPt ? 'Interagir / Coletar · [R] Girar Mandala no Ateliê' : 'Interact / Collect · [R] Spin Ateliê Mandala'],
        ['[X] · [Esc]', isPt ? 'Movimentos & Dança · [Esc] Fechar janelas' : 'Moves & Dance · [Esc] Dismiss popups']
      ].forEach(function (pair) {
        var k = el('div', { className: 'pg-shortcut-item' });
        k.appendChild(el('kbd', { className: 'pg-discover-kbd me-1' }, pair[0]));
        k.appendChild(el('span', { className: 'small' }, pair[1]));
        keyGrid.appendChild(k);
      });
      moreDetails.appendChild(keyGrid);
      modalCard.appendChild(moreDetails);

      var foot = el('div', { className: 'd-flex gap-2 flex-wrap mt-3 pt-2 border-top border-secondary border-opacity-25' });
      var expBtn = el('button', { type: 'button', className: 'pg-btn-mini is-ride' }, '🎯 ' + (isPt ? 'Mudar Experiência ou Fase' : 'Switch Experience or Stage'));
      expBtn.addEventListener('click', function () { openExperiencesModal(); });
      var achBtn = el('button', { type: 'button', className: 'pg-btn-mini' }, '🏆 ' + (isPt ? 'Ver Conquistas & Cartas' : 'View Achievements & Cards'));
      achBtn.addEventListener('click', function () { openHelpModal(); });
      foot.appendChild(expBtn);
      foot.appendChild(achBtn);
      modalCard.appendChild(foot);
    }

    // Adaptive per-session mistake tracker: 100% NON-BLOCKING in-scene 3D guidance (zero blurred modal trap!)
    var sessionHelp = { byZone: {}, lastFailAtMs: 0, consecutiveFails: 0, mutedZones: {} };

    function handleHazardRespawn(info) {
      if (!info) return;
      var zKey = info.zoneKey || 'lote';
      var nowMs = Date.now();
      sessionHelp.byZone[zKey] = (sessionHelp.byZone[zKey] || 0) + 1;
      if (nowMs - sessionHelp.lastFailAtMs < 45000) sessionHelp.consecutiveFails += 1;
      else sessionHelp.consecutiveFails = 1;
      sessionHelp.lastFailAtMs = nowMs;
      var count = sessionHelp.byZone[zKey];
      var vNow = getViewer();
      var sc = getSceneHelpForPose({ x: info.respawnX, z: info.respawnZ }, { mandala3dActive: mandala3dActive }, state.lang);
      // Wall/corner stuck rescue (>5s): ALWAYS show slim non-blocking coach strip + 3D arrow (never a modal!)
      if (info.kind === 'wall-stuck') {
        showInSceneCoachBanner(sc, info, 0);
        return;
      }
      // 1st death: subtle 22s 3D arrows + danger rings already turned on by viewer (no UI interruption!)
      // 2nd+ death (or repeated quick fails): pin 3D arrows & show slim NON-BLOCKING top coach strip right inside the live 3D view!
      if (count >= 2 || sessionHelp.consecutiveFails >= 2) {
        if (vNow && typeof vNow.setRouteGuide === 'function') vNow.setRouteGuide(true, { pinned: true });
        if (!sessionHelp.mutedZones[sc.id]) {
          showInSceneCoachBanner(sc, info, count);
        }
      }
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
          // Clicking the unlocked sunset picture thumbnail jumps straight into fullscreen high-resolution zoom & pan!
          openSunsetFullscreenViewer();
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
      openInWorldDrum();
    }

    // --- Gaveta das Mandalas (Real Mandala PNG Synth + Island Jump Mini-Game, zero external deps!) ---
    var PENTATONIC_SEMIS = [0, 2, 4, 7, 9];
    var selectedMandalaFile = MANDALA_GALLERY[0];
    var mandalaSpinTimer = null;

    function rgbToHsv(r, g, b) {
      var rf = r / 255, gf = g / 255, bf = b / 255;
      var mx = Math.max(rf, gf, bf), mn = Math.min(rf, gf, bf), d = mx - mn;
      var h = 0;
      if (d > 1e-4) {
        if (mx === rf) h = ((gf - bf) / d + (gf < bf ? 6 : 0)) / 6;
        else if (mx === gf) h = ((bf - rf) / d + 2) / 6;
        else h = ((rf - gf) / d + 4) / 6;
      }
      return { h: h, s: mx > 0 ? d / mx : 0, v: mx };
    }

    function rgbToPentatonicHz(r, g, b) {
      var hsv = rgbToHsv(r, g, b);
      var oct = Math.floor(hsv.v * 2.2);
      var idx = Math.floor(hsv.h * PENTATONIC_SEMIS.length) % PENTATONIC_SEMIS.length;
      var semis = PENTATONIC_SEMIS[idx] + oct * 12;
      return 261.63 * Math.pow(2, semis / 12);
    }

    function stopMandalaSpin() {
      if (mandalaSpinTimer) {
        window.clearInterval(mandalaSpinTimer);
        mandalaSpinTimer = null;
      }
    }

    // =========================================================================
    // GIANT ATELIÊ WALL MANDALA PORTAL + 3D SPROUTING TURNTABLE ("TOCA-DISCO")
    // Zero modals! Everything lives directly inside the fullscreen 3D world.
    // =========================================================================
    var mandala3dCanvas = document.createElement('canvas');
    mandala3dCanvas.className = 'pg-mandala-3d-canvas';
    mandala3dCanvas.setAttribute('aria-hidden', 'true');
    root.appendChild(mandala3dCanvas);

    var mandalaPortalFlash = el('div', { className: 'pg-portal-flash', 'aria-hidden': 'true', hidden: true });
    root.appendChild(mandalaPortalFlash);

    // Subtle floating dock when standing in front of the Ateliê wall Mandala portal
    var mandalaPortalDock = el('div', { className: 'pg-portal-dock', role: 'region', 'aria-label': tr('mandala3dTitle'), hidden: true });
    var portalSpinBtn = el('button', { type: 'button', className: 'pg-pill' }, '🌀 Girar [R]');
    var portalHdBtn = el('button', { type: 'button', className: 'pg-pill' }, '🎨 Painel 2D HD [H]');
    var portalEnterBtn = el('button', { type: 'button', className: 'pg-primary-cta pg-portal-enter-btn' }, '✨ Entrar no Portal [E]');
    var portalStrip = el('div', { className: 'pg-m3d-strip pg-m3d-strip-sm', role: 'list', 'aria-label': 'Mandalas' });
    mandalaPortalDock.appendChild(portalSpinBtn);
    mandalaPortalDock.appendChild(portalHdBtn);
    mandalaPortalDock.appendChild(portalEnterBtn);
    mandalaPortalDock.appendChild(portalStrip);
    root.appendChild(mandalaPortalDock);

    // High-Resolution 2D Spinning Mandala Inspection Panel (loads full 500 KB /images/mandalas/<file> crisp artwork when close!)
    var mandalaHdOpen = false;
    var mandalaHdPanel = el('div', { className: 'pg-mandala-hd-panel', role: 'region', 'aria-label': 'Painel 2D HD de Mandalas', hidden: true });
    var mandalaHdHead = el('div', { className: 'pg-mandala-hd-head' });
    var mandalaHdTitle = el('strong', { className: 'pg-mandala-hd-title' }, '🎨 Mandala em Alta Resolução');
    var mandalaHdClose = el('button', { type: 'button', className: 'pg-btn-mini', 'aria-label': 'Fechar' }, '✕');
    mandalaHdHead.appendChild(mandalaHdTitle);
    mandalaHdHead.appendChild(mandalaHdClose);
    var mandalaHdDiscWrap = el('div', { className: 'pg-mandala-hd-disc-wrap' });
    var mandalaHdImg = document.createElement('img');
    mandalaHdImg.className = 'pg-mandala-hd-img';
    mandalaHdImg.src = '/images/mandalas/' + selectedMandalaFile;
    mandalaHdImg.alt = 'Mandala HD';
    mandalaHdDiscWrap.appendChild(mandalaHdImg);
    var mandalaHdStrip = el('div', { className: 'pg-m3d-strip pg-mandala-hd-strip', role: 'list', 'aria-label': 'Galeria de Mandalas HD' });
    var mandalaHdActions = el('div', { className: 'pg-mandala-hd-actions' });
    var mandalaHdSpinBtn = el('button', { type: 'button', className: 'pg-pill' }, '🌀 Girar [R]');
    var mandalaHdArenaBtn = el('button', { type: 'button', className: 'pg-primary-cta' }, '✨ Arena 3D [E]');
    mandalaHdActions.appendChild(mandalaHdSpinBtn);
    mandalaHdActions.appendChild(mandalaHdArenaBtn);
    mandalaHdPanel.appendChild(mandalaHdHead);
    mandalaHdPanel.appendChild(mandalaHdDiscWrap);
    mandalaHdPanel.appendChild(mandalaHdStrip);
    mandalaHdPanel.appendChild(mandalaHdActions);
    root.appendChild(mandalaHdPanel);

    // =========================================================================
    // Casa 1º Andar (Instruments & Talk Crachás Corner) Waimiri Atroari Jamaxi Backpack Portal & 3D Ant Realm
    // =========================================================================
    var labyrinthOpen = false;
    var labyrinthState = createWaimiriLabyrinthState(1);
    var labVisPos = { r: labyrinthState.r, c: labyrinthState.c, walkPhase: 0 };
    var labAutoQueue = [];
    var labAutoNextAtMs = 0;
    var labHeldDir = { dr: 0, dc: 0, nextStepAtMs: 0 };
    var labHintPath = [];
    var labHintUntilMs = 0;
    var labOffscreenCanvas = document.createElement('canvas');
    var labOffscreenLevel = 0;
    var labWallPromptShownAtMs = 0;
    var labWallDismissedUntilLookAway = false;
    var labWallTouchCooldownUntil = 0;
    var jamaxiCamMode = 'follow-top'; // 'follow-top' | 'full-top' | 'ant-chase' | 'ant-1p'
    var jamaxiHoverActive = false;
    var labMapPinnedExpanded = false;
    var labHoverCell = null;
    var labHoverPath = [];
    var prevJamaxiReturnState = null;
    var jamaxiJumpPortalTimer = 0;

    var labyrinthWallDock = el('div', { className: 'pg-labyrinth-wall-dock', role: 'region', 'aria-label': tr('labyrinthTitle'), hidden: true });
    var labWallPlayBtn = el('button', { type: 'button', className: 'pg-primary-cta pg-portal-enter-btn' }, '🎒 ' + tr('labyrinthWallBtn'));
    var labWallAppLink = el('a', {
      className: 'pg-pill pg-lab-app-link',
      href: WAIMIRI_LABYRINTH_LEVELS[0].appUrl,
      target: '_blank',
      rel: 'noopener'
    }, '🧶 ' + tr('labyrinthOpenApp'));
    labyrinthWallDock.appendChild(labWallPlayBtn);
    labyrinthWallDock.appendChild(labWallAppLink);
    root.appendChild(labyrinthWallDock);

    var labyrinthPanel = el('div', { className: 'pg-labyrinth-panel', 'data-phase': '1', role: 'region', 'aria-label': tr('labyrinthTitle'), hidden: true });
    var labHeader = el('div', { className: 'pg-lab-header' });
    var labTitleGroup = el('div', { className: 'pg-lab-title-group' });
    var labTitleEl = el('h3', { className: 'pg-lab-title' }, '');
    var labSubEl = el('div', { className: 'pg-lab-subtitle' }, '');
    labTitleGroup.appendChild(labTitleEl);
    labTitleGroup.appendChild(labSubEl);

    var labHeadActions = el('div', { className: 'd-flex flex-wrap align-items-center gap-1' });
    var labStepsBadge = el('span', { className: 'pg-pill' }, '🐜 0 passos');
    var labMusicBtn = el('button', { type: 'button', className: 'pg-pill', 'aria-pressed': 'true' }, '🎵 8-Bit');
    var labAppLink = el('a', {
      className: 'pg-pill pg-lab-app-link',
      href: WAIMIRI_LABYRINTH_LEVELS[0].appUrl,
      target: '_blank',
      rel: 'noopener'
    }, '');
    var labCloseBtn = el('button', { type: 'button', className: 'pg-pill pg-pill-exit', 'aria-label': tr('close') }, '↩ Sair [Esc]');
    labHeadActions.appendChild(labStepsBadge);
    labHeadActions.appendChild(labMusicBtn);
    labHeadActions.appendChild(labAppLink);
    labHeadActions.appendChild(labCloseBtn);
    labHeader.appendChild(labTitleGroup);
    labHeader.appendChild(labHeadActions);

    var labPhasesBar = el('div', { className: 'pg-lab-phases-bar' });
    var labPhaseTabs = el('div', { className: 'pg-lab-phase-tabs', role: 'group', 'aria-label': 'Fases da Mochila Jamaxi Waimiri Atroari' });
    var labPhaseTabBtns = [];
    WAIMIRI_LABYRINTH_LEVELS.forEach(function (lvCfg) {
      var b = el('button', {
        type: 'button',
        className: 'pg-lab-phase-tab',
        'data-level': String(lvCfg.level),
        'aria-pressed': String(lvCfg.level === 1)
      }, lvCfg.shortTab[state.lang === 'pt' ? 'pt' : 'en']);
      b.addEventListener('click', function () {
        loadWaimiriLabyrinthLevel(lvCfg.level, true);
      });
      labPhaseTabs.appendChild(b);
      labPhaseTabBtns.push(b);
    });
    var labQuickBtns = el('div', { className: 'd-flex flex-wrap align-items-center gap-1' });
    var labHover3dBtn = el('button', { type: 'button', className: 'pg-pill', 'aria-pressed': 'false' }, '🦅 Pairar [Espaço]');
    var labExpandMapBtn = el('button', { type: 'button', className: 'pg-pill', 'aria-pressed': 'false' }, '⤢ Mapa [M]');
    var labCamBtn = el('button', { type: 'button', className: 'pg-pill' }, '🎥 Seguir 3D');
    var labHintBtn = el('button', { type: 'button', className: 'pg-pill' }, '');
    var labRestartBtn = el('button', { type: 'button', className: 'pg-pill' }, '');
    labQuickBtns.appendChild(labHover3dBtn);
    labQuickBtns.appendChild(labExpandMapBtn);
    labQuickBtns.appendChild(labCamBtn);
    labQuickBtns.appendChild(labHintBtn);
    labQuickBtns.appendChild(labRestartBtn);
    labPhasesBar.appendChild(labPhaseTabs);
    labPhasesBar.appendChild(labQuickBtns);

    var labCanvasWrap = el('div', { className: 'pg-lab-canvas-wrap' });
    var labCanvas = el('canvas', {
      className: 'pg-lab-canvas',
      width: 880,
      height: 360,
      tabindex: '0',
      role: 'img',
      'aria-label': tr('labyrinthTitle')
    });
    var labWinBanner = el('div', { className: 'pg-lab-win-banner', 'aria-live': 'polite', hidden: true });
    var labWinText = el('strong', { style: 'font-size: 0.78rem; color: #fef08a;' }, '');
    var labWinNextBtn = el('button', { type: 'button', className: 'pg-primary-cta' }, '');
    labWinBanner.appendChild(labWinText);
    labWinBanner.appendChild(labWinNextBtn);
    labCanvasWrap.appendChild(labCanvas);
    labCanvasWrap.appendChild(labWinBanner);

    var labFooter = el('div', { className: 'pg-lab-footer' });
    var labHintText = el('div', { className: 'pg-lab-hint' }, '');
    var labDpad = el('div', { className: 'pg-lab-dpad', role: 'group', 'aria-label': 'Controles direcionais da Formiga 3D' });
    [
      { label: '◀', fwd: 0, str: -1, aria: 'Left' },
      { label: '▲', fwd: 1, str: 0, aria: 'Up' },
      { label: '▼', fwd: -1, str: 0, aria: 'Down' },
      { label: '▶', fwd: 0, str: 1, aria: 'Right' }
    ].forEach(function (dObj) {
      var db = el('button', { type: 'button', className: 'pg-lab-dpad-btn', 'aria-label': dObj.aria }, dObj.label);
      db.addEventListener('pointerdown', function (ev) {
        ev.preventDefault();
        labAutoQueue = [];
        var v = getViewer();
        if (v && typeof v.setVirtualMovement === 'function') {
          v.setVirtualMovement(dObj.fwd, dObj.str, 0);
        }
      });
      var stopHold = function () {
        var v = getViewer();
        if (v && typeof v.setVirtualMovement === 'function') {
          v.setVirtualMovement(0, 0, 0);
        }
      };
      db.addEventListener('pointerup', stopHold);
      db.addEventListener('pointercancel', stopHold);
      db.addEventListener('pointerleave', stopHold);
      labDpad.appendChild(db);
    });
    labFooter.appendChild(labHintText);
    labFooter.appendChild(labDpad);

    labyrinthPanel.appendChild(labHeader);
    labyrinthPanel.appendChild(labPhasesBar);
    labyrinthPanel.appendChild(labCanvasWrap);
    labyrinthPanel.appendChild(labFooter);
    root.appendChild(labyrinthPanel);

    // Translucent Top HUD for the active 3D Mandala Turntable Arena
    var mandala3dHud = el('div', { className: 'pg-m3d-hud', role: 'region', 'aria-label': tr('mandala3dTitle'), hidden: true });
    var m3dRowTop = el('div', { className: 'pg-m3d-row' });
    var m3dModeBadge = el('span', { className: 'pg-m3d-mode-badge' }, '');
    var m3dRoundEl = el('span', { className: 'pg-m3d-stat' }, '');
    var m3dScoreEl = el('span', { className: 'pg-m3d-stat pg-m3d-score' }, '');
    var m3dComboEl = el('span', { className: 'pg-m3d-combo', hidden: true }, '');
    var m3dLivesEl = el('span', { className: 'pg-m3d-lives', 'aria-label': 'Lives' }, '');
    var m3dBestEl = el('span', { className: 'pg-m3d-stat pg-m3d-best' }, '');
    m3dRowTop.appendChild(m3dModeBadge);
    m3dRowTop.appendChild(m3dRoundEl);
    m3dRowTop.appendChild(m3dScoreEl);
    m3dRowTop.appendChild(m3dComboEl);
    m3dRowTop.appendChild(m3dLivesEl);
    m3dRowTop.appendChild(m3dBestEl);
    var m3dProgTrack = el('div', { className: 'pg-m3d-prog-track' });
    var m3dProgFill = el('div', { className: 'pg-m3d-prog-fill' });
    m3dProgTrack.appendChild(m3dProgFill);
    var m3dHintEl = el('div', { className: 'pg-m3d-hint', 'aria-live': 'polite' }, '');
    mandala3dHud.appendChild(m3dRowTop);
    mandala3dHud.appendChild(m3dProgTrack);
    mandala3dHud.appendChild(m3dHintEl);
    root.appendChild(mandala3dHud);

    // Right-Side Floating Mandala Arena Panel (maximizes 3D Diorama/Turntable view + shows Phase 1 -> 2 -> 3 & active Mandala preview!)
    var mandala3dDock = el('div', { className: 'pg-m3d-dock', role: 'region', 'aria-label': tr('mandala3dTitle'), hidden: true });
    var m3dPreviewHeader = el('div', { className: 'pg-m3d-side-head' });
    var m3dPreviewImg = document.createElement('img');
    m3dPreviewImg.className = 'pg-m3d-preview-img';
    m3dPreviewImg.src = '/images/mandalas/mini/' + selectedMandalaFile;
    m3dPreviewImg.alt = 'Mandala 01';
    var m3dPhaseCol = el('div', { className: 'pg-m3d-phase-col' });
    var m3dPhaseTitle = el('strong', { className: 'pg-m3d-phase-title' }, 'Fase 1 / 3');
    var m3dPhaseSub = el('span', { className: 'pg-m3d-phase-sub' }, 'Degraus & Lava');
    m3dPhaseCol.appendChild(m3dPhaseTitle);
    m3dPhaseCol.appendChild(m3dPhaseSub);
    m3dPreviewHeader.appendChild(m3dPreviewImg);
    m3dPreviewHeader.appendChild(m3dPhaseCol);
    var m3dStrip = el('div', { className: 'pg-m3d-strip', role: 'list', 'aria-label': tr('mandalaTitle') });
    var m3dCtrlRow = el('div', { className: 'pg-m3d-ctrl-row' });
    var m3dJumpBtn = el('button', { type: 'button', className: 'pg-primary-cta pg-m3d-jump-btn' }, '');
    var m3dMusicRow = el('div', { className: 'pg-m3d-music-row' });
    var m3dMusicBtn = el('button', { type: 'button', className: 'pg-pill pg-m3d-music-btn', 'aria-pressed': String(state.chillBgmArenaEnabled !== false) }, '');
    var m3dMusicNextBtn = el('button', { type: 'button', className: 'pg-pill pg-m3d-music-next-btn', 'aria-label': tr('chillBgmCycleLabel'), title: tr('chillBgmCycleLabel') }, '♫↻');
    m3dMusicRow.appendChild(m3dMusicBtn);
    m3dMusicRow.appendChild(m3dMusicNextBtn);
    var m3dAutoBtn = el('button', { type: 'button', className: 'pg-pill', 'aria-pressed': 'true', hidden: true }, '');
    var m3dModeBtn = el('button', { type: 'button', className: 'pg-pill', hidden: true }, '');
    var m3dCamBtn = el('button', { type: 'button', className: 'pg-pill' }, '');
    var m3dExitBtn = el('button', { type: 'button', className: 'pg-pill pg-pill-exit' }, '');
    m3dCtrlRow.appendChild(m3dJumpBtn);
    m3dCtrlRow.appendChild(m3dMusicRow);
    m3dCtrlRow.appendChild(m3dCamBtn);
    m3dCtrlRow.appendChild(m3dExitBtn);
    mandala3dDock.appendChild(m3dPreviewHeader);
    mandala3dDock.appendChild(m3dStrip);
    mandala3dDock.appendChild(m3dCtrlRow);
    root.appendChild(mandala3dDock);

    // Compact translucent Game Over card floating over live spinning turntable
    var mandala3dGameOver = el('div', { className: 'pg-m3d-gameover', role: 'dialog', 'aria-modal': 'false', hidden: true });
    var m3dGoTitle = el('h3', { className: 'pg-m3d-go-title' }, '');
    var m3dGoStats = el('div', { className: 'pg-m3d-go-stats' }, '');
    var m3dGoRow = el('div', { className: 'pg-m3d-ctrl-row' });
    var m3dGoRestartBtn = el('button', { type: 'button', className: 'pg-primary-cta' }, '');
    var m3dGoExitBtn = el('button', { type: 'button', className: 'pg-pill pg-pill-exit' }, '');
    m3dGoRow.appendChild(m3dGoRestartBtn);
    m3dGoRow.appendChild(m3dGoExitBtn);
    mandala3dGameOver.appendChild(m3dGoTitle);
    mandala3dGameOver.appendChild(m3dGoStats);
    mandala3dGameOver.appendChild(m3dGoRow);
    root.appendChild(mandala3dGameOver);

    var mandala3dActive = false;
    var mandala3dState = null;
    var mandala3dCamMode = 'top'; // 'top' (Elevated 3P Top-Down 3D!) | '3p' | '1p'
    var savedMandalaCamPose = null; // Persists user-adjusted camera yaw/pitch/mode across Play Again restarts!
    var wallPortalAwakened = false; // Mother Mandala hangs serenely on wall until touched/interacted!
    var portalPromptShownAtMs = 0;
    var portalPromptDismissedUntilLookAway = false;
    var mandalaUnlockedCount = 1; // Starts focused on Flagship Mandala 01.png; unlocks more as phases clear!
    var mandala3dRipples = [];
    var mandala3dPops = [];
    var wallMandalaAngle = 0;
    var wallMandalaSpinVel = 0.22;
    var wallPortalLastNoteIdx = -1;
    var wallPortalCooldownUntil = 0;
    var lastM3dFrameMs = 0;
    var prevMandalaReturnCreature = 'ghost';
    var prevMandalaThirdPerson = true;
    var mandalaFrogPredator = { active: false, x: 0, z: 0, hopPhase: 0 };
    var mandalaSamplerCanvas = document.createElement('canvas');
    mandalaSamplerCanvas.width = 128;
    mandalaSamplerCanvas.height = 128;
    var mandalaSamplerCtx = mandalaSamplerCanvas.getContext('2d');
    var mandalaTextureImg = null;
    var mandalaTextureReady = false;
    var mandalaPalette = buildFallbackMandalaPalette(MANDALA_ARENA.petalCount);
    var mandalaCenterColor = '#fbbf24';

    function sampleMandalaPaletteFromImage(img) {
      mandalaPalette = buildFallbackMandalaPalette(MANDALA_ARENA.petalCount);
      if (!mandalaSamplerCtx || !img || !img.complete || img.naturalWidth <= 0) return;
      try {
        mandalaSamplerCtx.clearRect(0, 0, 128, 128);
        mandalaSamplerCtx.save();
        mandalaSamplerCtx.beginPath();
        mandalaSamplerCtx.arc(64, 64, 63, 0, Math.PI * 2);
        mandalaSamplerCtx.clip();
        mandalaSamplerCtx.drawImage(img, 0, 0, 128, 128);
        mandalaSamplerCtx.restore();
        var cPx = mandalaSamplerCtx.getImageData(64, 64, 1, 1).data;
        mandalaCenterColor = 'rgb(' + cPx[0] + ',' + cPx[1] + ',' + cPx[2] + ')';
        var namesPt = ['Leste', 'Sudeste', 'Sul', 'Sudoeste', 'Oeste', 'Noroeste', 'Norte', 'Nordeste'];
        var namesEn = ['East', 'SE', 'South', 'SW', 'West', 'NW', 'North', 'NE'];
        for (var i = 0; i < MANDALA_ARENA.petalCount; i++) {
          var a = ((i + 0.5) / MANDALA_ARENA.petalCount) * Math.PI * 2;
          var sx = Math.max(4, Math.min(123, Math.round(64 + Math.cos(a) * 40)));
          var sy = Math.max(4, Math.min(123, Math.round(64 + Math.sin(a) * 40)));
          var px = mandalaSamplerCtx.getImageData(sx, sy, 1, 1).data;
          // Boost slightly if dark pixel so 3D islands glow vibrantly on grass, and compute real color-driven 3D step height!
          var lum = (px[0] + px[1] + px[2]) / 3;
          var sat = (Math.max(px[0], px[1], px[2]) - Math.min(px[0], px[1], px[2])) / 255;
          var boost = lum < 85 ? 1.55 : 1.05;
          var rr = Math.min(255, Math.round(px[0] * boost + (lum < 40 ? 60 : 0)));
          var gg = Math.min(255, Math.round(px[1] * boost + (lum < 40 ? 45 : 0)));
          var bb = Math.min(255, Math.round(px[2] * boost + (lum < 40 ? 80 : 0)));
          // Sample inner & outer ring tones from the actual mandala geometry for 3-tier 3D parkour extrusion!
          var inPx = mandalaSamplerCtx.getImageData(Math.round(64 + Math.cos(a) * 21), Math.round(64 + Math.sin(a) * 21), 1, 1).data;
          var outPx = mandalaSamplerCtx.getImageData(Math.round(64 + Math.cos(a + 0.18) * 55), Math.round(64 + Math.sin(a + 0.18) * 55), 1, 1).data;
          var stepTier = (i % 3 === 0) ? 0.34 : ((i % 2 === 0) ? 0.23 : 0.14);
          var stepHeightM = Math.round((stepTier + sat * 0.08) * 100) / 100;
          mandalaPalette[i] = {
            idx: i, r: rr, g: gg, b: bb,
            color: 'rgb(' + rr + ',' + gg + ',' + bb + ')',
            innerColor: 'rgb(' + Math.min(255, inPx[0] + 35) + ',' + Math.min(255, inPx[1] + 25) + ',' + Math.min(255, inPx[2] + 40) + ')',
            outerColor: 'rgb(' + Math.min(255, outPx[0] + 30) + ',' + Math.min(255, outPx[1] + 25) + ',' + Math.min(255, outPx[2] + 35) + ')',
            stepHeightM: stepHeightM,
            hz: rgbToPentatonicHz(rr, gg, bb),
            name: { pt: namesPt[i % namesPt.length], en: namesEn[i % namesEn.length] }
          };
        }
      } catch (_e) {}
    }

    function loadMandalaRecord(file, playChime) {
      selectedMandalaFile = file || MANDALA_GALLERY[0];
      mandalaTextureReady = false;
      var img = new Image();
      img.onload = function () {
        mandalaTextureImg = img;
        mandalaTextureReady = true;
        sampleMandalaPaletteFromImage(img);
        if (playChime) {
          ensureSoundActiveForInstrument();
          if (typeof toyAudio.playTone === 'function') {
            toyAudio.playTone(mandalaPalette[0].hz, 0.22, 0.14, 'triangle', 0);
            toyAudio.playTone(mandalaPalette[2].hz, 0.26, 0.12, 'triangle', 0.08);
          }
        }
      };
      img.onerror = function () {
        mandalaTextureReady = false;
        mandalaPalette = buildFallbackMandalaPalette(MANDALA_ARENA.petalCount);
      };
      img.src = '/images/mandalas/mini/' + selectedMandalaFile;
      if (m3dPreviewImg) {
        m3dPreviewImg.src = '/images/mandalas/mini/' + selectedMandalaFile;
        m3dPreviewImg.alt = 'Mandala ' + selectedMandalaFile.replace('.png', '');
      }
      if (typeof mandalaHdImg !== 'undefined' && mandalaHdImg) {
        // Load crisp 500 KB FULL-RESOLUTION PNG inside the 2D HD Spinning Panel!
        mandalaHdImg.src = '/images/mandalas/' + selectedMandalaFile;
        mandalaHdImg.alt = 'Mandala HD ' + selectedMandalaFile.replace('.png', '');
      }
      if (typeof mandalaHdTitle !== 'undefined' && mandalaHdTitle) {
        mandalaHdTitle.textContent = '🎨 Mandala ' + selectedMandalaFile.replace('.png', '') + ' · 2D HD';
      }
      [portalStrip, m3dStrip, mandalaHdStrip].forEach(function (stripEl) {
        if (!stripEl) return;
        stripEl.querySelectorAll('.pg-mandala-thumb').forEach(function (b) {
          var isSel = b.dataset.file === selectedMandalaFile;
          b.classList.toggle('is-selected', isSel);
          b.setAttribute('aria-pressed', String(isSel));
        });
      });
    }

    function populateMandalaStrip(stripEl, unlockAllForGallery) {
      if (!stripEl) return;
      clearNode(stripEl);
      MANDALA_GALLERY.forEach(function (file, mIdx) {
        var locked = !unlockAllForGallery && (mIdx >= mandalaUnlockedCount);
        var tb = el('button', {
          type: 'button',
          className: 'pg-mandala-thumb' + (file === selectedMandalaFile ? ' is-selected' : '') + (locked ? ' is-locked' : ''),
          'aria-label': (locked ? '🔒 ' : '') + 'Mandala ' + file.replace('.png', ''),
          'aria-pressed': String(file === selectedMandalaFile),
          title: locked
            ? (state.lang === 'pt' ? 'Passe de fase na Mandala 01 para desbloquear!' : 'Clear a phase on Mandala 01 to unlock!')
            : ('Mandala ' + file.replace('.png', ''))
        });
        tb.dataset.file = file;
        var ti = document.createElement('img');
        ti.src = '/images/mandalas/mini/' + file;
        ti.alt = 'Mandala ' + file.replace('.png', '');
        ti.loading = 'lazy';
        tb.appendChild(ti);
        tb.addEventListener('click', function () {
          if (locked) {
            showShortMayaToast(state.lang === 'pt'
              ? '🔒 Vença a Fase atual na Mandala Mãe (01) para liberar novas mandalas na Arena!'
              : '🔒 Clear the current Phase on Mother Mandala (01) to unlock new Arena mandalas!');
            return;
          }
          loadMandalaRecord(file, true);
          wallMandalaSpinVel = Math.max(wallMandalaSpinVel, 3.2);
          var vwSpin = getViewer();
          if (vwSpin && typeof vwSpin.spinWallMandala === 'function') vwSpin.spinWallMandala();
          if (mandala3dActive) {
            mandala3dRipples.push({ x: MANDALA_ARENA.x, z: MANDALA_ARENA.z, r: 0.4, maxR: MANDALA_ARENA.radiusM + 0.9, life: 0.65, maxLife: 0.65, color: mandalaCenterColor });
          }
        });
        stripEl.appendChild(tb);
      });
    }
    populateMandalaStrip(portalStrip, false);
    populateMandalaStrip(m3dStrip, false);
    populateMandalaStrip(mandalaHdStrip, true);
    loadMandalaRecord(selectedMandalaFile, false);

    function toggleMandalaHdPanel(forceOpen) {
      var nextOpen = typeof forceOpen === 'boolean' ? forceOpen : !mandalaHdOpen;
      if (!nextOpen) {
        mandalaHdOpen = false;
        mandalaHdPanel.hidden = true;
        return;
      }
      if (!active) {
        playgroundPeekActive = true;
        root.classList.add('is-playground-peek');
        root.hidden = false;
      }
      closeModal();
      closeBuildPanel();
      notifyCloseOuterPopups();
      closeAllWorldDocks('mandala-hd');
      mandalaHdOpen = true;
      mandalaHdImg.src = '/images/mandalas/' + selectedMandalaFile;
      mandalaHdPanel.hidden = false;
      startWorldOverlayLoop();
    }
    portalHdBtn.addEventListener('click', function () { toggleMandalaHdPanel(true); });
    mandalaHdClose.addEventListener('click', function () { toggleMandalaHdPanel(false); });
    mandalaHdSpinBtn.addEventListener('click', function () { spinWallMandala(); });
    mandalaHdDiscWrap.addEventListener('click', function () { spinWallMandala(); });
    mandalaHdArenaBtn.addEventListener('click', function () {
      toggleMandalaHdPanel(false);
      if (!active) start('mandala-3d');
      else openMandala3dArena('survival', true);
    });

    function clearMandala3dCanvas() {
      var ctx = mandala3dCanvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, mandala3dCanvas.width, mandala3dCanvas.height);
    }

    // Crisp Infinite-Resolution Procedural Sacred-Geometry 3D Mandala Projector (ZERO blurry stretched mini PNGs!)
    // Generates distinct sculpted lotus/star/filigree archetypes harmonized with each Phase's Brazilian mood shades!
    function drawWarpedMandalaDisc(ctx, centerPt, getRingPt, angleOffsetRad, radiusScale, alpha, phaseNum, beatPulse) {
      if (!centerPt) return;
      var shade = getMandalaPhaseShade(phaseNum || 1);
      var pulse = Math.max(0, Math.min(1, Number(beatPulse) || 0));
      var mIdx = Math.max(0, MANDALA_GALLERY.indexOf(selectedMandalaFile));
      var petals = [16, 12, 20, 24, 16, 18, 24, 12, 16, 20, 24, 16][mIdx % 12];
      var starSkip = [2, 3, 2, 4, 3, 2, 3, 4, 2, 3, 4, 3][mIdx % 12];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

      // 1) Multi-Stop Phase-Graded Velvet Backing Disc + Dual Luminous Filigree Rim
      var rimPts = [];
      var maxScreenR = 40;
      for (var ri = 0; ri < 36; ri++) {
        var ra = (ri / 36) * Math.PI * 2;
        var rp = getRingPt(ra, radiusScale);
        if (rp) {
          rimPts.push(rp);
          var dScreen = Math.hypot(rp.x - centerPt.x, rp.y - centerPt.y);
          if (dScreen > maxScreenR) maxScreenR = dScreen;
        }
      }
      if (rimPts.length >= 12) {
        ctx.beginPath();
        ctx.moveTo(rimPts[0].x, rimPts[0].y);
        for (var rj = 1; rj < rimPts.length; rj++) ctx.lineTo(rimPts[rj].x, rimPts[rj].y);
        ctx.closePath();
        var discGrad = ctx.createRadialGradient(centerPt.x, centerPt.y, maxScreenR * 0.06, centerPt.x, centerPt.y, maxScreenR);
        discGrad.addColorStop(0, shade.discInner);
        discGrad.addColorStop(0.56, shade.discMid);
        discGrad.addColorStop(1, shade.discOuter);
        ctx.fillStyle = discGrad;
        ctx.fill();
        ctx.strokeStyle = shade.rimPrimary;
        ctx.lineWidth = 3.2 + pulse * 0.9;
        ctx.stroke();
      }

      // 2) Outer Sculpted Pointed Lotus Petals Ring (0.52 -> 0.96 R) tinted smoothly by Phase palette
      for (var p = 0; p < petals; p++) {
        var a0 = (p / petals) * Math.PI * 2 + angleOffsetRad;
        var a1 = ((p + 1) / petals) * Math.PI * 2 + angleOffsetRad;
        var aMid = (a0 + a1) * 0.5;
        var palOut = mandalaPalette[p % mandalaPalette.length];
        var pShades = computePhaseIslandShades(palOut, phaseNum || 1, p, petals, pulse, false);
        var b0 = getRingPt(a0, radiusScale * 0.52);
        var b1 = getRingPt(a1, radiusScale * 0.52);
        var sh0 = getRingPt(a0 + (a1 - a0) * 0.18, radiusScale * 0.78);
        var sh1 = getRingPt(a1 - (a1 - a0) * 0.18, radiusScale * 0.78);
        var tip = getRingPt(aMid, radiusScale * 0.95);
        if (!b0 || !b1 || !sh0 || !sh1 || !tip) continue;
        ctx.beginPath();
        ctx.moveTo(b0.x, b0.y);
        ctx.lineTo(sh0.x, sh0.y);
        ctx.lineTo(tip.x, tip.y);
        ctx.lineTo(sh1.x, sh1.y);
        ctx.lineTo(b1.x, b1.y);
        ctx.closePath();
        ctx.fillStyle = pShades.topColor;
        ctx.fill();
        ctx.strokeStyle = shade.petalStroke;
        ctx.lineWidth = 1.45;
        ctx.stroke();
      }

      // 3) Interlaced Sacred Sri-Yantra Star Polygon Ring (0.30 -> 0.64 R)
      for (var s = 0; s < petals; s++) {
        var sa0 = (s / petals) * Math.PI * 2 - angleOffsetRad * 0.5 + angleOffsetRad * 1.5;
        var sa1 = (((s + starSkip) % petals) / petals) * Math.PI * 2 + angleOffsetRad;
        var saMid = (sa0 + sa1) * 0.5;
        var palMid = mandalaPalette[(s + 2) % mandalaPalette.length];
        var sShades = computePhaseIslandShades(palMid, phaseNum || 1, s, petals, pulse, false);
        var c0 = getRingPt(sa0, radiusScale * 0.30);
        var c1 = getRingPt(sa0 + (Math.PI * 2) / petals, radiusScale * 0.30);
        var sTip = getRingPt(saMid, radiusScale * 0.62);
        if (!c0 || !c1 || !sTip) continue;
        ctx.beginPath();
        ctx.moveTo(c0.x, c0.y);
        ctx.lineTo(sTip.x, sTip.y);
        ctx.lineTo(c1.x, c1.y);
        ctx.closePath();
        ctx.fillStyle = sShades.topHighlightColor;
        ctx.fill();
        ctx.strokeStyle = shade.starStroke;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      // 4) Inner Sunburst Rosette & Central Jewel (0 -> 0.30 R)
      for (var c = 0; c < 12; c++) {
        var ca0 = (c / 12) * Math.PI * 2 + angleOffsetRad;
        var ca1 = ((c + 1) / 12) * Math.PI * 2 + angleOffsetRad;
        var caMid = (ca0 + ca1) * 0.5;
        var palIn = mandalaPalette[c % mandalaPalette.length];
        var ic0 = getRingPt(ca0, radiusScale * 0.14);
        var ic1 = getRingPt(ca1, radiusScale * 0.14);
        var iTip = getRingPt(caMid, radiusScale * 0.31);
        if (!ic0 || !ic1 || !iTip) continue;
        ctx.beginPath();
        ctx.moveTo(centerPt.x, centerPt.y);
        ctx.lineTo(ic0.x, ic0.y);
        ctx.lineTo(iTip.x, iTip.y);
        ctx.lineTo(ic1.x, ic1.y);
        ctx.closePath();
        ctx.fillStyle = (c % 2 === 0) ? shade.jewelPrimary : (palIn.innerColor || palIn.color);
        ctx.fill();
      }
      ctx.restore();
    }

    function spinWallMandala() {
      ensureSoundActiveForInstrument();
      wallPortalAwakened = true;
      portalPromptShownAtMs = Date.now();
      portalPromptDismissedUntilLookAway = false;
      wallMandalaSpinVel = Math.min(8.5, Math.max(wallMandalaSpinVel + 3.2, 4.4));
      var vwSpin = getViewer();
      if (vwSpin && typeof vwSpin.spinWallMandala === 'function') {
        vwSpin.spinWallMandala();
      }
      if (typeof toyAudio.playTone === 'function') {
        toyAudio.playTone(mandalaPalette[0].hz, 0.2, 0.14, 'triangle', 0);
      }
      if (active) {
        showShortMayaToast(state.lang === 'pt'
          ? '🌀 Mandala Mãe girando! Pressione [H] para ver o Painel 2D HD ou [E] para o Portal!'
          : '🌀 Mother Mandala spinning! Press [H] for 2D HD Panel or [E] for the Portal!');
      }
    }

    function triggerPortalFlash() {
      mandalaPortalFlash.hidden = false;
      mandalaPortalFlash.classList.remove('is-active');
      void mandalaPortalFlash.offsetWidth;
      mandalaPortalFlash.classList.add('is-active');
      window.setTimeout(function () {
        mandalaPortalFlash.hidden = true;
        mandalaPortalFlash.classList.remove('is-active');
      }, 520);
    }

    function gotoAtelieMandalaPortal() {
      var v = getViewer();
      if (!v) return;
      closeModal();
      closeBuildPanel();
      if (mandala3dActive) closeMandala3dArena(true);
      enterWalkMode();
      // Drop from floating Ghost (3.6m ceiling) to grounded human/Maya eye height so the wall portal is centered!
      var curC = getCreature(state.creatureId);
      if (curC.id === 'ghost') {
        applyCreature('maya', false);
      }
      if (typeof v.setThirdPersonMode === 'function') v.setThirdPersonMode(false);
      var portal = typeof v.getAtelieMandalaPortalWorldPos === 'function' ? v.getAtelieMandalaPortalWorldPos() : null;
      if (portal && typeof v.focusWorldPoint === 'function') {
        var standDist = 3.25;
        var sX = portal.x + portal.normalX * standDist;
        var sZ = portal.z + portal.normalZ * standDist;
        var yaw = Math.atan2(portal.x - sX, -(portal.z - sZ));
        var activeEye = getCreature(state.creatureId).eyeHeightM || 1.2;
        var pitch = Math.max(-0.55, Math.min(0.45, Math.atan2(portal.y - (portal.floorY + activeEye), standDist)));
        v.focusWorldPoint(portal.x, portal.z, 6.8, {
          syncBothModes: true,
          walkPose: {
            x: sX,
            z: sZ,
            floorLevel: 0,
            yawRad: yaw,
            pitchRad: pitch
          }
        });
      }
      wallMandalaSpinVel = Math.max(wallMandalaSpinVel, 1.8);
      showShortMayaToast(state.lang === 'pt'
        ? '🌀 Portal da Mandala no Ateliê! Gire [R] ou ande para dentro dela [E]!'
        : '🌀 Ateliê Mandala Portal! Spin [R] or walk straight inside [E]!');
    }

    function setJumpBtnToadContent(labelText) {
      clearNode(m3dJumpBtn);
      m3dJumpBtn.appendChild(makeCreatureIconNode('toad', ''));
      m3dJumpBtn.appendChild(document.createTextNode(' ' + labelText));
    }

    function emitChillBgmChange() {
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try {
          window.dispatchEvent(new CustomEvent('paraiso:chill-bgm-state', {
            detail: {
              playing: toyAudio.isChillBgmPlaying(),
              lotEnabled: Boolean(state.chillBgmLotEnabled),
              arenaEnabled: state.chillBgmArenaEnabled !== false,
              stylePref: state.chillBgmStylePref || 'auto',
              activeStyle: toyAudio.getChillBgmStyle()
            }
          }));
        } catch (_) {}
      }
    }

    function syncChillBgmPlayback() {
      if (!state.soundEnabled) {
        toyAudio.stopChillBgm();
        root.removeAttribute('data-chill-style');
        emitChillBgmChange();
        return;
      }
      var shouldPlay = (mandala3dActive || labyrinthOpen) ? (state.chillBgmArenaEnabled !== false) : Boolean(state.chillBgmLotEnabled);
      if (!shouldPlay) {
        toyAudio.stopChillBgm();
        root.removeAttribute('data-chill-style');
        emitChillBgmChange();
        return;
      }
      var phaseCtx = mandala3dActive
        ? { phaseNum: Math.min(3, (mandala3dState && mandala3dState.round) || 1) }
        : (labyrinthOpen
          ? { phaseNum: Math.min(3, (labyrinthState && labyrinthState.level) || 1) }
          : { sunHour: getSunHour(), sunsetHour: getSunsetHour() });
      var chosen = resolveChillBgmStyle(state.chillBgmStylePref || 'auto', phaseCtx);
      toyAudio.startChillBgm(chosen.id);
      root.setAttribute('data-chill-style', chosen.id);
      emitChillBgmChange();
    }

    function syncMandala3dHud() {
      if (!mandala3dActive || !mandala3dState) return;
      var s = mandala3dState;
      var isPt = state.lang === 'pt';
      var isSurv = s.mode === 'survival';
      var phaseNum = Math.min(3, s.round || 1);
      var shade = getMandalaPhaseShade(phaseNum);
      mandala3dHud.setAttribute('data-phase', String(phaseNum));
      mandala3dDock.setAttribute('data-phase', String(phaseNum));
      mandala3dGameOver.setAttribute('data-phase', String(phaseNum));
      var phaseNamePt = phaseNum === 1 ? 'Fase 1 · Bossa Sol · Degraus & Lava' : (phaseNum === 2 ? 'Fase 2 · Crepúsculo MPB · Cilindros' : 'Fase 3 · Tropicália Astral · Parkour');
      var phaseNameEn = phaseNum === 1 ? 'Phase 1 · Bossa Sol · 3D Steps & Lava' : (phaseNum === 2 ? 'Phase 2 · MPB Twilight · Cylinders' : 'Phase 3 · Astral Tropicalia · Parkour');
      m3dModeBadge.textContent = '🌀 ' + (isPt ? phaseNamePt : phaseNameEn);
      m3dModeBadge.classList.toggle('is-trail', !isSurv);
      if (m3dPhaseTitle) m3dPhaseTitle.textContent = (isPt ? 'Fase ' : 'Phase ') + phaseNum + ' / 3';
      if (m3dPhaseSub) {
        m3dPhaseSub.textContent = shade.name[isPt ? 'pt' : 'en'];
      }
      var curStyle = resolveChillBgmStyle(state.chillBgmStylePref || 'auto', { phaseNum: phaseNum });
      var musicOn = state.soundEnabled && state.chillBgmArenaEnabled !== false;
      m3dMusicBtn.setAttribute('aria-pressed', String(musicOn));
      m3dMusicBtn.textContent = (musicOn ? '🎵 ' : '🔇 ') + (musicOn
        ? tr('chillBgmToggleOn', { style: curStyle.name[isPt ? 'pt' : 'en'] })
        : tr('chillBgmToggleOff'));
      m3dMusicNextBtn.setAttribute('aria-label', tr('chillBgmCycleLabel'));
      m3dMusicNextBtn.title = tr('chillBgmCycleLabel') + ' (' + curStyle.subtitle[isPt ? 'pt' : 'en'] + ')';
      m3dRoundEl.textContent = tr('mandala3dRound', { n: s.round });
      m3dScoreEl.textContent = tr('mandala3dScore', { score: s.score });
      m3dBestEl.textContent = tr('mandala3dBest', { best: s.bestScore });
      if (s.combo >= 2) {
        m3dComboEl.hidden = false;
        m3dComboEl.textContent = tr('mandala3dCombo', { combo: s.combo });
      } else {
        m3dComboEl.hidden = true;
      }
      var hearts = '';
      for (var i = 0; i < s.maxLives; i++) hearts += i < s.lives ? '❤️' : '🖤';
      m3dLivesEl.textContent = hearts;
      var pct = isSurv
        ? Math.min(100, Math.round((s.roundElapsedSec / Math.max(1, s.roundDurationSec)) * 100))
        : Math.min(100, Math.round((s.trailHits / Math.max(1, s.trailGoal)) * 100));
      m3dProgFill.style.width = pct + '%';
      m3dProgFill.classList.toggle('is-trail', !isSurv);
      var targetPal = mandalaPalette[s.targetPetalIdx] || mandalaPalette[0];
      if (s.phase === 'gameover') {
        m3dHintEl.textContent = tr('mandala3dGameOver') + (isPt ? ' · [R/Espaço] Jogar de novo · [Esc] Ateliê' : ' · [R/Space] Play again · [Esc] Ateliê');
      } else if (!s.insideArena) {
        m3dHintEl.textContent = tr('mandala3dStayInside');
      } else if (isSurv) {
        m3dHintEl.textContent = isPt
          ? 'O chão escuro é lava! Pise nos degraus 3D coloridos e pule [Espaço] sobre a onda!'
          : 'Dark grooves are lava! Step on 3D color blocks & jump [Space] over the wave!';
      } else {
        m3dHintEl.textContent = tr('mandala3dTrailHint', {
          color: targetPal.name[isPt ? 'pt' : 'en'],
          done: s.trailHits,
          goal: s.trailGoal
        }) + ' (' + Math.max(0, s.targetTimeLeft).toFixed(1) + 's)';
      }
      setJumpBtnToadContent(isPt ? 'Pular [Espaço]' : 'Jump [Space]');
      m3dCamBtn.textContent = '🎥 ' + (mandala3dCamMode === 'top' ? (isPt ? 'Topo 3D' : 'Top 3D') : (mandala3dCamMode === '1p' ? tr('mandala3dCam1p') : tr('mandala3dCam3p')));
      m3dExitBtn.textContent = '↩ ' + (isPt ? 'Ateliê [Esc]' : 'Ateliê [Esc]');
      m3dGoTitle.textContent = '🌀 ' + tr('mandala3dGameOver') + (s.score > 0 && s.score >= s.bestScore ? ' · ' + tr('mandala3dNewBest') : '');
      m3dGoStats.textContent = tr('mandala3dScore', { score: s.score }) + ' · ' + tr('mandala3dBest', { best: s.bestScore }) + ' · ' + (isPt ? 'Fase ' : 'Phase ') + phaseNum;
      m3dGoRestartBtn.textContent = '↻ ' + tr('mandala3dRestart') + ' [R]';
      m3dGoExitBtn.textContent = '↩ ' + (isPt ? 'Voltar ao Ateliê [Esc]' : 'Ateliê [Esc]');
      mandala3dGameOver.hidden = s.phase !== 'gameover';
    }

    function applyMandalaArenaCamera(mode, preserveSavedAngles) {
      mandala3dCamMode = mode;
      var v = getViewer();
      if (!v) return;
      var ax = MANDALA_ARENA.x, az = MANDALA_ARENA.z, r = MANDALA_ARENA.radiusM;
      var useYaw = (preserveSavedAngles && savedMandalaCamPose && Number.isFinite(savedMandalaCamPose.yawRad))
        ? savedMandalaCamPose.yawRad
        : 0;
      var usePitch = (preserveSavedAngles && savedMandalaCamPose && Number.isFinite(savedMandalaCamPose.pitchRad))
        ? savedMandalaCamPose.pitchRad
        : (mode === 'top' ? -0.74 : (mode === '3p' ? -0.40 : -0.22));
      var standPose = {
        x: ax,
        z: az + r * 0.54,
        floorLevel: 0,
        yawRad: useYaw,
        pitchRad: usePitch
      };
      // Launch directly in 3D Walk mode with elevated 3rd-person top-down framing so the real 3D Sapo Cururu & Space jump work immediately!
      setViewMode('walk');
      if (typeof v.setThirdPersonMode === 'function') v.setThirdPersonMode(mode !== '1p');
      if (typeof v.setArenaConfinement === 'function') {
        v.setArenaConfinement({
          x: ax,
          z: az,
          radiusM: r * 0.96,
          elevatedTop3d: mode === 'top'
        });
      }
      if (typeof v.focusWorldPoint === 'function') {
        v.focusWorldPoint(ax, az, 5.4, { syncBothModes: true, walkPose: standPose });
      }
      if (typeof v.setWalkCameraAngles === 'function') {
        v.setWalkCameraAngles(useYaw, usePitch);
      }
      syncMandala3dHud();
    }

    function openMandala3dArena(startMode, autoAlt, isRestart) {
      var vPre = getViewer();
      if (isRestart && vPre && typeof vPre.getWalkPosition === 'function') {
        var curP = vPre.getWalkPosition();
        savedMandalaCamPose = {
          mode: mandala3dCamMode || 'top',
          yawRad: curP.yawRad,
          pitchRad: curP.pitchRad
        };
      }
      closeModal();
      closeBuildPanel();
      if (!mandala3dActive) {
        prevMandalaReturnCreature = state.creatureId || 'ghost';
        prevMandalaThirdPerson = (vPre && typeof vPre.getThirdPersonMode === 'function')
          ? Boolean(vPre.getThirdPersonMode())
          : (state.thirdPerson !== false);
      }
      mandala3dActive = true;
      root.classList.add('is-mandala-arena');
      mandalaPortalDock.hidden = true;
      mayaBubble.hidden = true;
      triggerPortalFlash();
      // Strictly use Sapo Cururu (or grounded jumping creatures, never Toucan/Butterfly flyers!)
      applyCreature('toad', false);
      // Sequential Phases 1 -> 2 -> 3 always begin at Phase 1 ('survival' stepped lava) and advance only on clearing!
      mandala3dState = createMandalaChallengeState({
        mode: startMode === 'trail' ? 'trail' : 'survival',
        autoAlternate: true,
        bestScore: state.mandalaBestScore || 0
      });
      mandala3dRipples = [{ x: MANDALA_ARENA.x, z: MANDALA_ARENA.z, r: 0.25, maxR: MANDALA_ARENA.radiusM + 1.2, life: 0.9, maxLife: 0.9, color: mandalaCenterColor }];
      mandala3dPops = [];
      var targetCamMode = (isRestart && savedMandalaCamPose && savedMandalaCamPose.mode) ? savedMandalaCamPose.mode : 'top';
      applyMandalaArenaCamera(targetCamMode, Boolean(isRestart));
      window.setTimeout(function () {
        try { if (mandala3dHud && !mandala3dHud.hidden) document.body.focus(); } catch (_e) {}
      }, 60);
      mandala3dHud.hidden = false;
      mandala3dDock.hidden = false;
      mandala3dGameOver.hidden = true;
      ensureSoundActiveForInstrument();
      if (typeof toyAudio.playTone === 'function') {
        toyAudio.playTone(mandalaPalette[0].hz, 0.22, 0.14, 'triangle', 0);
        toyAudio.playTone(mandalaPalette[2].hz, 0.25, 0.14, 'triangle', 0.10);
        toyAudio.playTone(mandalaPalette[4].hz, 0.32, 0.16, 'triangle', 0.20);
      }
      syncChillBgmPlayback();
      syncMandala3dHud();
      syncStaticLabels();
      startWorldOverlayLoop();
    }

    function closeMandala3dArena(skipReturnToPortal) {
      if (!mandala3dActive) return;
      var v = getViewer();
      if (v && typeof v.getWalkPosition === 'function') {
        var lastP = v.getWalkPosition();
        savedMandalaCamPose = { mode: mandala3dCamMode, yawRad: lastP.yawRad, pitchRad: lastP.pitchRad };
      }
      if (v && typeof v.setArenaConfinement === 'function') {
        v.setArenaConfinement(null);
      }
      mandala3dActive = false;
      root.classList.remove('is-mandala-arena');
      mandala3dHud.hidden = true;
      mandala3dDock.hidden = true;
      mandala3dGameOver.hidden = true;
      syncChillBgmPlayback();
      wallPortalCooldownUntil = Date.now() + 2600;
      clearMandala3dCanvas();
      if (mandala3dState && mandala3dState.bestScore > (state.mandalaBestScore || 0)) {
        state = Object.assign({}, state, { mandalaBestScore: mandala3dState.bestScore });
        persist();
      }
      if (!skipReturnToPortal) {
        triggerPortalFlash();
        state = Object.assign({}, state, { thirdPerson: prevMandalaThirdPerson });
        persist();
        applyCreature(prevMandalaReturnCreature || 'ghost', false);
        var portal = v && typeof v.getAtelieMandalaPortalWorldPos === 'function' ? v.getAtelieMandalaPortalWorldPos() : null;
        if (portal && typeof v.focusWorldPoint === 'function') {
          setViewMode('walk');
          if (typeof v.setThirdPersonMode === 'function') v.setThirdPersonMode(prevMandalaThirdPerson);
          v.focusWorldPoint(portal.x, portal.z, 6.8, {
            syncBothModes: true,
            walkPose: {
              x: portal.standX,
              z: portal.standZ,
              floorLevel: 0,
              yawRad: portal.standYawRad,
              pitchRad: 0.02
            }
          });
        }
      }
      syncStaticLabels();
    }

    portalSpinBtn.addEventListener('click', spinWallMandala);
    portalEnterBtn.addEventListener('click', function () { openMandala3dArena('survival', true); });
    m3dJumpBtn.addEventListener('click', function () { performJump(); });
    m3dMusicBtn.addEventListener('click', function () {
      var nextOn = !(state.soundEnabled && state.chillBgmArenaEnabled !== false);
      state = Object.assign({}, state, {
        soundEnabled: nextOn ? true : state.soundEnabled,
        chillBgmArenaEnabled: nextOn
      });
      toyAudio.setEnabled(state.soundEnabled);
      persist();
      syncChillBgmPlayback();
      syncMandala3dHud();
      syncStaticLabels();
    });
    m3dMusicNextBtn.addEventListener('click', function () {
      var order = ['auto', 'bossa-sol', 'mpb-esquina', 'samba-astral'];
      var cur = state.chillBgmStylePref || 'auto';
      var nextPref = cur === 'auto' ? toyAudio.cycleChillBgmStyle() : order[(order.indexOf(cur) + 1) % order.length];
      state = Object.assign({}, state, {
        soundEnabled: true,
        chillBgmArenaEnabled: true,
        chillBgmStylePref: nextPref
      });
      toyAudio.setEnabled(true);
      persist();
      syncChillBgmPlayback();
      syncMandala3dHud();
    });
    m3dAutoBtn.addEventListener('click', function () {
      if (!mandala3dState) return;
      mandala3dState.autoAlternate = !mandala3dState.autoAlternate;
      syncMandala3dHud();
    });
    m3dModeBtn.addEventListener('click', function () {
      if (!mandala3dState) return;
      mandala3dState.mode = mandala3dState.mode === 'survival' ? 'trail' : 'survival';
      mandala3dState.roundElapsedSec = 0;
      mandala3dState.trailHits = 0;
      mandala3dState.targetTimeLeft = mandala3dState.targetTimeLimit;
      syncMandala3dHud();
    });
    m3dCamBtn.addEventListener('click', function () {
      var order = ['top', '3p', '1p'];
      var next = order[(order.indexOf(mandala3dCamMode) + 1) % order.length];
      applyMandalaArenaCamera(next, false);
    });
    m3dExitBtn.addEventListener('click', function () { closeMandala3dArena(false); });
    m3dGoExitBtn.addEventListener('click', function () { closeMandala3dArena(false); });
    m3dGoRestartBtn.addEventListener('click', function () { openMandala3dArena('survival', true, true); });

    // =========================================================================
    // Waimiri Atroari 3-Phase Labyrinth Renderer, Miniature Kid & Wall Trigger
    // =========================================================================
    function bakeLabyrinthTapestryOffscreen(lvData) {
      var R = lvData.rows, C = lvData.cols, g = lvData.grid;
      var cellPx = C > 60 ? 8 : 11;
      var pad = 12;
      var totalW = C * cellPx + pad * 2;
      var totalH = R * cellPx + pad * 2;
      labOffscreenCanvas.width = totalW;
      labOffscreenCanvas.height = totalH;
      labCanvas.width = totalW;
      labCanvas.height = totalH;
      labOffscreenLevel = lvData.level;

      var octx = labOffscreenCanvas.getContext('2d');
      if (!octx) return;
      var shade = getMandalaPhaseShade(lvData.level);
      octx.fillStyle = '#ece3cc';
      octx.fillRect(0, 0, totalW, totalH);
      octx.strokeStyle = shade.rimPrimary;
      octx.lineWidth = 3;
      octx.strokeRect(1.5, 1.5, totalW - 3, totalH - 3);

      octx.fillStyle = 'rgba(168, 146, 108, 0.14)';
      for (var gr = 0; gr < R; gr += 2) {
        octx.fillRect(pad, pad + gr * cellPx, C * cellPx, 1);
      }

      var wallColor = '#14171d';
      octx.fillStyle = wallColor;
      var toothY = Math.min(2.3, cellPx * 0.24);
      var toothX = Math.min(2.2, cellPx * 0.23);
      for (var r = 0; r < R; r++) {
        for (var c = 0; c < C; c++) {
          if (g[r][c] !== 1) continue;
          var x = pad + c * cellPx;
          var y = pad + r * cellPx;
          octx.fillRect(x, y, cellPx + 0.35, cellPx + 0.35);
          if (r === 0 || g[r - 1][c] === 0) {
            octx.beginPath();
            octx.moveTo(x, y);
            octx.lineTo(x + cellPx * 0.5, y - toothY);
            octx.lineTo(x + cellPx, y);
            octx.closePath();
            octx.fill();
          }
          if (r === R - 1 || g[r + 1][c] === 0) {
            octx.beginPath();
            octx.moveTo(x, y + cellPx);
            octx.lineTo(x + cellPx * 0.5, y + cellPx + toothY);
            octx.lineTo(x + cellPx, y + cellPx);
            octx.closePath();
            octx.fill();
          }
          if (r % 2 === 1) {
            if (c === 0 || g[r][c - 1] === 0) {
              octx.beginPath();
              octx.moveTo(x, y + cellPx * 0.16);
              octx.lineTo(x - toothX, y + cellPx * 0.5);
              octx.lineTo(x, y + cellPx * 0.84);
              octx.closePath();
              octx.fill();
            }
            if (c === C - 1 || g[r][c + 1] === 0) {
              octx.beginPath();
              octx.moveTo(x + cellPx, y + cellPx * 0.16);
              octx.lineTo(x + cellPx + toothX, y + cellPx * 0.5);
              octx.lineTo(x + cellPx, y + cellPx * 0.84);
              octx.closePath();
              octx.fill();
            }
          }
        }
      }
    }

    function getJamaxiCamLabel(mode, isPt) {
      if (mode === 'full-top') return isPt ? '🎥 Mochila 3D [C]' : '🎥 Full Bag 3D [C]';
      if (mode === 'ant-chase') return isPt ? '🐜 Costas 3D [C]' : '🐜 Chase 3D [C]';
      if (mode === 'ant-1p') return isPt ? '👁️ Olho 1P [C]' : '👁️ Ant Eye 1P [C]';
      return isPt ? '🎥 Seguir 3D [C]' : '🎥 Follow 3D [C]';
    }

    function cycleJamaxiCamMode() {
      var order = ['follow-top', 'full-top', 'ant-chase', 'ant-1p'];
      var curIdx = order.indexOf(jamaxiCamMode);
      jamaxiCamMode = order[(curIdx + 1) % order.length];
      if (jamaxiCamMode === 'ant-chase' || jamaxiCamMode === 'ant-1p') {
        jamaxiHoverActive = false;
      }
      var v = getViewer();
      if (v && typeof v.setJamaxiCamMode === 'function') {
        v.setJamaxiCamMode(jamaxiCamMode);
      }
      syncLabyrinthUi();
    }

    function toggleJamaxiHoverMode(forceVal) {
      jamaxiHoverActive = typeof forceVal === 'boolean' ? forceVal : !jamaxiHoverActive;
      var v = getViewer();
      if (v && typeof v.setJamaxiHoverMode === 'function') {
        v.setJamaxiHoverMode(jamaxiHoverActive);
      }
      syncLabyrinthUi();
    }

    function toggleLabMapExpanded(forceVal) {
      labMapPinnedExpanded = typeof forceVal === 'boolean' ? forceVal : !labMapPinnedExpanded;
      labyrinthPanel.classList.toggle('is-map-expanded', labMapPinnedExpanded);
      syncLabyrinthUi();
    }

    function updateJamaxiHoverPreview(rawR, rawC) {
      if (!labyrinthOpen || !labyrinthState) return;
      if (!Number.isFinite(rawR) || !Number.isFinite(rawC)) {
        if (labHoverCell !== null) {
          labHoverCell = null;
          labHoverPath = [];
          var vClear = getViewer();
          if (vClear && typeof vClear.setJamaxiHoverInspect === 'function') vClear.setJamaxiHoverInspect(null);
        }
        return;
      }
      var lvData = buildWaimiriLabyrinthLevel(labyrinthState.level);
      var bestR = -1, bestC = -1, bestD = 99;
      for (var sr = Math.max(0, rawR - 1); sr <= Math.min(lvData.rows - 1, rawR + 1); sr++) {
        for (var sc = Math.max(0, rawC - 1); sc <= Math.min(lvData.cols - 1, rawC + 1); sc++) {
          if (lvData.grid[sr] && lvData.grid[sr][sc] === 0) {
            var d = Math.abs(sr - rawR) + Math.abs(sc - rawC);
            if (d < bestD) { bestD = d; bestR = sr; bestC = sc; }
          }
        }
      }
      if (bestR < 0) {
        if (!labHoverCell || labHoverCell.r !== rawR || labHoverCell.c !== rawC) {
          labHoverCell = { r: rawR, c: rawC, walkable: false };
          labHoverPath = [];
          var vWall = getViewer();
          if (vWall && typeof vWall.setJamaxiHoverInspect === 'function') {
            vWall.setJamaxiHoverInspect({ r: rawR, c: rawC, path: null });
          }
        }
        return;
      }
      if (labHoverCell && labHoverCell.r === bestR && labHoverCell.c === bestC && labHoverCell.walkable) return;
      var path = findLabyrinthShortestPath(lvData, labyrinthState.r, labyrinthState.c, bestR, bestC);
      labHoverCell = { r: bestR, c: bestC, walkable: true };
      labHoverPath = path.length > 1 ? path : [];
      var vNow = getViewer();
      if (vNow && typeof vNow.setJamaxiHoverInspect === 'function') {
        vNow.setJamaxiHoverInspect({ r: bestR, c: bestC, path: labHoverPath });
      }
    }

    function walkAntTowardGridTarget(rawR, rawC) {
      if (!labyrinthOpen || !labyrinthState || labyrinthState.won) return;
      var lvData = buildWaimiriLabyrinthLevel(labyrinthState.level);
      var bestR = -1, bestC = -1, bestD = 99;
      for (var sr = Math.max(0, rawR - 2); sr <= Math.min(lvData.rows - 1, rawR + 2); sr++) {
        for (var sc = Math.max(0, rawC - 2); sc <= Math.min(lvData.cols - 1, rawC + 2); sc++) {
          if (lvData.grid[sr] && lvData.grid[sr][sc] === 0) {
            var d = Math.abs(sr - rawR) + Math.abs(sc - rawC);
            if (d < bestD) { bestD = d; bestR = sr; bestC = sc; }
          }
        }
      }
      if (bestR >= 0) {
        var path = findLabyrinthShortestPath(lvData, labyrinthState.r, labyrinthState.c, bestR, bestC);
        if (path.length > 1) {
          labAutoQueue = path.slice(1, 55);
          labAutoNextAtMs = performance.now();
        }
      }
    }

    function syncLabyrinthUi() {
      if (!labyrinthState) return;
      var isPt = state.lang === 'pt';
      var lv = labyrinthState.level;
      var lvData = buildWaimiriLabyrinthLevel(lv);
      labyrinthPanel.setAttribute('data-phase', String(lv));
      labTitleEl.textContent = '🎒 ' + lvData.title[isPt ? 'pt' : 'en'];
      labSubEl.textContent = '🐜 ' + lvData.rows + '×' + lvData.cols + (isPt ? ' talas 3D · Mín: ' : ' 3D splints · Min: ') + lvData.shortestSteps;
      labStepsBadge.textContent = '🐜 ' + tr('labyrinthSteps', { steps: labyrinthState.steps });
      labAppLink.href = lvData.appUrl;
      labAppLink.textContent = '🧶 ' + tr('labyrinthOpenApp');
      labWallAppLink.href = lvData.appUrl;
      labWallAppLink.textContent = '🧶 ' + tr('labyrinthOpenApp');
      labWallPlayBtn.textContent = '🎒 ' + tr('labyrinthWallBtn');
      labHover3dBtn.textContent = '🦅 ' + tr('labyrinthHoverBtn');
      labHover3dBtn.setAttribute('aria-pressed', String(Boolean(jamaxiHoverActive)));
      labExpandMapBtn.textContent = '⤢ ' + tr('labyrinthExpandMapBtn');
      labExpandMapBtn.setAttribute('aria-pressed', String(Boolean(labMapPinnedExpanded)));
      labCamBtn.textContent = getJamaxiCamLabel(jamaxiCamMode, isPt);
      labHintBtn.textContent = '💡 ' + tr('labyrinthHintBtn');
      labRestartBtn.textContent = '↺ ' + tr('labyrinthRestart');
      labCloseBtn.textContent = '↩ ' + tr('labyrinthExitBtn');
      labHintText.textContent = tr('labyrinthHint');
      var curStyle = resolveChillBgmStyle(state.chillBgmStylePref || 'auto', { phaseNum: lv });
      var musicOn = state.soundEnabled && state.chillBgmArenaEnabled !== false;
      labMusicBtn.setAttribute('aria-pressed', String(musicOn));
      labMusicBtn.textContent = (musicOn ? '🎵 ' : '🔇 ') + curStyle.name[isPt ? 'pt' : 'en'];
      labPhaseTabBtns.forEach(function (btn, idx) {
        var bLv = idx + 1;
        var cfg = WAIMIRI_LABYRINTH_LEVELS[idx];
        btn.textContent = cfg.shortTab[isPt ? 'pt' : 'en'];
        btn.setAttribute('aria-pressed', String(bLv === lv));
      });
      if (labyrinthState.won) {
        labWinBanner.hidden = false;
        labWinText.textContent = '🚩 ' + tr(lv < 3 ? 'labyrinthWinPhase' : 'labyrinthWinAll', { steps: labyrinthState.steps });
        labWinNextBtn.textContent = lv < 3 ? ('✨ ' + tr('labyrinthNextLevel')) : ('↻ ' + tr('labyrinthRestart'));
      } else {
        labWinBanner.hidden = true;
      }
    }

    function loadWaimiriLabyrinthLevel(levelNum, playChime) {
      var lvData = buildWaimiriLabyrinthLevel(levelNum);
      labyrinthState = createWaimiriLabyrinthState(lvData.level);
      labVisPos = { r: labyrinthState.r, c: labyrinthState.c, walkPhase: 0 };
      labAutoQueue = [];
      labHintPath = [];
      labHintUntilMs = 0;
      labHoverCell = null;
      labHoverPath = [];
      bakeLabyrinthTapestryOffscreen(lvData);
      var v = getViewer();
      if (labyrinthOpen && v && typeof v.setJamaxiLabyrinthRealm === 'function') {
        v.setJamaxiLabyrinthRealm({
          active: true,
          level: lvData.level,
          grid: lvData.grid,
          rows: lvData.rows,
          cols: lvData.cols,
          start: lvData.start,
          flag: lvData.flag,
          camMode: jamaxiCamMode,
          keepHoverState: jamaxiHoverActive,
          cellSizeM: lvData.cols > 60 ? 0.24 : 0.28
        });
        if (jamaxiHoverActive && typeof v.setJamaxiHoverMode === 'function') {
          v.setJamaxiHoverMode(true);
        }
      }
      syncChillBgmPlayback();
      syncLabyrinthUi();
      if (playChime && state.soundEnabled) {
        toyAudio.playTone(392.0, 0.16, 0.12, 'triangle', 0);
        toyAudio.playTone(523.25, 0.22, 0.13, 'triangle', 0.08);
      }
    }

    function openWaimiriLabyrinthPanel(levelNum) {
      if (jamaxiJumpPortalTimer) {
        clearTimeout(jamaxiJumpPortalTimer);
        jamaxiJumpPortalTimer = 0;
      }
      if (!active) {
        playgroundPeekActive = true;
        root.classList.add('is-playground-peek');
        root.hidden = false;
      }
      if (mandala3dActive) closeMandala3dArena(true);
      var v = getViewer();
      if (!labyrinthOpen) {
        var jb = (v && typeof v.getHouseJamaxiBackpackWorldPos === 'function') ? v.getHouseJamaxiBackpackWorldPos() : null;
        var curW = (v && typeof v.getWalkPosition === 'function') ? v.getWalkPosition() : null;
        var nearCorner = Boolean(jb && curW && jb.onSameFloor && jb.distM <= 4.8);
        prevJamaxiReturnState = {
          creatureId: (state.creatureId && state.creatureId !== 'ant' && state.creatureId !== 'ghost') ? state.creatureId : 'explorer',
          thirdPerson: state.thirdPerson !== false,
          walkPose: nearCorner ? {
            x: curW.x,
            z: curW.z,
            floorLevel: 2,
            yawRad: curW.yawRad,
            pitchRad: -0.02
          } : (jb ? {
            x: jb.standX,
            z: jb.standZ,
            floorLevel: 2,
            yawRad: jb.standYawRad,
            pitchRad: 0.02
          } : null)
        };
      }
      closeModal();
      closeBuildPanel();
      notifyCloseOuterPopups();
      closeAllWorldDocks('labyrinth');
      triggerPortalFlash();
      labyrinthOpen = true;
      root.classList.add('is-jamaxi-realm');
      labyrinthWallDock.hidden = true;
      labyrinthPanel.hidden = false;
      // Morph into the real 3D 6-legged Ant inside the Waimiri Atroari Jamaxi Backpack!
      applyCreature('ant', false);
      if (v && typeof v.setThirdPerson === 'function') {
        v.setThirdPerson(jamaxiCamMode !== 'ant-1p');
      }
      loadWaimiriLabyrinthLevel(levelNum || (labyrinthState && labyrinthState.level) || 1, true);
      startWorldOverlayLoop();
    }

    function closeWaimiriLabyrinthPanel() {
      if (jamaxiJumpPortalTimer) {
        clearTimeout(jamaxiJumpPortalTimer);
        jamaxiJumpPortalTimer = 0;
      }
      if (!labyrinthOpen) return;
      labyrinthOpen = false;
      jamaxiHoverActive = false;
      labHoverCell = null;
      labHoverPath = [];
      labyrinthPanel.classList.remove('is-map-hovered');
      root.classList.remove('is-jamaxi-realm');
      labyrinthPanel.hidden = true;
      labAutoQueue = [];
      labHeldDir = { dr: 0, dc: 0, nextStepAtMs: 0 };
      labWallTouchCooldownUntil = Date.now() + 2800;
      var v = getViewer();
      if (v && typeof v.setVirtualMovement === 'function') v.setVirtualMovement(0, 0, 0);
      if (v && typeof v.setJamaxiLabyrinthRealm === 'function') {
        v.setJamaxiLabyrinthRealm(null);
      }
      triggerPortalFlash();
      var ret = prevJamaxiReturnState;
      prevJamaxiReturnState = null;
      var restoreCid = (ret && ret.creatureId) ? ret.creatureId : 'explorer';
      state = Object.assign({}, state, { thirdPerson: ret ? Boolean(ret.thirdPerson) : true });
      applyCreature(restoreCid, false);
      if (v && typeof v.setThirdPerson === 'function') v.setThirdPerson(state.thirdPerson);
      var jb = (v && typeof v.getHouseJamaxiBackpackWorldPos === 'function') ? v.getHouseJamaxiBackpackWorldPos() : null;
      var retPose = (ret && ret.walkPose) ? ret.walkPose : (jb ? {
        x: jb.standX,
        z: jb.standZ,
        floorLevel: 2,
        yawRad: jb.standYawRad,
        pitchRad: 0.02
      } : null);
      if (v && jb && retPose && typeof v.focusWorldPoint === 'function') {
        v.focusWorldPoint(jb.x, jb.z, 5.8, {
          syncBothModes: true,
          walkPose: retPose
        });
      }
      syncChillBgmPlayback();
    }

    function gotoHouseJamaxiCorner(jumpInsideImmediately) {
      var v = getViewer();
      if (v) {
        if (labyrinthOpen) closeWaimiriLabyrinthPanel();
        closeModal();
        closeBuildPanel();
        if (mandala3dActive) closeMandala3dArena(true);
        enterWalkMode({ skipDefaultFocus: true });
        if (state.creatureId === 'ghost' || state.creatureId === 'ant') {
          state = Object.assign({}, state, { thirdPerson: true });
          applyCreature('explorer', false);
        }
        var jb = typeof v.getHouseJamaxiBackpackWorldPos === 'function' ? v.getHouseJamaxiBackpackWorldPos() : null;
        if (jb && typeof v.focusWorldPoint === 'function') {
          v.focusWorldPoint(jb.x, jb.z, 5.6, {
            syncBothModes: true,
            walkPose: {
              x: jb.standX,
              z: jb.standZ,
              floorLevel: 2,
              yawRad: jb.standYawRad,
              pitchRad: 0.02
            }
          });
        }
      }
      labWallDismissedUntilLookAway = false;
      labWallPromptShownAtMs = Date.now();
      startWorldOverlayLoop();
      if (jumpInsideImmediately) {
        openWaimiriLabyrinthPanel(1);
      } else {
        showShortMayaToast(state.lang === 'pt'
          ? '🎒 Canto dos Instrumentos & Crachás! Pule [Espaço] para entrar na Mochila Jamaxi como Formiga!'
          : '🎒 Instruments & Talk Crachás Corner! Jump [Space] into the Jamaxi Backpack as an Ant!');
      }
    }

    function drawMiniatureLabyrinthAnt(ctx, cx, cy, cellPx, facing, walkPhase) {
      var scale = Math.max(0.85, cellPx / 8.0);
      var rot = facing === 'right' ? Math.PI * 0.5
        : (facing === 'left' ? -Math.PI * 0.5
        : (facing === 'down' ? Math.PI : 0));
      var legWiggle = Math.sin(walkPhase) * 1.3 * scale;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, 7.6 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.95)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.rotate(rot);
      // 6 articulated Ant legs
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = Math.max(1.1, 1.15 * scale);
      [-2.2, 0.0, 2.2].forEach(function (ly, idx) {
        var wig = (idx % 2 === 0 ? 1 : -1) * legWiggle;
        ctx.beginPath();
        ctx.moveTo(-4.8 * scale, (ly + wig * 0.45) * scale);
        ctx.lineTo(0, ly * scale);
        ctx.lineTo(4.8 * scale, (ly - wig * 0.45) * scale);
        ctx.stroke();
      });
      // Curved antennae pointing forward (-Y before rotation)
      ctx.beginPath();
      ctx.moveTo(-1.0 * scale, -3.5 * scale);
      ctx.quadraticCurveTo(-2.6 * scale, -6.0 * scale, -3.4 * scale, -6.8 * scale);
      ctx.moveTo(1.0 * scale, -3.5 * scale);
      ctx.quadraticCurveTo(2.6 * scale, -6.0 * scale, 3.4 * scale, -6.8 * scale);
      ctx.stroke();
      // Gaster (abdomen), Thorax & Head in warm Amazonian chestnut-amber
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.ellipse(0, 3.4 * scale, 2.3 * scale, 3.0 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9a3412';
      ctx.beginPath();
      ctx.ellipse(0, 0.0, 1.65 * scale, 2.1 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.arc(0, -3.1 * scale, 1.95 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function sync3dAntToLabyrinthState(v, nowMs) {
      if (!labyrinthOpen || !labyrinthState || !v || typeof v.getJamaxiAntGridState !== 'function') return;
      if (!labyrinthState.won && labAutoQueue.length > 0 && nowMs >= labAutoNextAtMs && typeof v.setJamaxiAntGridCell === 'function') {
        var nextCell = labAutoQueue.shift();
        v.setJamaxiAntGridCell(nextCell.r, nextCell.c);
        labAutoNextAtMs = nowMs + 68;
      }
      var antSt = v.getJamaxiAntGridState();
      if (!antSt || !antSt.active) return;
      if (antSt.row !== labyrinthState.r || antSt.col !== labyrinthState.c) {
        labHoverCell = null;
        var dr = antSt.row - labyrinthState.r;
        var dc = antSt.col - labyrinthState.c;
        var facing = Math.abs(dc) >= Math.abs(dr)
          ? (dc >= 0 ? 'right' : 'left')
          : (dr >= 0 ? 'down' : 'up');
        var nextVisited = Object.assign({}, labyrinthState.visited);
        nextVisited[antSt.row + ',' + antSt.col] = true;
        labyrinthState = Object.assign({}, labyrinthState, {
          r: antSt.row,
          c: antSt.col,
          steps: Math.max(labyrinthState.steps + 1, Number(antSt.steps) || 0),
          facing: facing,
          visited: nextVisited
        });
        if (state.soundEnabled) {
          var stepNotes = [329.63, 392.00, 440.00, 523.25];
          toyAudio.playTone(stepNotes[labyrinthState.steps % stepNotes.length], 0.065, 0.038, 'triangle', 0);
        }
        syncLabyrinthUi();
      }
      if (antSt.reachedFlag && !labyrinthState.won) {
        labAutoQueue = [];
        labyrinthState = Object.assign({}, labyrinthState, {
          r: labyrinthState.flag.r,
          c: labyrinthState.flag.c,
          won: true
        });
        var bonusStars = labyrinthState.level >= 3 ? 3 : 2;
        state = awardStars(state, bonusStars);
        persist();
        ensureSoundActiveForInstrument();
        toyAudio.playFanfare();
        syncLabyrinthUi();
      }
    }

    function renderWaimiriLabyrinthCanvas(v, dtSec) {
      if (!labyrinthOpen || !labyrinthState) return;
      var nowMs = performance.now();
      sync3dAntToLabyrinthState(v, nowMs);

      var lvData = buildWaimiriLabyrinthLevel(labyrinthState.level);
      if (labOffscreenLevel !== lvData.level) bakeLabyrinthTapestryOffscreen(lvData);
      var ctx = labCanvas.getContext('2d');
      if (!ctx) return;

      if (labHintPath.length > 0 && nowMs >= labHintUntilMs) {
        labHintPath = [];
        if (v && typeof v.setJamaxiHintCells === 'function') v.setJamaxiHintCells(null);
      }

      var lerpK = Math.min(1, dtSec * 18);
      var dVis = Math.hypot(labyrinthState.r - labVisPos.r, labyrinthState.c - labVisPos.c);
      if (dVis > 0.01) {
        labVisPos.r += (labyrinthState.r - labVisPos.r) * lerpK;
        labVisPos.c += (labyrinthState.c - labVisPos.c) * lerpK;
        labVisPos.walkPhase += dtSec * 20;
      }

      var cellPx = lvData.cols > 60 ? 8 : 11;
      var pad = 12;
      var shade = getMandalaPhaseShade(lvData.level);
      var beatPulse = toyAudio.getChillBeatPulse();

      ctx.clearRect(0, 0, labCanvas.width, labCanvas.height);
      ctx.drawImage(labOffscreenCanvas, 0, 0);

      ctx.fillStyle = lvData.level === 1
        ? 'rgba(245, 158, 11, 0.34)'
        : (lvData.level === 2 ? 'rgba(232, 121, 249, 0.34)' : 'rgba(52, 211, 153, 0.34)');
      var vKeys = Object.keys(labyrinthState.visited || {});
      for (var vk = 0; vk < vKeys.length; vk++) {
        var parts = vKeys[vk].split(',');
        var vr = parseInt(parts[0], 10), vc = parseInt(parts[1], 10);
        ctx.fillRect(pad + vc * cellPx + 1, pad + vr * cellPx + 1, cellPx - 2, cellPx - 2);
      }

      if (labHintPath.length > 1 && nowMs < labHintUntilMs) {
        ctx.save();
        ctx.strokeStyle = shade.rimPrimary;
        ctx.lineWidth = Math.max(2.5, cellPx * 0.42);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = 0.55 + 0.35 * Math.sin(nowMs * 0.012);
        ctx.beginPath();
        for (var hi = 0; hi < labHintPath.length; hi++) {
          var hx = pad + (labHintPath[hi].c + 0.5) * cellPx;
          var hy = pad + (labHintPath[hi].r + 0.5) * cellPx;
          if (hi === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Live Hover-Inspect Path Trace across the Thumb Map (synced with 3D hover!)
      if (labHoverPath.length > 1) {
        ctx.save();
        ctx.strokeStyle = '#2dd4bf';
        ctx.lineWidth = Math.max(2.4, cellPx * 0.38);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        for (var hpi = 0; hpi < labHoverPath.length; hpi++) {
          var hpx = pad + (labHoverPath[hpi].c + 0.5) * cellPx;
          var hpy = pad + (labHoverPath[hpi].r + 0.5) * cellPx;
          if (hpi === 0) ctx.moveTo(hpx, hpy); else ctx.lineTo(hpx, hpy);
        }
        ctx.stroke();
        ctx.restore();
      }
      if (labHoverCell) {
        var hcx = pad + (labHoverCell.c + 0.5) * cellPx;
        var hcy = pad + (labHoverCell.r + 0.5) * cellPx;
        ctx.save();
        ctx.strokeStyle = labHoverCell.walkable ? '#fde047' : 'rgba(248, 113, 113, 0.75)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(hcx, hcy, Math.max(4.5, cellPx * 0.62), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      var sx = pad + (lvData.start.c + 0.5) * cellPx;
      var sy = pad + (lvData.start.r + 0.5) * cellPx;
      ctx.save();
      ctx.fillStyle = 'rgba(16, 185, 129, 0.92)';
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(4.5, cellPx * 0.52), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ecfdf5';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();

      var fx = pad + (lvData.flag.c + 0.5) * cellPx;
      var fy = pad + (lvData.flag.r + 0.5) * cellPx;
      var flagPulse = 0.5 + 0.5 * Math.sin(nowMs * 0.006);
      ctx.save();
      ctx.strokeStyle = shade.rimPrimary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fx, fy, 7 + flagPulse * 5 + beatPulse * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(fx - 2, fy + 5);
      ctx.lineTo(fx - 2, fy - 11);
      ctx.stroke();
      var waveY = Math.sin(nowMs * 0.009) * 1.8;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(fx - 1.5, fy - 11);
      ctx.quadraticCurveTo(fx + 5, fy - 10 + waveY, fx + 11, fy - 7.5 - waveY * 0.5);
      ctx.lineTo(fx - 1.5, fy - 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      var kx = pad + (labVisPos.c + 0.5) * cellPx;
      var ky = pad + (labVisPos.r + 0.5) * cellPx;
      drawMiniatureLabyrinthAnt(ctx, kx, ky, cellPx, labyrinthState.facing, labVisPos.walkPhase);
    }

    function updateWaimiriLabyrinthWallAndGame(v, dtSec) {
      if (labyrinthOpen) {
        labyrinthWallDock.hidden = true;
        renderWaimiriLabyrinthCanvas(v, dtSec);
        return;
      }
      if (!v || mandala3dActive || activeModal || buildOpen || typeof v.getHouseJamaxiBackpackWorldPos !== 'function') {
        labyrinthWallDock.hidden = true;
        return;
      }
      var jb = v.getHouseJamaxiBackpackWorldPos();
      if (!jb || !jb.onSameFloor || jb.distM > 4.6) {
        labyrinthWallDock.hidden = true;
        return;
      }
      var poseNow = typeof v.getWalkPosition === 'function' ? v.getWalkPosition() : null;
      var inFront = !poseNow || ((poseNow.x - jb.x) * jb.normalX + (poseNow.z - jb.z) * jb.normalZ) > -0.25;
      if (!inFront) {
        labyrinthWallDock.hidden = true;
        return;
      }
      var lookDot = Number.isFinite(jb.lookDot) ? jb.lookDot : 1.0;
      if (jb.distM > 3.4 || lookDot < 0.25) {
        labWallDismissedUntilLookAway = false;
        labWallPromptShownAtMs = 0;
      }
      var showWallPrompt = false;
      if (jb.distM <= 2.95 && lookDot > 0.45 && !labWallDismissedUntilLookAway && !activeWorldDockMode) {
        if (!labWallPromptShownAtMs) labWallPromptShownAtMs = Date.now();
        if (Date.now() - labWallPromptShownAtMs <= 4500) {
          showWallPrompt = true;
        } else {
          labWallDismissedUntilLookAway = true;
        }
      }
      labyrinthWallDock.hidden = !showWallPrompt;
      if (showWallPrompt) {
        var curLv = buildWaimiriLabyrinthLevel((labyrinthState && labyrinthState.level) || 1);
        labWallPlayBtn.textContent = '🎒 ' + tr('labyrinthWallBtn');
        labWallAppLink.href = curLv.appUrl;
        labWallAppLink.textContent = '🧶 ' + tr('labyrinthOpenApp');
      }
      if (jb.distM < 0.88 && Date.now() > labWallTouchCooldownUntil) {
        openWaimiriLabyrinthPanel((labyrinthState && labyrinthState.level) || 1);
      }
    }

    labWallPlayBtn.addEventListener('click', function () {
      openWaimiriLabyrinthPanel((labyrinthState && labyrinthState.level) || 1);
    });
    labHover3dBtn.addEventListener('click', function () { toggleJamaxiHoverMode(); });
    labExpandMapBtn.addEventListener('click', function () { toggleLabMapExpanded(); });
    labCamBtn.addEventListener('click', cycleJamaxiCamMode);
    labCloseBtn.addEventListener('click', closeWaimiriLabyrinthPanel);
    labRestartBtn.addEventListener('click', function () {
      loadWaimiriLabyrinthLevel((labyrinthState && labyrinthState.level) || 1, true);
    });
    labHintBtn.addEventListener('click', function () {
      if (!labyrinthState) return;
      var lvData = buildWaimiriLabyrinthLevel(labyrinthState.level);
      var fullPath = findLabyrinthShortestPath(lvData, labyrinthState.r, labyrinthState.c, lvData.flag.r, lvData.flag.c);
      labHintPath = fullPath.slice(0, 26);
      labHintUntilMs = performance.now() + 3400;
      var v = getViewer();
      if (v && typeof v.setJamaxiHintCells === 'function') {
        v.setJamaxiHintCells(labHintPath);
      }
      if (state.soundEnabled) toyAudio.playTone(587.33, 0.16, 0.09, 'sine', 0);
    });
    labMusicBtn.addEventListener('click', function () {
      var nextOn = !(state.soundEnabled && state.chillBgmArenaEnabled !== false);
      state = Object.assign({}, state, {
        soundEnabled: nextOn ? true : state.soundEnabled,
        chillBgmArenaEnabled: nextOn
      });
      toyAudio.setEnabled(state.soundEnabled);
      persist();
      syncChillBgmPlayback();
      syncLabyrinthUi();
      syncStaticLabels();
    });
    labWinNextBtn.addEventListener('click', function () {
      if (!labyrinthState) return;
      var nextLv = labyrinthState.level < 3 ? (labyrinthState.level + 1) : 1;
      loadWaimiriLabyrinthLevel(nextLv, true);
    });
    function clientPointToLabyrinthGrid(ev) {
      var rect = labCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height || !labyrinthState) return null;
      var lvData = buildWaimiriLabyrinthLevel(labyrinthState.level);
      var cellPx = lvData.cols > 60 ? 8 : 11;
      var pad = 12;
      var cx = ((ev.clientX - rect.left) / rect.width) * labCanvas.width;
      var cy = ((ev.clientY - rect.top) / rect.height) * labCanvas.height;
      return {
        r: Math.max(0, Math.min(lvData.rows - 1, Math.floor((cy - pad) / cellPx))),
        c: Math.max(0, Math.min(lvData.cols - 1, Math.floor((cx - pad) / cellPx)))
      };
    }

    labCanvasWrap.addEventListener('pointerenter', function (ev) {
      if (ev.pointerType !== 'touch') {
        labyrinthPanel.classList.add('is-map-hovered');
      }
    });
    labCanvasWrap.addEventListener('pointerleave', function () {
      labyrinthPanel.classList.remove('is-map-hovered');
      updateJamaxiHoverPreview(NaN, NaN);
    });
    labCanvas.addEventListener('pointermove', function (ev) {
      var cell = clientPointToLabyrinthGrid(ev);
      if (cell) updateJamaxiHoverPreview(cell.r, cell.c);
    });
    labCanvas.addEventListener('pointerdown', function (ev) {
      var cell = clientPointToLabyrinthGrid(ev);
      if (cell) walkAntTowardGridTarget(cell.r, cell.c);
    });
    window.addEventListener('paraiso:jamaxi-3d-hover', function (ev) {
      if (!labyrinthOpen) return;
      var d = ev && ev.detail;
      if (d && Number.isFinite(d.r) && Number.isFinite(d.c)) updateJamaxiHoverPreview(d.r, d.c);
      else updateJamaxiHoverPreview(NaN, NaN);
    });
    window.addEventListener('paraiso:jamaxi-3d-cell-click', function (ev) {
      if (!labyrinthOpen) return;
      var d = ev && ev.detail;
      if (d && Number.isFinite(d.r) && Number.isFinite(d.c)) walkAntTowardGridTarget(d.r, d.c);
    });

    function renderMandalaWorldAndArena(v, rectW, rectH, dtSec) {
      if (!v || typeof v.projectWorldPoint !== 'function') return;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var targetW = Math.round(rectW * dpr);
      var targetH = Math.round(rectH * dpr);
      if (mandala3dCanvas.width !== targetW || mandala3dCanvas.height !== targetH) {
        mandala3dCanvas.width = targetW;
        mandala3dCanvas.height = targetH;
      }
      var ctx = mandala3dCanvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rectW, rectH);

      // MODE 1: Exploring near the Ateliê -> Glowing Mother Mandala ("Mandala Mãe") on the SW interior wall!
      if (!mandala3dActive) {
        var portal = typeof v.getAtelieMandalaPortalWorldPos === 'function' ? v.getAtelieMandalaPortalWorldPos() : null;
        if (!portal || portal.distM > 14 || activeModal || buildOpen) {
          mandalaPortalDock.hidden = true;
          return;
        }
        // Only draw canvas projection when facing the front side of the SW wall (not from outside the Ateliê back wall!)
        var poseAt = typeof v.getWalkPosition === 'function' ? v.getWalkPosition() : null;
        var inFrontOfWall = !poseAt || ((poseAt.x - portal.x) * portal.normalX + (poseAt.z - portal.z) * portal.normalZ) > -0.25;
        if (!inFrontOfWall) {
          mandalaPortalDock.hidden = true;
          return;
        }
        // Gentle idle shimmer on Mother Mandala; faster musical spin once touched/awakened!
        wallMandalaSpinVel = Math.max(wallPortalAwakened ? 0.55 : 0.14, wallMandalaSpinVel - dtSec * 0.85);
        wallMandalaAngle = (wallMandalaAngle + wallMandalaSpinVel * dtSec) % (Math.PI * 2);
        // Drive the real sculpted 3D WebGL Mother Mandala rotation AND the 2D HD Inspection Panel rotation!
        if (typeof v.setWallMandalaAngle === 'function') {
          v.setWallMandalaAngle(wallMandalaAngle);
        }
        if (mandalaHdOpen && mandalaHdImg) {
          mandalaHdImg.style.transform = 'rotate(' + ((wallMandalaAngle * 180) / Math.PI).toFixed(2) + 'deg)';
          if (portal.distM > 4.8 && v.getMode && v.getMode() === 'walk') {
            toggleMandalaHdPanel(false);
          }
        }
        if (wallMandalaSpinVel > 1.2) {
          var pIdx = petalIndexFromAngle(wallMandalaAngle, MANDALA_ARENA.petalCount);
          if (pIdx !== wallPortalLastNoteIdx) {
            wallPortalLastNoteIdx = pIdx;
            if (state.soundEnabled && typeof toyAudio.playTone === 'function') {
              toyAudio.playTone(mandalaPalette[pIdx].hz, 0.16, 0.06, 'sine', 0);
            }
          }
        }
        var pC = v.projectWorldPoint(portal.x + portal.normalX * 0.055, portal.y, portal.z + portal.normalZ * 0.055, rectW, rectH);
        if (!pC) {
          mandalaPortalDock.hidden = true;
          return;
        }
        var glowPulse = 0.72 + 0.28 * Math.sin(performance.now() * 0.004);
        // NEVER paint blurry low-res mini PNGs over the crisp 3D WebGL Mother Mandala!
        // Let the real sculpted 3D WebGL Mother Mandala shine cleanly; only project the luminous 3D portal vortex ring once awakened!
        if (wallPortalAwakened) {
          var edgePts = [];
          for (var ei = 0; ei < 24; ei++) {
            var ea = (ei / 24) * Math.PI * 2;
            var ep = v.projectWorldPoint(
              portal.x + portal.normalX * 0.06 + portal.rightX * Math.cos(ea) * portal.radiusM * 1.12,
              portal.y + Math.sin(ea) * portal.radiusM * 1.12,
              portal.z + portal.normalZ * 0.06 + portal.rightZ * Math.cos(ea) * portal.radiusM * 1.12,
              rectW, rectH
            );
            if (ep) edgePts.push(ep);
          }
          if (edgePts.length >= 12) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(edgePts[0].x, edgePts[0].y);
            for (var ej = 1; ej < edgePts.length; ej++) ctx.lineTo(edgePts[ej].x, edgePts[ej].y);
            ctx.closePath();
            ctx.strokeStyle = 'rgba(56, 189, 248, ' + (0.55 + glowPulse * 0.42).toFixed(2) + ')';
            ctx.lineWidth = 5;
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 22;
            ctx.stroke();
            ctx.restore();
          }
          ctx.save();
          ctx.fillStyle = 'rgba(186, 230, 253, ' + (0.20 + 0.20 * glowPulse).toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(pC.x, pC.y, 14 + glowPulse * 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 3-Second Auto-Hiding Gaze-Gated Prompt:
        // Only appears when close (<= 4.2m) AND looking toward the Mother Mandala (lookDot > 0.72);
        // auto-hides after 3.0s so players exploring insects on the floor are never nagged, and only re-arms after looking away (< 0.35)!
        var lookDot = Number.isFinite(portal.lookDot) ? portal.lookDot : 1.0;
        if (portal.distM > 4.4 || lookDot < 0.35) {
          portalPromptDismissedUntilLookAway = false;
          portalPromptShownAtMs = 0;
        }
        var shouldShowPortalDock = false;
        if (portal.distM <= 4.2 && lookDot > 0.72 && !portalPromptDismissedUntilLookAway && !activeWorldDockMode) {
          if (!portalPromptShownAtMs) portalPromptShownAtMs = Date.now();
          if (Date.now() - portalPromptShownAtMs <= 3000) {
            shouldShowPortalDock = true;
          } else {
            portalPromptDismissedUntilLookAway = true;
          }
        }
        mandalaPortalDock.hidden = !shouldShowPortalDock;
        if (shouldShowPortalDock) {
          portalSpinBtn.textContent = wallPortalAwakened
            ? (state.lang === 'pt' ? '🌀 Girar [R]' : '🌀 Spin [R]')
            : (state.lang === 'pt' ? '✨ Tocar Mandala Mãe [R]' : '✨ Touch Mother Mandala [R]');
          portalEnterBtn.textContent = state.lang === 'pt' ? '🌀 Entrar no Portal [E]' : '🌀 Enter Portal [E]';
        }
        // Touching / walking right up to the Mother Mandala awakens the portal & steps inside!
        if (portal.distM < 1.32 && Date.now() > wallPortalCooldownUntil) {
          wallPortalAwakened = true;
          openMandala3dArena('survival', true, false);
        }
        return;
      }

      // MODE 2: Inside the Fullscreen 3D Sprouting Mandala Turntable ("Toca-Disco") Arena!
      mandalaPortalDock.hidden = true;
      mayaBubble.hidden = true;
      var pose = typeof v.getWalkPosition === 'function' ? v.getWalkPosition() : { x: MANDALA_ARENA.x, z: MANDALA_ARENA.z };
      var distFromArena = Math.hypot(pose.x - MANDALA_ARENA.x, pose.z - MANDALA_ARENA.z);
      if (distFromArena > 5.0) {
        // Player wandered > 5m away from the mandala ring -> exit silently (no Fim do Desafio popup!)
        closeMandala3dArena(true);
        return;
      }
      var vert = typeof v.getVerticalState === 'function' ? v.getVerticalState() : { jumpY: 0 };
      // Determine whether Sapo Cururu is standing on a raised 3D Mandala step or in a molten lava groove!
      var preSpinA = (mandala3dState && mandala3dState.turntableAngleRad) || 0;
      var pRelR = distFromArena / Math.max(0.5, MANDALA_ARENA.radiusM);
      var pWorldAng = Math.atan2(pose.z - MANDALA_ARENA.z, pose.x - MANDALA_ARENA.x);
      var onSafe3dStep = false;
      var currentStepHeightM = 0;
      if (pRelR <= 0.30) {
        onSafe3dStep = true;
        currentStepHeightM = 0.22;
      } else {
        for (var psI = 0; psI < MANDALA_ARENA.petalCount; psI++) {
          var psAng = ((psI + 0.5) / MANDALA_ARENA.petalCount) * Math.PI * 2 + preSpinA;
          var psX = MANDALA_ARENA.x + Math.cos(psAng) * (MANDALA_ARENA.radiusM * 0.68);
          var psZ = MANDALA_ARENA.z + Math.sin(psAng) * (MANDALA_ARENA.radiusM * 0.68);
          if (Math.hypot(pose.x - psX, pose.z - psZ) <= 0.68) {
            onSafe3dStep = true;
            currentStepHeightM = (mandalaPalette[psI] && mandalaPalette[psI].stepHeightM) || 0.20;
            break;
          }
        }
      }
      var res = stepMandalaChallenge(mandala3dState, {
        x: pose.x,
        z: pose.z,
        jumpY: vert.jumpY || 0,
        onLavaGap: mandala3dState.mode === 'survival' && !onSafe3dStep,
        arena: MANDALA_ARENA
      }, dtSec);
      mandala3dState = res.state;

      res.events.forEach(function (ev) {
        if (ev.type === 'wave_note') {
          // Paganini Caprice No. 24-inspired A-minor dynamic motif escalating across Phases 1, 2 & 3!
          var pagTheme = [
            440.0, 440.0, 523.25, 493.88, 440.0, 659.25, 587.33, 523.25,
            493.88, 493.88, 587.33, 523.25, 493.88, 659.25, 622.25, 587.33
          ];
          var phaseShift = mandala3dState.round >= 3 ? 1.25 : (mandala3dState.round >= 2 ? 1.122 : 1.0);
          var noteHz = pagTheme[ev.petalIdx % pagTheme.length] * phaseShift;
          if (state.soundEnabled && typeof toyAudio.playTone === 'function') {
            toyAudio.playTone(noteHz, 0.16, 0.065, 'triangle', 0);
          }
        } else if (ev.type === 'dodge' || ev.type === 'petal_hit') {
          var hp = mandalaPalette[ev.petalIdx] || mandalaPalette[0];
          ensureSoundActiveForInstrument();
          if (typeof toyAudio.playTone === 'function') {
            toyAudio.playTone(hp.hz, 0.28, 0.16, 'triangle', 0);
            toyAudio.playTone(hp.hz * 1.5, 0.24, 0.09, 'sine', 0.05);
          }
          mandala3dRipples.push({ x: ev.x, z: ev.z, r: 0.2, maxR: 2.0, life: 0.6, maxLife: 0.6, color: hp.color });
          var bonusTag = (ev.speedBonus && ev.speedBonus >= 25) ? (' ⚡+' + ev.speedBonus) : '';
          mandala3dPops.push({ x: ev.x, z: ev.z, yOff: 0.65, text: '+' + ev.pts + bonusTag + (ev.combo >= 2 ? ' x' + ev.combo : ''), life: 0.95, maxLife: 0.95, color: '#fef08a' });
        } else if (ev.type === 'hit' || ev.type === 'timeout' || ev.type === 'lava') {
          ensureSoundActiveForInstrument();
          if (typeof toyAudio.playTone === 'function') toyAudio.playTone(155, 0.3, 0.18, 'sawtooth', 0);
          mandala3dRipples.push({ x: pose.x, z: pose.z, r: 0.2, maxR: 1.8, life: 0.55, maxLife: 0.55, color: '#f87171' });
          mandala3dPops.push({ x: pose.x, z: pose.z, yOff: 0.85, text: ev.type === 'lava' ? '🔥 Lava!' : (ev.type === 'hit' ? '💥' : '⏱'), life: 0.85, maxLife: 0.85, color: '#fca5a5' });
        } else if (ev.type === 'round_clear') {
          ensureSoundActiveForInstrument();
          if (typeof toyAudio.playFanfare === 'function') toyAudio.playFanfare();
          if (mandalaUnlockedCount < MANDALA_GALLERY.length) {
            mandalaUnlockedCount = Math.min(MANDALA_GALLERY.length, mandalaUnlockedCount + 2);
            populateMandalaStrip(portalStrip);
            populateMandalaStrip(m3dStrip);
          }
          var nextShade = getMandalaPhaseShade(Math.min(3, ev.round));
          syncChillBgmPlayback();
          mandala3dRipples.push({ x: MANDALA_ARENA.x, z: MANDALA_ARENA.z, r: 0.3, maxR: MANDALA_ARENA.radiusM + 1.4, life: 0.95, maxLife: 0.95, color: nextShade.rimPrimary });
          showShortMayaToast(state.lang === 'pt'
            ? ('🎉 Fase ' + Math.min(3, ev.round) + ' (' + nextShade.name.pt + ') desbloqueada!')
            : ('🎉 Phase ' + Math.min(3, ev.round) + ' (' + nextShade.name.en + ') unlocked!'));
        } else if (ev.type === 'gameover') {
          if (ev.bestScore > (state.mandalaBestScore || 0)) {
            state = Object.assign({}, state, { mandalaBestScore: ev.bestScore });
            persist();
          }
        }
      });

      var s = mandala3dState;
      // Risk-reward Predator Frog ("Sapo Caçador"): switching to a flyer inside Mandala Arena summons a leaping frog predator!
      var curCrM = getCreature(state.creatureId);
      if (s.phase === 'playing' && curCrM && curCrM.canFly) {
        if (!mandalaFrogPredator.active) {
          mandalaFrogPredator.active = true;
          mandalaFrogPredator.x = MANDALA_ARENA.x + MANDALA_ARENA.radiusM * 0.85;
          mandalaFrogPredator.z = MANDALA_ARENA.z - MANDALA_ARENA.radiusM * 0.45;
          mandalaFrogPredator.hopPhase = 0;
          showShortMayaToast(state.lang === 'pt'
            ? '🐸 Sapo Caçador apareceu! Você pode voar, mas fuja dele!'
            : '🐸 Predator Frog appeared! Keep moving or get caught!');
        }
        var fdx = pose.x - mandalaFrogPredator.x, fdz = pose.z - mandalaFrogPredator.z;
        var fDist = Math.hypot(fdx, fdz) || 1;
        var fStep = Math.min(fDist, 2.35 * Math.min(0.08, dtSec || 0.016));
        mandalaFrogPredator.x += (fdx / fDist) * fStep;
        mandalaFrogPredator.z += (fdz / fDist) * fStep;
        mandalaFrogPredator.hopPhase += (dtSec || 0.016) * 7.5;
        var pfSc = v.projectWorldPoint(mandalaFrogPredator.x, (pose.elevation || 2.44) + 0.35 + Math.abs(Math.sin(mandalaFrogPredator.hopPhase)) * 0.65, mandalaFrogPredator.z, rectW, rectH);
        if (pfSc) {
          ctx.save();
          ctx.strokeStyle = 'rgba(248, 113, 113, 0.9)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(pfSc.x, pfSc.y, 20, 0, Math.PI * 2);
          ctx.stroke();
          ctx.font = '700 22px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🐸', pfSc.x, pfSc.y);
          ctx.restore();
        }
        if (fDist < 0.72 && (vert.jumpY || 0) < 2.4) {
          mandalaFrogPredator.active = false;
          s.lives = 0;
          s.phase = 'gameover';
          if (s.score > (state.mandalaBestScore || 0)) {
            state = Object.assign({}, state, { mandalaBestScore: s.score });
            persist();
          }
          showShortMayaToast(state.lang === 'pt'
            ? '🐸 O Sapo Caçador pegou você! Voar também tem perigo!'
            : '🐸 Caught by the Predator Frog!');
          syncMandala3dHud();
        }
      } else {
        mandalaFrogPredator.active = false;
      }
      var phaseNum = Math.min(3, s.round || 1);
      var phaseShade = getMandalaPhaseShade(phaseNum);
      var beatPulse = toyAudio.getChillBeatPulse();
      var ax = MANDALA_ARENA.x, az = MANDALA_ARENA.z, baseR = MANDALA_ARENA.radiusM;
      var groundY = (pose.elevation || 2.44) + 0.04;
      // Smooth spring-out sprouting scale animation when entering the portal!
      var spT = Math.max(0.05, Math.min(1, s.sproutProgress || 1));
      var sproutScale = spT < 1 ? (1 - Math.pow(1 - spT, 3)) * (1 + 0.08 * Math.sin(spT * Math.PI)) : 1;
      var r = baseR * sproutScale;
      var spinA = s.turntableAngleRad || 0;
      var pCenter = v.projectWorldPoint(ax, groundY, az, rectW, rectH);
      if (!pCenter) return;

      // 1) Phase-Graded Floor Aura & Multi-Stop Molten/Twilight/Astral Radial Gradient (synced subtly with 8-Bit MPB beat!)
      var lavaPulse = 0.48 + 0.36 * Math.sin(performance.now() * 0.0045) + 0.16 * beatPulse;
      var backPts = [];
      var maxBackR = 48;
      for (var bk = 0; bk < 28; bk++) {
        var ba = (bk / 28) * Math.PI * 2;
        var bp0 = v.projectWorldPoint(ax + Math.cos(ba) * r * 1.05, groundY - 0.01, az + Math.sin(ba) * r * 1.05, rectW, rectH);
        if (bp0) {
          backPts.push(bp0);
          var bd = Math.hypot(bp0.x - pCenter.x, bp0.y - pCenter.y);
          if (bd > maxBackR) maxBackR = bd;
        }
      }
      if (backPts.length >= 12) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(backPts[0].x, backPts[0].y);
        for (var bj = 1; bj < backPts.length; bj++) ctx.lineTo(backPts[bj].x, backPts[bj].y);
        ctx.closePath();
        var floorGrad = ctx.createRadialGradient(pCenter.x, pCenter.y, maxBackR * 0.12, pCenter.x, pCenter.y, maxBackR);
        if (s.mode === 'survival') {
          var inC = phaseShade.lavaInnerRgb, midC = phaseShade.lavaMidRgb, outC = phaseShade.lavaOuterRgb;
          var lift = Math.round(32 * lavaPulse);
          floorGrad.addColorStop(0, 'rgba(' + Math.min(255, inC[0] + lift) + ',' + Math.min(255, inC[1] + Math.round(lift * 0.6)) + ',' + Math.min(255, inC[2] + Math.round(lift * 0.4)) + ',0.90)');
          floorGrad.addColorStop(0.58, 'rgba(' + Math.min(255, midC[0] + Math.round(lift * 0.7)) + ',' + Math.min(255, midC[1] + Math.round(lift * 0.4)) + ',' + midC[2] + ',0.88)');
          floorGrad.addColorStop(1, 'rgba(' + outC[0] + ',' + outC[1] + ',' + outC[2] + ',0.92)');
        } else {
          floorGrad.addColorStop(0, phaseShade.trailFloorInner);
          floorGrad.addColorStop(1, phaseShade.trailFloorOuter);
        }
        ctx.fillStyle = floorGrad;
        ctx.fill();
        ctx.restore();
      }
      drawWarpedMandalaDisc(ctx, pCenter, function (a, sc) {
        return v.projectWorldPoint(ax + Math.cos(a) * r * sc, groundY, az + Math.sin(a) * r * sc, rectW, rectH);
      }, spinA, 1.0, s.mode === 'survival' ? 0.80 : 0.93, phaseNum, beatPulse);

      // 2) Elevated Central Sanctuary Lotus Hub with 3D Directional Chiaroscuro Facets + Phase Rim
      (function drawCenterSanctuaryStep() {
        var hubR = r * 0.28, hubH = 0.22 * sproutScale;
        var hBase = [], hTop = [];
        for (var hs = 0; hs < 14; hs++) {
          var ha = (hs / 14) * Math.PI * 2 + spinA;
          var hb = v.projectWorldPoint(ax + Math.cos(ha) * hubR, groundY, az + Math.sin(ha) * hubR, rectW, rectH);
          var ht = v.projectWorldPoint(ax + Math.cos(ha) * hubR, groundY + hubH, az + Math.sin(ha) * hubR, rectW, rectH);
          if (hb && ht) { hBase.push(hb); hTop.push(ht); }
        }
        if (hBase.length >= 8) {
          var hubBaseItem = { r: phaseShade.hubWallRgb[0], g: phaseShade.hubWallRgb[1], b: phaseShade.hubWallRgb[2] };
          ctx.save();
          for (var hi = 0; hi < hBase.length; hi++) {
            var hn = (hi + 1) % hBase.length;
            var hFacet = computePhaseIslandShades(hubBaseItem, phaseNum, hi, hBase.length, beatPulse, false);
            ctx.fillStyle = hFacet.facetColor;
            ctx.beginPath();
            ctx.moveTo(hBase[hi].x, hBase[hi].y);
            ctx.lineTo(hBase[hn].x, hBase[hn].y);
            ctx.lineTo(hTop[hn].x, hTop[hn].y);
            ctx.lineTo(hTop[hi].x, hTop[hi].y);
            ctx.closePath();
            ctx.fill();
          }
          ctx.beginPath();
          ctx.moveTo(hTop[0].x, hTop[0].y);
          for (var hj = 1; hj < hTop.length; hj++) ctx.lineTo(hTop[hj].x, hTop[hj].y);
          ctx.closePath();
          ctx.fillStyle = phaseShade.jewelPrimary;
          ctx.globalAlpha = 0.88 + 0.08 * beatPulse;
          ctx.fill();
          ctx.strokeStyle = phaseShade.rimPrimary;
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.restore();
        }
      })();

      [0.44, 0.90, 1.02].forEach(function (gr, gi) {
        ctx.save();
        ctx.beginPath();
        var started = false;
        for (var k = 0; k <= 32; k++) {
          var ka = (k / 32) * Math.PI * 2;
          var kp = v.projectWorldPoint(ax + Math.cos(ka) * r * gr, groundY + (gi === 2 ? 0.05 : 0.01), az + Math.sin(ka) * r * gr, rectW, rectH);
          if (!kp) continue;
          if (!started) { ctx.moveTo(kp.x, kp.y); started = true; } else ctx.lineTo(kp.x, kp.y);
        }
        ctx.closePath();
        ctx.strokeStyle = gi === 2 ? phaseShade.outerRingColor : phaseShade.grooveRingColor;
        ctx.lineWidth = gi === 2 ? (3.4 + beatPulse * 1.1) : 1.6;
        ctx.stroke();
        ctx.restore();
      });

      // 3) Multi-Height 3D Mandala Parkour Platforms & Phase 2 Tall Timed Cylinders with 10-Facet 3D Chiaroscuro Shading!
      var islandOrbitR = r * 0.68;
      var islandPadR = 0.58 * sproutScale;
      var nowPulse = performance.now() * 0.006;
      var islandsDraw = [];
      for (var ii = 0; ii < MANDALA_ARENA.petalCount; ii++) {
        var iAng = ((ii + 0.5) / MANDALA_ARENA.petalCount) * Math.PI * 2 + spinA;
        var ix = ax + Math.cos(iAng) * islandOrbitR;
        var iz = az + Math.sin(iAng) * islandOrbitR;
        var isTarget = s.mode === 'trail' && ii === s.targetPetalIdx;
        var palItem = mandalaPalette[ii] || mandalaPalette[0];
        var baseStepH = Number(palItem.stepHeightM) || (0.14 + (ii % 3) * 0.10);
        var padH = (isTarget ? (0.52 + 0.08 * Math.sin(nowPulse * 2.4)) : baseStepH) * sproutScale;
        var projBase = v.projectWorldPoint(ix, groundY, iz, rectW, rectH);
        var projTop = v.projectWorldPoint(ix, groundY + padH, iz, rectW, rectH);
        if (!projBase || !projTop) continue;
        islandsDraw.push({ idx: ii, ix: ix, iz: iz, padH: padH, isTarget: isTarget, projBase: projBase, projTop: projTop, pal: palItem });
      }
      // Sort back-to-front by screen Y so 3D islands overlap naturally
      islandsDraw.sort(function (a, b) { return a.projBase.y - b.projBase.y; });
      islandsDraw.forEach(function (isl) {
        var basePts = [], topPts = [];
        for (var seg = 0; seg < 10; seg++) {
          var sa = (seg / 10) * Math.PI * 2;
          var bp = v.projectWorldPoint(isl.ix + Math.cos(sa) * islandPadR, groundY, isl.iz + Math.sin(sa) * islandPadR, rectW, rectH);
          var tp = v.projectWorldPoint(isl.ix + Math.cos(sa) * islandPadR, groundY + isl.padH, isl.iz + Math.sin(sa) * islandPadR, rectW, rectH);
          if (bp && tp) { basePts.push(bp); topPts.push(tp); }
        }
        if (basePts.length < 6) return;
        ctx.save();
        // Ambient floor contact shadow/glow beneath each 3D cylinder
        ctx.beginPath();
        ctx.moveTo(basePts[0].x, basePts[0].y);
        for (var bsi = 1; bsi < basePts.length; bsi++) ctx.lineTo(basePts[bsi].x, basePts[bsi].y);
        ctx.closePath();
        ctx.strokeStyle = isl.isTarget ? 'rgba(254, 240, 138, 0.55)' : 'rgba(5, 10, 22, 0.52)';
        ctx.lineWidth = isl.isTarget ? 4.5 : 3.0;
        ctx.stroke();

        // Directional 3D chiaroscuro side extrusion facets (sunlit crest -> midtone -> deep velvet shadow)
        for (var si = 0; si < basePts.length; si++) {
          var sn = (si + 1) % basePts.length;
          var fShade = computePhaseIslandShades(isl.pal, phaseNum, si, basePts.length, beatPulse, isl.isTarget);
          ctx.fillStyle = fShade.facetColor;
          ctx.beginPath();
          ctx.moveTo(basePts[si].x, basePts[si].y);
          ctx.lineTo(basePts[sn].x, basePts[sn].y);
          ctx.lineTo(topPts[sn].x, topPts[sn].y);
          ctx.lineTo(topPts[si].x, topPts[si].y);
          ctx.closePath();
          ctx.fill();
        }
        // Phase-harmonized top island pad with subtle radial sheen
        var topShade = computePhaseIslandShades(isl.pal, phaseNum, 0, basePts.length, beatPulse, isl.isTarget);
        ctx.beginPath();
        ctx.moveTo(topPts[0].x, topPts[0].y);
        for (var ti = 1; ti < topPts.length; ti++) ctx.lineTo(topPts[ti].x, topPts[ti].y);
        ctx.closePath();
        var padRScreen = Math.max(10, Math.hypot(topPts[0].x - isl.projTop.x, topPts[0].y - isl.projTop.y));
        var topGrad = ctx.createRadialGradient(
          isl.projTop.x - padRScreen * 0.25,
          isl.projTop.y - padRScreen * 0.25,
          padRScreen * 0.08,
          isl.projTop.x,
          isl.projTop.y,
          padRScreen
        );
        topGrad.addColorStop(0, topShade.topHighlightColor);
        topGrad.addColorStop(1, topShade.topColor);
        ctx.fillStyle = topGrad;
        ctx.globalAlpha = isl.isTarget ? 0.98 : (0.86 + 0.06 * beatPulse);
        ctx.fill();
        ctx.strokeStyle = topShade.rimColor;
        ctx.lineWidth = isl.isTarget ? 3.5 : 1.75;
        ctx.stroke();
        ctx.restore();

        // In Island Jump mode, project a phase-colored vertical aurora beacon pillar on the target cylinder!
        if (isl.isTarget) {
          var beamTop = v.projectWorldPoint(isl.ix, groundY + isl.padH + 2.6, isl.iz, rectW, rectH);
          if (beamTop) {
            var grad = ctx.createLinearGradient(isl.projTop.x, isl.projTop.y, beamTop.x, beamTop.y);
            grad.addColorStop(0, phaseShade.beaconBaseStop);
            grad.addColorStop(0.45, phaseShade.beaconMidStop);
            grad.addColorStop(1, phaseShade.beaconTopStop);
            ctx.save();
            ctx.strokeStyle = grad;
            ctx.lineWidth = 22 + beatPulse * 4;
            ctx.beginPath();
            ctx.moveTo(isl.projTop.x, isl.projTop.y);
            ctx.lineTo(beamTop.x, beamTop.y);
            ctx.stroke();
            ctx.restore();
          }
          // Shrinking countdown ring on top of target island
          var ratio = Math.max(0.05, Math.min(1, s.targetTimeLeft / Math.max(0.5, s.targetTimeLimit)));
          ctx.save();
          ctx.strokeStyle = ratio < 0.3 ? '#f87171' : phaseShade.rimPrimary;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(isl.projTop.x, isl.projTop.y, 14 + ratio * 22, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      });

      // 4) Survival Mode: Glowing vinyl tonearm / sound-wave needle sweeping across the grooves with phase shades!
      if (s.mode === 'survival') {
        var wa = s.waveAngleRad;
        var wTip = v.projectWorldPoint(ax + Math.cos(wa) * r * 1.04, groundY + 0.14, az + Math.sin(wa) * r * 1.04, rectW, rectH);
        var wTrailA = wa - 0.36;
        var wTrail = v.projectWorldPoint(ax + Math.cos(wTrailA) * r * 1.02, groundY + 0.06, az + Math.sin(wTrailA) * r * 1.02, rectW, rectH);
        if (wTip) {
          var isSafeJump = (vert.jumpY || 0) >= MANDALA_ARENA.jumpClearM;
          if (wTrail) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(pCenter.x, pCenter.y);
            ctx.lineTo(wTrail.x, wTrail.y);
            ctx.lineTo(wTip.x, wTip.y);
            ctx.closePath();
            ctx.fillStyle = isSafeJump ? 'rgba(52, 211, 153, 0.35)' : phaseShade.grooveRingColor;
            ctx.fill();
            ctx.restore();
          }
          ctx.save();
          ctx.strokeStyle = isSafeJump ? phaseShade.waveSafeStroke : phaseShade.waveDangerStroke;
          ctx.lineWidth = 5;
          ctx.shadowColor = isSafeJump ? '#34d399' : phaseShade.waveDangerGlow;
          ctx.shadowBlur = 16;
          ctx.beginPath();
          ctx.moveTo(pCenter.x, pCenter.y);
          ctx.lineTo(wTip.x, wTip.y);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 4b) Sculpted 3D Isometric Sapo Cururu Profile on top of the 3D Mandala Steps (ZERO 2D emoji!) + First-Time Jump Tutorial Arrows & Countdown!
      var toadSurfaceY = groundY + currentStepHeightM;
      var toadBodyY = toadSurfaceY + (vert.jumpY || 0);
      var avPt = v.projectWorldPoint(pose.x, toadBodyY + 0.11, pose.z, rectW, rectH);
      var shPt = v.projectWorldPoint(pose.x, toadSurfaceY + 0.02, pose.z, rectW, rectH);
      if (shPt) {
        var shScale = Math.max(0.45, 1.0 - (vert.jumpY || 0) * 0.85);
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
        ctx.beginPath();
        ctx.ellipse(shPt.x, shPt.y, 18 * shScale, 10 * shScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (avPt) {
        // Friendly sculpted 3D-shaded Sapo Cururu in side-3/4 profile (olive-ochre body, folded hind leg, golden vocal sac & bright amber eye!)
        var jumpStretch = Math.min(1, (vert.jumpY || 0) * 2.2);
        ctx.save();
        ctx.translate(avPt.x, avPt.y);
        // Muscular hind leg (stretches downward when leaping!)
        ctx.fillStyle = '#5c4728';
        ctx.strokeStyle = '#291d0e';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(-9, 7 + jumpStretch * 7, 8, 5 + jumpStretch * 4, -0.45 + jumpStretch * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Rounded 3D-lit Cururu back & belly gradient
        var toadGrad = ctx.createRadialGradient(-2, -6, 3, 0, 0, 17);
        toadGrad.addColorStop(0, '#a38748');
        toadGrad.addColorStop(0.58, '#6e542e');
        toadGrad.addColorStop(1, '#3f2e17');
        ctx.fillStyle = toadGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 11.5, -0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Cream-gold throat / vocal sac
        ctx.fillStyle = '#ebd79c';
        ctx.beginPath();
        ctx.ellipse(9, 3, 6.5, 5.2, 0.2, 0, Math.PI * 2);
        ctx.fill();
        // Front foreleg
        ctx.strokeStyle = '#5c4728';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(6, 5);
        ctx.lineTo(9, 11 + jumpStretch * 4);
        ctx.stroke();
        // Iconic raised golden-amber Cururu eye + horizontal pupil + friendly smile!
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#291d0e';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(8.5, -7.2, 4.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#14110f';
        ctx.beginPath();
        ctx.ellipse(9.2, -7.2, 2.3, 1.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(10.2, -8.3, 1.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#291d0e';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(10.5, -1.2, 3.8, 0.15, 1.15);
        ctx.stroke();
        ctx.restore();

        // First-Time Visual Jump Tutorial: animated incoming wave arrows + exact beat countdown ("3..2..1.. PULE [Espaço]!")
        if (s.mode === 'survival' && (s.tutorialCuesLeft || 0) > 0 && s.phase === 'playing') {
          var playerAngNow = Math.atan2(pose.z - az, pose.x - ax);
          var angAhead = ((playerAngNow - s.waveAngleRad) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          var secToWave = angAhead / Math.max(0.4, s.waveSpeedRadPerSec);
          if (secToWave <= 2.4) {
            var cueLabel = secToWave <= 0.42
              ? (state.lang === 'pt' ? '⬆️ PULE AGORA! [Espaço]' : '⬆️ JUMP NOW! [Space]')
              : (state.lang === 'pt' ? ('⏱ Pule em ' + secToWave.toFixed(1) + 's') : ('⏱ Jump in ' + secToWave.toFixed(1) + 's'));
            var bounceY = Math.sin(performance.now() * 0.014) * 5;
            ctx.save();
            ctx.font = '800 13.5px system-ui, sans-serif';
            ctx.textAlign = 'center';
            var tw = ctx.measureText(cueLabel).width + 20;
            ctx.fillStyle = secToWave <= 0.42 ? 'rgba(16, 185, 129, 0.94)' : 'rgba(15, 23, 42, 0.90)';
            ctx.strokeStyle = secToWave <= 0.42 ? '#fef08a' : '#38bdf8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(avPt.x - tw * 0.5, avPt.y - 54 + bounceY, tw, 26, 999);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.fillText(cueLabel, avPt.x, avPt.y - 37 + bounceY);
            // Animated downward/upward pointer arrow right over Sapo Cururu
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.moveTo(avPt.x, avPt.y - 20 + bounceY);
            ctx.lineTo(avPt.x - 6, avPt.y - 27 + bounceY);
            ctx.lineTo(avPt.x + 6, avPt.y - 27 + bounceY);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
      }

      // 5) Shockwave ripples & floating score pops in 3D space
      for (var ri = mandala3dRipples.length - 1; ri >= 0; ri--) {
        var rp = mandala3dRipples[ri];
        rp.life -= dtSec;
        if (rp.life <= 0) { mandala3dRipples.splice(ri, 1); continue; }
        var rFrac = 1 - rp.life / rp.maxLife;
        var curR = rp.r + (rp.maxR - rp.r) * rFrac;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - rFrac);
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        var rStart = false;
        for (var rk = 0; rk <= 18; rk++) {
          var rka = (rk / 18) * Math.PI * 2;
          var rkp = v.projectWorldPoint(rp.x + Math.cos(rka) * curR, groundY + 0.08, rp.z + Math.sin(rka) * curR, rectW, rectH);
          if (!rkp) continue;
          if (!rStart) { ctx.moveTo(rkp.x, rkp.y); rStart = true; } else ctx.lineTo(rkp.x, rkp.y);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
      for (var pi = mandala3dPops.length - 1; pi >= 0; pi--) {
        var pop = mandala3dPops[pi];
        pop.life -= dtSec;
        pop.yOff += dtSec * 0.9;
        if (pop.life <= 0) { mandala3dPops.splice(pi, 1); continue; }
        var pp = v.projectWorldPoint(pop.x, groundY + pop.yOff, pop.z, rectW, rectH);
        if (!pp) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
        ctx.font = '800 20px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(pop.text, pp.x + 1, pp.y + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pp.x, pp.y);
        ctx.restore();
      }

      syncMandala3dHud();
    }

    function openMandalaModal() {
      // Zero modal trap! Redirects straight to the giant spinning Mandala portal in the Ateliê!
      gotoAtelieMandalaPortal();
    }

    // --- Yoga Stickman Instructor (8 curated poses from js/yoga-poses.js, strict SVG DOM!) ---
    var YOGA_FLOW = [
      { id: 'tadasana', en: 'Mountain Pose', pt: 'Postura da Montanha', sk: 'Tadasana', hz: 261.6,
        desc: { en: 'Stand tall, feet rooted like cedar trees, shoulders soft.', pt: 'Fique firme como um cedro, ombros soltos e peito aberto.' },
        j: { h: [100, 38], sh: [100, 62], hip: [100, 108], el: [92, 86], er: [108, 86], hl: [90, 114], hr: [110, 114], kl: [94, 138], kr: [106, 138], fl: [94, 168], fr: [106, 168] } },
      { id: 'urdhva-hastasana', en: 'Upward Salute', pt: 'Saudação ao Alto', sk: 'Urdhva Hastasana', hz: 293.7,
        desc: { en: 'Reach both arms toward the sky and inhale the forest air.', pt: 'Estique os braços para o céu e inspire o ar da mata.' },
        j: { h: [100, 42], sh: [100, 66], hip: [100, 112], el: [90, 38], er: [110, 38], hl: [94, 14], hr: [106, 14], kl: [95, 140], kr: [105, 140], fl: [95, 168], fr: [105, 168] } },
      { id: 'balasana', en: "Child's Pose", pt: 'Postura da Criança', sk: 'Balasana', hz: 329.6,
        desc: { en: 'Fold gently forward and rest like a peaceful seed.', pt: 'Dobre suavemente para frente e descanse como uma semente.' },
        j: { h: [130, 142], sh: [116, 140], hip: [72, 148], el: [138, 158], er: [138, 162], hl: [160, 166], hr: [158, 166], kl: [94, 166], kr: [98, 166], fl: [60, 166], fr: [64, 166] } },
      { id: 'adho-mukha-svanasana', en: 'Downward Dog', pt: 'Cachorro Olhando p/ Baixo', sk: 'Adho Mukha Svanasana', hz: 349.2,
        desc: { en: 'Maya’s favorite stretch! Hips high, heels grounding down.', pt: 'O alongamento favorito da Maya! Quadril alto e calcanhares firmes.' },
        j: { h: [122, 128], sh: [128, 116], hip: [96, 74], el: [144, 142], er: [142, 144], hl: [158, 168], hr: [156, 168], kl: [72, 122], kr: [76, 122], fl: [50, 168], fr: [56, 168] } },
      { id: 'virabhadrasana-ii', en: 'Warrior II', pt: 'Guerreiro II', sk: 'Virabhadrasana II', hz: 392.0,
        desc: { en: 'Strong wide legs, arms level like dragonflies over the pond.', pt: 'Pernas firmes, braços abertos como libélulas sobre o lago.' },
        j: { h: [100, 48], sh: [100, 72], hip: [100, 114], el: [68, 72], er: [132, 72], hl: [36, 72], hr: [164, 72], kl: [64, 128], kr: [128, 142], fl: [64, 168], fr: [152, 168] } },
      { id: 'navasana', en: 'Boat Pose', pt: 'Postura do Barco', sk: 'Navasana', hz: 440.0,
        desc: { en: 'Balance on your sit-bones like a wooden canoe on calm water.', pt: 'Equilibre-se como uma canoa de madeira em água calma.' },
        j: { h: [64, 96], sh: [78, 118], hip: [100, 156], el: [104, 116], er: [108, 118], hl: [134, 116], hr: [138, 118], kl: [130, 126], kr: [134, 128], fl: [156, 98], fr: [160, 102] } },
      { id: 'bakasana', en: 'Crow Pose', pt: 'Postura do Corvo', sk: 'Bakasana', hz: 493.9,
        desc: { en: 'Lift your feet gently with steady breath and bright curiosity.', pt: 'Eleve os pés devagar com respiração firme e equilíbrio.' },
        j: { h: [142, 92], sh: [120, 104], hip: [78, 86], el: [124, 134], er: [128, 134], hl: [124, 166], hr: [128, 166], kl: [106, 120], kr: [110, 122], fl: [72, 126], fr: [76, 128] } },
      { id: 'savasana', en: 'Corpse Pose', pt: 'Descanso Final', sk: 'Savasana', hz: 220.0,
        desc: { en: 'Listen to the birds of Paraíso and let every muscle soften.', pt: 'Ouça os passarinhos de Paraíso e relaxe cada músculo.' },
        j: { h: [42, 154], sh: [64, 160], hip: [112, 162], el: [86, 166], er: [88, 166], hl: [106, 166], hr: [108, 166], kl: [140, 164], kr: [144, 164], fl: [168, 162], fr: [170, 164] } }
    ];
    var yogaIdx = 0;
    var yogaTimer = null;

    function stopYogaTimer() {
      if (yogaTimer) {
        window.clearInterval(yogaTimer);
        yogaTimer = null;
      }
    }

    function openYogaModal() {
      openInWorldYoga('yoga');
    }

    function openYogaModalLegacy() {
      stopMandalaSpin();
      stopYogaTimer();
      openModal('yoga', true);
      modalCard.appendChild(makeModalHeader('🎒 ' + tr('menuTitle'), true));
      modalCard.appendChild(makeHubTabs('yoga'));
      modalCard.appendChild(el('p', { className: 'pg-welcome-copy' }, tr('yogaSubtitle')));

      var ns = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 200 185');
      svg.setAttribute('class', 'pg-yoga-svg');
      svg.setAttribute('role', 'img');

      var mat = document.createElementNS(ns, 'line');
      mat.setAttribute('x1', '20'); mat.setAttribute('y1', '172');
      mat.setAttribute('x2', '180'); mat.setAttribute('y2', '172');
      mat.setAttribute('stroke', '#14b8a6'); mat.setAttribute('stroke-width', '5');
      mat.setAttribute('stroke-linecap', 'round');
      svg.appendChild(mat);

      function mkBone(col, w) {
        var ln = document.createElementNS(ns, 'line');
        ln.setAttribute('stroke', col); ln.setAttribute('stroke-width', String(w));
        ln.setAttribute('stroke-linecap', 'round');
        svg.appendChild(ln);
        return ln;
      }
      var bones = {
        ll: mkBone('#94a3b8', 7), lr: mkBone('#f8fafc', 7),
        sl: mkBone('#94a3b8', 6), sr: mkBone('#f8fafc', 6),
        torso: mkBone('#f8fafc', 9),
        al: mkBone('#94a3b8', 6), ar: mkBone('#f8fafc', 6),
        fal: mkBone('#94a3b8', 5), far: mkBone('#f8fafc', 5)
      };
      var head = document.createElementNS(ns, 'circle');
      head.setAttribute('r', '10'); head.setAttribute('fill', '#f8fafc');
      svg.appendChild(head);

      var titleEl = el('h3', { className: 'pg-yoga-pose-title' }, '');
      var descEl = el('p', { className: 'pg-yoga-pose-desc', 'aria-live': 'polite' }, '');
      var breathEl = el('div', { className: 'pg-yoga-breath' }, tr('yogaBreathIn'));

      function setLine(ln, p0, p1) {
        ln.setAttribute('x1', String(p0[0])); ln.setAttribute('y1', String(p0[1]));
        ln.setAttribute('x2', String(p1[0])); ln.setAttribute('y2', String(p1[1]));
      }

      function renderPose(playChime) {
        var p = YOGA_FLOW[yogaIdx];
        var j = p.j;
        head.setAttribute('cx', String(j.h[0]));
        head.setAttribute('cy', String(j.h[1]));
        setLine(bones.torso, j.hip, j.sh);
        setLine(bones.al, j.sh, j.el); setLine(bones.fal, j.el, j.hl);
        setLine(bones.ar, j.sh, j.er); setLine(bones.far, j.er, j.hr);
        setLine(bones.ll, j.hip, j.kl); setLine(bones.sl, j.kl, j.fl);
        setLine(bones.lr, j.hip, j.kr); setLine(bones.sr, j.kr, j.fr);
        var nm = state.lang === 'pt' ? p.pt : p.en;
        titleEl.textContent = (yogaIdx + 1) + '/' + YOGA_FLOW.length + ' · ' + nm + ' (' + p.sk + ')';
        descEl.textContent = state.lang === 'pt' ? p.desc.pt : p.desc.en;
        svg.setAttribute('aria-label', nm);
        if (playChime && typeof toyAudio.playTone === 'function') {
          ensureSoundActiveForInstrument();
          toyAudio.playTone(p.hz, 0.9, 0.14, 'sine', 0);
        }
      }

      var stage = el('div', { className: 'pg-yoga-stage' });
      stage.appendChild(svg);
      var info = el('div', { className: 'pg-yoga-info' });
      info.appendChild(titleEl);
      info.appendChild(descEl);
      info.appendChild(breathEl);

      var btns = el('div', { className: 'pg-yoga-controls' });
      var prevB = el('button', { type: 'button', className: 'pg-secondary-btn' }, '← ' + tr('yogaPrev'));
      prevB.addEventListener('click', function () {
        yogaIdx = (yogaIdx + YOGA_FLOW.length - 1) % YOGA_FLOW.length;
        renderPose(true);
      });
      var autoB = el('button', { type: 'button', className: 'pg-primary-cta' }, '▶ ' + tr('yogaAutoPlay'));
      autoB.addEventListener('click', function () {
        if (yogaTimer) {
          stopYogaTimer();
          autoB.textContent = '▶ ' + tr('yogaAutoPlay');
          return;
        }
        autoB.textContent = '⏸ ' + tr('yogaStop');
        var breathIn = true;
        renderPose(true);
        yogaTimer = window.setInterval(function () {
          if (activeModal !== 'yoga') { stopYogaTimer(); return; }
          breathIn = !breathIn;
          breathEl.textContent = breathIn ? tr('yogaBreathIn') : tr('yogaBreathOut');
          if (breathIn) {
            yogaIdx = (yogaIdx + 1) % YOGA_FLOW.length;
            renderPose(true);
          }
        }, 3000);
      });
      var nextB = el('button', { type: 'button', className: 'pg-secondary-btn' }, tr('yogaNext') + ' →');
      nextB.addEventListener('click', function () {
        yogaIdx = (yogaIdx + 1) % YOGA_FLOW.length;
        renderPose(true);
      });
      var visitB = el('button', { type: 'button', className: 'pg-secondary-btn' }, '📍 ' + tr('yogaVisitBambu'));
      visitB.addEventListener('click', function () {
        stopYogaTimer();
        closeModal();
        var v = getViewer();
        if (v && typeof v.teleportWalkPreset === 'function') v.teleportWalkPreset('yoga-bambu');
      });
      btns.appendChild(prevB);
      btns.appendChild(autoB);
      btns.appendChild(nextB);
      btns.appendChild(visitB);
      info.appendChild(btns);
      stage.appendChild(info);
      modalCard.appendChild(stage);
      renderPose(false);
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

    function engageMaya(playBark, forcedSticker) {
      if (isOutsideCoreLot(getPlayerPose())) return;
      mayaEngaged = true;
      mayaAvatar.hidden = false;
      btnMoves.hidden = false;
      stairsIntroPill.hidden = true;
      syncStaticLabels();
      showMayaHint(playBark !== false, forcedSticker);
    }

    function releaseMaya() {
      mayaEngaged = false;
      stopMayaHeadRide();
      var v = getViewer();
      if (v && typeof v.triggerMayaAction === 'function') v.triggerMayaAction('auto');
      mayaBubble.hidden = true;
      btnMoves.hidden = true;
      worldArrowEl.hidden = true;
      if (activeWorldDockMode === 'motion' && motionTab === 'maya') {
        closeAllWorldDocks('');
      }
      syncStaticLabels();
    }

    function showMayaHint(playBark, forcedSticker) {
      if (isOutsideCoreLot(getPlayerPose())) return;
      if (!mayaEngaged) {
        mayaEngaged = true;
        btnMoves.hidden = false;
      }
      mayaAvatar.hidden = false;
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

      var freeBtn = el('button', { type: 'button', className: 'pg-btn-mini' },
        state.lang === 'pt' ? '🐾 Deixar livre' : '🐾 Let roam free');
      freeBtn.addEventListener('click', function () { releaseMaya(); });
      mayaActions.appendChild(freeBtn);

      if (mayaTimer) window.clearTimeout(mayaTimer);
      mayaTimer = window.setTimeout(function () { mayaBubble.hidden = true; }, 22000);
      announce(mayaMsg.textContent + (mayaDirPill.hidden ? '' : ' ' + mayaDirText.textContent));
    }

    function showShortMayaToast(msg) {
      mayaAvatar.hidden = !mayaEngaged;
      mayaNameEl.textContent = mayaEngaged ? tr('mayaTitle') : (state.lang === 'pt' ? '🌿 Paraíso' : '🌿 Paradise');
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
      if (activePoraoHatch && v && typeof v.togglePoraoHatch === 'function') {
        ensureSoundActiveForInstrument();
        v.togglePoraoHatch();
        updateProximityAndQuest();
        return true;
      }
      if (activeMosaic) {
        if (domeMysteryState && domeMysteryState.active) {
          var gRes = checkDomeMosaicGuess(domeMysteryState, activeMosaic.id);
          if (gRes.correct) {
            domeMysteryState = gRes.state;
            state = awardStars(state, gRes.allDone ? 5 : 2);
            persist();
            toyAudio.playFanfare();
            var vDom = getViewer();
            if (vDom && typeof vDom.setCustomRouteTarget === 'function') vDom.setCustomRouteTarget(null);
            if (gRes.allDone) {
              domeGameBar.hidden = true;
              showShortMayaToast(state.lang === 'pt'
                ? '🏆 Mistério do Domo completo! Você desvendou os 5 mosaicos! (+5 ★)'
                : '🏆 Dome Mystery complete! All 5 mosaics solved! (+5 ★)');
            } else {
              syncDomeGameBar();
              showShortMayaToast(activeMosaic.emoji + ' ' + (state.lang === 'pt'
                ? ('Acertou! (+2 ★) Próxima charada no topo!')
                : ('Correct! (+2 ★) Next riddle at the top!')));
            }
          } else {
            showShortMayaToast(activeMosaic.emoji + ' ' + (state.lang === 'pt'
              ? ('Essa é ' + activeMosaic.name.pt + ' — tente outra figura!')
              : ('That is ' + activeMosaic.name.en + ' — try another motif!')));
          }
          updateProximityAndQuest();
          return true;
        }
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

    function start(requestedStage, startOpts) {
      var opts = startOpts && typeof startOpts === 'object' ? startOpts : {};
      if (active) {
        if (requestedStage) applyStageJump(requestedStage);
        return;
      }
      active = true;
      mayaEngaged = false;
      outfitDrawerOpen = false;
      mayaBubble.hidden = true;
      btnMoves.hidden = true;
      worldArrowEl.hidden = true;
      if (!unifiedMode || opts.isolatedFullscreen) {
        document.body.classList.add('is-game-mode');
        panelEl.classList.add('is-game-mode');
      }
      root.hidden = getViewMode() === 'satellite';
      startWorldOverlayLoop();
      if (toggleBtn) toggleBtn.setAttribute('aria-pressed', 'true');
      var urlStage = String(requestedStage || config.initialStage || '');
      if (!urlStage) {
        try { urlStage = new URLSearchParams(window.location.search).get('stage') || ''; } catch (_) {}
      }
      var hasExplicitUrlTarget = false;
      try {
        var qsBoot = new URLSearchParams(window.location.search);
        hasExplicitUrlTarget = Boolean(qsBoot.get('start') || qsBoot.get('x') || qsBoot.get('wx') || qsBoot.get('kayak') || qsBoot.get('portal') || qsBoot.get('plant') || qsBoot.get('bio'));
      } catch (_) {}
      var shouldSeatOnStairs = !urlStage && !hasExplicitUrlTarget && opts.seatOnStairs !== false && getViewMode() === 'walk';
      if (getViewMode() === 'walk') {
        enterWalkMode({ skipDefaultFocus: true });
      }
      onCompanionCrittersChange(true);
      onCustomSeedsChange(state.customSeeds || []);
      onTileDomeStageChange(state.tileDomeRoofStage || 0);
      sessionStartMs = Date.now();
      lastClockTickMs = sessionStartMs;
      autoClockBaseMs = 0;
      lastAutoPhase = isSunsetHour(getSunHour(), getSunsetHour()) ? 'sunset' : (isNightHour(getSunHour()) ? 'night' : 'day');
      lastHeartbeatSec = 0;
      sunsetAutoPrompted = false;
      // Default /lote/ always starts as the boy (explorer) in 3rd-person seated on the stairs facing Casa A-Frame!
      if (!urlStage) {
        state = Object.assign({}, state, { creatureId: 'explorer', thirdPerson: true });
        persist();
      }
      var vStart = getViewer();
      if (vStart && typeof vStart.setThirdPersonMode === 'function') vStart.setThirdPersonMode(Boolean(state.thirdPerson));
      if (vStart && typeof vStart.setExplorerOutfit === 'function') vStart.setExplorerOutfit(getExplorerOutfit(state.explorerOutfit).id);
      trackEvent('game_start', { lang: state.lang, returning: Boolean(state.seenWelcome) });
      applyCreature(state.creatureId || 'explorer', false);
      if (shouldSeatOnStairs && vStart && typeof vStart.seatExplorerOnFrontStairs === 'function') {
        vStart.seatExplorerOnFrontStairs();
        stairsIntroPill.hidden = false;
      }
      if (pollTimer) window.clearInterval(pollTimer);
      pollTimer = window.setInterval(function () {
        updateProximityAndQuest();
        if (state.chillBgmLotEnabled && !mandala3dActive && (state.chillBgmStylePref || 'auto') === 'auto') {
          var autoTarget = resolveChillBgmStyle('auto', { sunHour: getSunHour(), sunsetHour: getSunsetHour() });
          if (toyAudio.getChillBgmStyle() !== autoTarget.id) {
            syncChillBgmPlayback();
          }
        }
      }, 280);
      syncChillBgmPlayback();
      syncStaticLabels();
      var stageAllowed = STAGE_LINKS.some(function (x) { return x.id === urlStage; }) || urlStage === 'mandala-islands' || urlStage === 'front-stairs-kid';
      if (urlStage && stageAllowed) {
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
      } else if (!unifiedMode) {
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
      closeFeedbackDrawer();
      closeMandala3dArena();
      closeWaimiriLabyrinthPanel();
      toyAudio.stopChillBgm();
      stopBreatheLoop();
      stopDanceLoop();
      activeDanceId = '';
      if (yogaAutoTimer) { window.clearInterval(yogaAutoTimer); yogaAutoTimer = null; }
      activeWorldDockMode = '';
      yogaDock.hidden = true;
      motionDock.hidden = true;
      drumDock.hidden = true;
      blindsDock.hidden = true;
      yogaSheetOverlay.hidden = true;
      worldArrowEl.hidden = true;
      catcherReticle.hidden = true;
      if (pollTimer) { window.clearInterval(pollTimer); pollTimer = 0; }
      if (mayaTimer) { window.clearTimeout(mayaTimer); mayaTimer = 0; }
      mayaBubble.hidden = true;
      mayaEars.hidden = true;
      rideBanner.hidden = true;
      rideArrivedAnnounced = false;
      discoverPrompt.hidden = true;
      root.hidden = true;
      document.body.classList.remove('is-game-mode');
      panelEl.classList.remove('is-game-mode');
      if (toggleBtn) toggleBtn.setAttribute('aria-pressed', 'false');
      var viewer = getViewer();
      if (viewer && typeof viewer.setCreatureProfile === 'function') viewer.setCreatureProfile(null);
      if (viewer && typeof viewer.setSuppressedHudTargetId === 'function') viewer.setSuppressedHudTargetId('');
      if (viewer && typeof viewer.clearOpticsTargetLock === 'function') viewer.clearOpticsTargetLock();
      if (viewer && typeof viewer.setDanceMode === 'function') viewer.setDanceMode('', false);
      if (viewer && typeof viewer.setMirrorYogaPose === 'function') viewer.setMirrorYogaPose(null, { active: false });
      onCompanionCrittersChange(false);
      exitWalkMode();
      announce(tr('gameExitedStatus'));
    }

    function toggle() {
      if (active) stop();
      else start();
    }

    btnExit.addEventListener('click', stop);
    btnMandala3d.addEventListener('click', function () {
      if (mandala3dActive) closeMandala3dArena(false);
      else gotoAtelieMandalaPortal();
    });
    btnMenu.addEventListener('click', function () {
      if (activeModal === 'album' || activeModal === 'guide' || activeModal === 'photos' || activeModal === 'help' || activeModal === 'biofact' || activeModal === 'plant' || activeModal === 'build-tab' || activeModal === 'timeline' || activeModal === 'drum' || activeModal === 'mandalas' || activeModal === 'yoga') {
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
      syncChillBgmPlayback();
      if (mandala3dActive) syncMandala3dHud();
      syncStaticLabels();
    });
    btnLang.addEventListener('click', toggleLanguage);
    function performJump() {
      var v = getViewer();
      if (!v || typeof v.jump !== 'function') return;
      // Jumping [Space] near the Waimiri Atroari Jamaxi Backpack in the Instruments & Talk Crachás corner leaps INSIDE the backpack portal!
      if (!mandala3dActive && !labyrinthOpen && !activeModal && !buildOpen && typeof v.getHouseJamaxiBackpackWorldPos === 'function') {
        var jbJump = v.getHouseJamaxiBackpackWorldPos();
        if (jbJump && jbJump.onSameFloor && jbJump.distM <= 2.65 && (jbJump.lookDot > 0.30 || !labyrinthWallDock.hidden)) {
          v.jump();
          toyAudio.playJump(getCreature(state.creatureId).soundPitch * 1.22);
          if (!jamaxiJumpPortalTimer) {
            jamaxiJumpPortalTimer = window.setTimeout(function () {
              jamaxiJumpPortalTimer = 0;
              if (!labyrinthOpen && !mandala3dActive) {
                openWaimiriLabyrinthPanel((labyrinthState && labyrinthState.level) || 1);
              }
            }, 175);
          }
          return;
        }
      }
      var before = (typeof v.getTraversalState === 'function') ? v.getTraversalState() : null;
      if (v.jump()) {
        var after = (typeof v.getTraversalState === 'function') ? v.getTraversalState() : null;
        var basePitch = getCreature(state.creatureId).soundPitch;
        if (after && after.gliding && (!before || !before.gliding)) {
          toyAudio.playJump(basePitch * 1.48);
        } else {
          toyAudio.playJump(basePitch);
        }
      }
    }

    window.addEventListener('paraiso:traversal-state', function (ev) {
      if (!active) return;
      var trSt = ev && ev.detail;
      if (!trSt) return;
      var cCur = getCreature(state.creatureId);
      if (!cCur || cCur.id !== 'explorer') return;
      var isPt = state.lang === 'pt';
      var paceNow = trSt.gliding
        ? (isPt ? 'Planando' : 'Gliding')
        : (trSt.mode === 'fall'
          ? (isPt ? 'No ar' : 'Airborne')
          : (trSt.sprinting ? (isPt ? 'Corrida!' : 'Running!') : cCur.paceLabel[state.lang]));
      senseText.textContent = tr('senseFormat', {
        emoji: trSt.gliding ? '🪂' : (trSt.sprinting ? '🏃' : cCur.emoji),
        name: cCur.name[state.lang],
        height: cCur.heightLabel[state.lang],
        pace: paceNow
      });
      if (!mandala3dActive) {
        if (trSt.gliding) {
          jumpLabel.textContent = isPt ? 'Fechar Capa' : 'Fold Cape';
        } else if (trSt.airborne && trSt.glideEnergy > 0.12) {
          jumpLabel.textContent = isPt ? 'Planar!' : 'Glide!';
        } else {
          jumpLabel.textContent = tr('jumpBtn');
        }
        btnJump.setAttribute('aria-label', jumpLabel.textContent + ' (Space)');
      }
    });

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
    btnMaya.addEventListener('click', function () { engageMaya(true); });
    btnMoves.addEventListener('click', function () { toggleMotionDock(); });
    window.addEventListener('paraiso:porao-hatch-toggle', function () {
      if (active) updateProximityAndQuest();
    });
    stairsIntroHelpBtn.addEventListener('click', function () { openShortcutsIntroModal(); });
    modalBackdrop.addEventListener('click', function (ev) {
      if (ev.target === modalBackdrop) closeModal();
    });

    // Capture-phase keyboard shortcuts while Paradise Explorer (or 3D Ateliê Playground) is active
    document.addEventListener('keydown', function (ev) {
      if (!active && !playgroundPeekActive) return;
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (ev.key === 'Escape') {
        // Esc only dismisses open popups/menus — never exits fullscreen or the game!
        ev.preventDefault();
        ev.stopPropagation();
        if (activeModal) closeModal();
        else if (feedbackDrawerOpen) closeFeedbackDrawer();
        else if (buildOpen) closeBuildPanel();
        else if (labyrinthOpen) closeWaimiriLabyrinthPanel();
        else if (mandala3dActive) closeMandala3dArena();
        else if (activeWorldDockMode || !mandalaPortalDock.hidden || !labyrinthWallDock.hidden) closeAllWorldDocks('');
        else if (opticsMode) { opticsMode = ''; syncOpticsUi(); }
        return;
      }
      if (labyrinthOpen) {
        var lk = String(ev.key || '').toLowerCase();
        if (lk === 'c' || lk === 'v') {
          ev.preventDefault(); ev.stopPropagation();
          cycleJamaxiCamMode();
          return;
        }
        if (lk === 'r') {
          ev.preventDefault(); ev.stopPropagation();
          loadWaimiriLabyrinthLevel((labyrinthState && labyrinthState.level) || 1, true);
          return;
        }
        if ((ev.key === 'Enter' || ev.key === ' ') && labyrinthState && labyrinthState.won) {
          ev.preventDefault(); ev.stopPropagation();
          var nextWinLv = labyrinthState.level < 3 ? (labyrinthState.level + 1) : 1;
          loadWaimiriLabyrinthLevel(nextWinLv, true);
          return;
        }
        if (ev.key === ' ' || lk === 'h') {
          ev.preventDefault(); ev.stopPropagation();
          if (!ev.repeat) toggleJamaxiHoverMode();
          return;
        }
        if (lk === 'm') {
          ev.preventDefault(); ev.stopPropagation();
          if (!ev.repeat) toggleLabMapExpanded();
          return;
        }
        // Cancel any queued mini-map path when manual WASD/Arrows are pressed, and let WebGL drive the 3D Ant directly!
        if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown' || ev.key === 'ArrowLeft' || ev.key === 'ArrowRight' ||
            lk === 'w' || lk === 'a' || lk === 's' || lk === 'd') {
          labAutoQueue = [];
          return;
        }
        if (/^[1-3]$/.test(ev.key)) {
          ev.preventDefault(); ev.stopPropagation();
          loadWaimiriLabyrinthLevel(Number(ev.key), true);
          return;
        }
        // Absorb any other outer lot hotkeys (M, F, B, P, etc.) while inside the Jamaxi Backpack Realm!
        if (lk && lk.length === 1 && !ev.metaKey && !ev.ctrlKey) {
          ev.preventDefault(); ev.stopPropagation();
        }
        return;
      }
      if (activeWorldDockMode === 'drum' && /^[1-4]$/.test(ev.key)) {
        ev.preventDefault();
        ev.stopPropagation();
        handleDrumTongueHit(Number(ev.key) - 1);
        return;
      }
      if (activeWorldDockMode === 'motion' && motionTab === 'maya' && /^[1-5]$/.test(ev.key) && MotionLib) {
        ev.preventDefault();
        ev.stopPropagation();
        var trickItem = MotionLib.MAYA_ACTIONS[Number(ev.key) - 1];
        if (trickItem) triggerMayaTrickUi(trickItem.id);
        return;
      }
      var peekLower = String(ev.key || '').toLowerCase();
      if (!mandala3dActive && (!mandalaPortalDock.hidden || mandalaHdOpen)) {
        if (peekLower === 'r') {
          ev.preventDefault(); ev.stopPropagation();
          spinWallMandala();
          return;
        }
        if (peekLower === 'h') {
          ev.preventDefault(); ev.stopPropagation();
          toggleMandalaHdPanel();
          return;
        }
      }
      if (!active) return;
      if (activeModal) {
        var mk = String(ev.key || '').toLowerCase();
        if ((ev.key === '?' || (ev.shiftKey && ev.key === '/')) && activeModal === 'shortcuts') {
          ev.preventDefault();
          ev.stopPropagation();
          closeModal();
          return;
        }
        if (mk === 'e' &&
          (activeModal === 'reveal' || activeModal === 'biofact' || activeModal === 'sunset')) {
          ev.preventDefault();
          ev.stopPropagation();
          closeModal();
        } else if (mk === 'b') {
          ev.preventDefault();
          ev.stopPropagation();
          showShortMayaToast(state.lang === 'pt' ? 'Aperte [E] para fechar os detalhes antes do binóculo.' : 'Press [E] to close details before binoculars.');
        }
        return;
      }

      var lower = String(ev.key || '').toLowerCase();
      if (mandala3dActive && mandala3dState && mandala3dState.phase === 'gameover') {
        if (lower === 'r' || ev.key === ' ') {
          ev.preventDefault(); ev.stopPropagation();
          openMandala3dArena('survival', true, true);
          return;
        }
      }
      if (ev.key === '?' || (ev.shiftKey && ev.key === '/')) {
        ev.preventDefault(); ev.stopPropagation();
        openShortcutsIntroModal();
        return;
      }
      if (lower === 'f') {
        if (mandala3dActive || isOutsideCoreLot(getPlayerPose())) return;
        ev.preventDefault(); ev.stopPropagation();
        engageMaya(true);
      } else if (lower === 'x') {
        if (mandala3dActive) return;
        ev.preventDefault(); ev.stopPropagation();
        toggleMotionDock();
      } else if (lower === 'b') {
        ev.preventDefault(); ev.stopPropagation();
        toggleOptics();
      } else if (lower === 'l' && opticsMode) {
        ev.preventDefault(); ev.stopPropagation();
        toggleOpticsLock();
      } else if (lower === 'p' && opticsMode) {
        ev.preventDefault(); ev.stopPropagation();
        captureObservationPhoto();
      } else if (lower === 'g' && activePerchCandidate && !mandala3dActive) {
        ev.preventDefault(); ev.stopPropagation();
        performPerchAndAdmire();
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
        var vwCam = getViewer();
        if (ev.shiftKey || (vwCam && vwCam.getMode && vwCam.getMode() === 'isometric')) {
          toggleDioramaView();
        } else {
          toggleThirdPerson();
        }
      } else if (lower === 'n') {
        ev.preventDefault(); ev.stopPropagation();
        if (opticsMode) setOpticsLight('nightvision');
        else toggleDayNight();
      } else if (lower === 'o') {
        ev.preventDefault(); ev.stopPropagation();
        toggleThirdPerson();
      } else if (ev.key === ' ') {
        ev.preventDefault(); ev.stopPropagation();
        var curC = getCreature(state.creatureId);
        if (curC.canFly) setVertHold(1);
        else if (!ev.repeat) performJump();
      } else if (ev.key === 'Shift') {
        var curCs = getCreature(state.creatureId);
        if (curCs.canFly || curCs.canClimb) setVertHold(-1);
      } else if (lower === 'r') {
        if (!mandala3dActive) {
          var vSpinNow = getViewer();
          var pNow = vSpinNow && typeof vSpinNow.getAtelieMandalaPortalWorldPos === 'function' ? vSpinNow.getAtelieMandalaPortalWorldPos() : null;
          if (!mandalaPortalDock.hidden || mandalaHdOpen || (pNow && pNow.distM <= 5.5)) {
            ev.preventDefault(); ev.stopPropagation();
            spinWallMandala();
          }
        }
      } else if (lower === 'h') {
        if (opticsMode) {
          ev.preventDefault(); ev.stopPropagation();
          setOpticsLight('torch');
        } else if (!mandala3dActive) {
          var vHdNow = getViewer();
          var pHd = vHdNow && typeof vHdNow.getAtelieMandalaPortalWorldPos === 'function' ? vHdNow.getAtelieMandalaPortalWorldPos() : null;
          if (!mandalaPortalDock.hidden || mandalaHdOpen || (pHd && pHd.distM <= 5.5)) {
            ev.preventDefault(); ev.stopPropagation();
            toggleMandalaHdPanel();
          } else if (state.creatureId === 'explorer') {
            ev.preventDefault(); ev.stopPropagation();
            toggleHeadlamp();
          }
        }
      } else if (lower === 'e') {
        if (!mandala3dActive && !labyrinthOpen && !labyrinthWallDock.hidden) {
          ev.preventDefault(); ev.stopPropagation();
          openWaimiriLabyrinthPanel((labyrinthState && labyrinthState.level) || 1);
          return;
        }
        if (!mandala3dActive && !mandalaPortalDock.hidden) {
          ev.preventDefault(); ev.stopPropagation();
          openMandala3dArena('survival', true);
          return;
        }
        if (!mayaBubble.hidden) {
          ev.preventDefault(); ev.stopPropagation();
          mayaBubble.hidden = true;
          updateProximityAndQuest();
          return;
        }
        var vNow = getViewer();
        var ridingNow = vNow && typeof vNow.getMayaRideState === 'function' && vNow.getMayaRideState().active;
        if (ridingNow || currentNearby || activeBerry || activeMosaic || activeFlower || activePoraoHatch || lastActiveBioGuide) {
          ev.preventDefault(); ev.stopPropagation();
          collectNearby();
        }
      }
    }, true);

    document.addEventListener('keyup', function (ev) {
      if (labyrinthOpen) {
        var uk = String(ev.key || '').toLowerCase();
        if ((ev.key === 'ArrowUp' || uk === 'w') && labHeldDir.dr === -1) labHeldDir = { dr: 0, dc: 0, nextStepAtMs: 0 };
        if ((ev.key === 'ArrowDown' || uk === 's') && labHeldDir.dr === 1) labHeldDir = { dr: 0, dc: 0, nextStepAtMs: 0 };
        if ((ev.key === 'ArrowLeft' || uk === 'a') && labHeldDir.dc === -1) labHeldDir = { dr: 0, dc: 0, nextStepAtMs: 0 };
        if ((ev.key === 'ArrowRight' || uk === 'd') && labHeldDir.dc === 1) labHeldDir = { dr: 0, dc: 0, nextStepAtMs: 0 };
      }
      if (!active) return;
      if (ev.key === ' ' || ev.key === 'Shift') setVertHold(0);
    }, true);

    if (toggleBtn) toggleBtn.addEventListener('click', toggle);

    return {
      start: start,
      stop: stop,
      toggle: toggle,
      openExperiencesModal: openExperiencesModal,
      openShortcutsModal: openShortcutsIntroModal,
      toggleOptics: toggleOptics,
      toggleHeadlamp: toggleHeadlamp,
      setOpticsLight: setOpticsLight,
      engageMaya: engageMaya,
      releaseMaya: releaseMaya,
      isMayaEngaged: function () { return mayaEngaged; },
      setExperienceMode: function (id) { applyExperienceMode(id, true); },
      syncViewMode: function (mode) {
        if (!active) return;
        root.hidden = (mode === 'satellite');
        syncStaticLabels();
      },
      morphTo: function (id) { applyCreature(id, false); },
      openFeedbackRecorder: openFeedbackRecorder,
      gotoHouseJamaxiCorner: gotoHouseJamaxiCorner,
      openWaimiriLabyrinth: openWaimiriLabyrinthPanel,
      closeWaimiriLabyrinth: closeWaimiriLabyrinthPanel,
      getFeedbackCount: function () { return feedbackEntries.length; },
      handleHazardRespawn: handleHazardRespawn,
      handleStarPuzzleEvent: handleStarPuzzleEvent,
      startDomeMosaicMystery: startDomeMosaicMystery,
      startStarPuzzleGame: startStarPuzzleGame,
      getSessionHelpState: function () { return { byZone: Object.assign({}, sessionHelp.byZone), consecutiveFails: sessionHelp.consecutiveFails, mutedZones: Object.assign({}, sessionHelp.mutedZones) }; },
      toggleLotChillBgm: function (forceFlag) {
        var nextLot = typeof forceFlag === 'boolean' ? forceFlag : !state.chillBgmLotEnabled;
        state = Object.assign({}, state, {
          soundEnabled: nextLot ? true : state.soundEnabled,
          chillBgmLotEnabled: nextLot
        });
        toyAudio.setEnabled(state.soundEnabled);
        persist();
        syncChillBgmPlayback();
        if (mandala3dActive) syncMandala3dHud();
        return toyAudio.isChillBgmPlaying();
      },
      setChillBgmStylePref: function (pref) {
        var clean = (pref === 'bossa-sol' || pref === 'mpb-esquina' || pref === 'samba-astral') ? pref : 'auto';
        state = Object.assign({}, state, { chillBgmStylePref: clean });
        persist();
        syncChillBgmPlayback();
        if (mandala3dActive) syncMandala3dHud();
        return clean;
      },
      getChillBgmState: function () {
        return {
          playing: toyAudio.isChillBgmPlaying(),
          lotEnabled: Boolean(state.chillBgmLotEnabled),
          arenaEnabled: state.chillBgmArenaEnabled !== false,
          stylePref: state.chillBgmStylePref || 'auto',
          activeStyle: toyAudio.getChillBgmStyle()
        };
      },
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
    EXPLORER_OUTFITS: EXPLORER_OUTFITS,
    EXPERIENCE_MODES: EXPERIENCE_MODES,
    getExperienceMode: getExperienceMode,
    setExperienceModeState: setExperienceModeState,
    getExplorerOutfit: getExplorerOutfit,
    setExplorerOutfitState: setExplorerOutfitState,
    SEED_TYPES: SEED_TYPES,
    TILE_DOME_STAGES: TILE_DOME_STAGES,
    SUNSET_PHOTO_URL: SUNSET_PHOTO_URL,
    SUNSET_ALTITUDE_M: SUNSET_ALTITUDE_M,
    SUNSET_FLYERS: SUNSET_FLYERS,
    getSceneHelpForPose: getSceneHelpForPose,
    DOME_MOSAIC_RIDDLES: DOME_MOSAIC_RIDDLES,
    createDomeMosaicGameState: createDomeMosaicGameState,
    checkDomeMosaicGuess: checkDomeMosaicGuess,
    AUTO_DAY_MS: AUTO_DAY_MS,
    AUTO_SUNSET_MS: AUTO_SUNSET_MS,
    GAME_MINUTES_PER_10_SEC: GAME_MINUTES_PER_10_SEC,
    HOURS_PER_REAL_SEC: HOURS_PER_REAL_SEC,
    STAGE_LINKS: STAGE_LINKS,
    ACHIEVEMENTS: ACHIEVEMENTS,
    MANDALA_GALLERY: MANDALA_GALLERY,
    MANDALA_ARENA: MANDALA_ARENA,
    MPB_8BIT_STYLES: MPB_8BIT_STYLES,
    MANDALA_PHASE_SHADES: MANDALA_PHASE_SHADES,
    getMandalaPhaseShade: getMandalaPhaseShade,
    resolveChillBgmStyle: resolveChillBgmStyle,
    computePhaseIslandShades: computePhaseIslandShades,
    WAIMIRI_LABYRINTH_LEVELS: WAIMIRI_LABYRINTH_LEVELS,
    buildWaimiriLabyrinthLevel: buildWaimiriLabyrinthLevel,
    findLabyrinthShortestPath: findLabyrinthShortestPath,
    createWaimiriLabyrinthState: createWaimiriLabyrinthState,
    stepWaimiriLabyrinthMove: stepWaimiriLabyrinthMove,
    normalizeAngleDiff: normalizeAngleDiff,
    petalIndexFromAngle: petalIndexFromAngle,
    buildFallbackMandalaPalette: buildFallbackMandalaPalette,
    createMandalaChallengeState: createMandalaChallengeState,
    stepMandalaChallenge: stepMandalaChallenge,
    createDrumMemoryState: createDrumMemoryState,
    advanceDrumMemoryInput: advanceDrumMemoryInput,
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
    recordMayaTrick: recordMayaTrick,
    recordMirroredPose: recordMirroredPose,
    recordDanceTried: recordDanceTried,
    resetProgress: resetProgress,
    createToyAudio: createToyAudio,
    mount: mount
  };
});
