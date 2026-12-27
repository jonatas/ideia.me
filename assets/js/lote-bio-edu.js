/*
 * lote-bio-edu.js — Bilingual (EN/PT) Biodiversity Field Guide & Learning Engine
 * for Paradise Explorer (ideia.me/lote).
 *
 * Grounded 100% in real species recorded in _data/lote.csv: ecological roles,
 * insect superpowers, curiosities, kindness/garden tips, and 1-tap mini-quizzes.
 * Zero dependencies. Compatible with browser (window.LoteBioEdu) and Node.js tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.LoteBioEdu = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ECO_ROLES = {
    pollinator: {
      id: 'pollinator',
      emoji: '🐝',
      color: '#f59e0b',
      label: { en: 'Pollinator', pt: 'Polinizador' },
      summary: {
        en: 'Moves golden pollen from flower to flower so fruits and seeds can grow!',
        pt: 'Leva o pólen dourado de flor em flor para que frutas e sementes nasçam!'
      }
    },
    guardian: {
      id: 'guardian',
      emoji: '🛡️',
      color: '#10b981',
      label: { en: 'Garden Guardian', pt: 'Guardião da Horta' },
      summary: {
        en: 'Keeps leaf-eating pests balanced naturally — zero poison needed!',
        pt: 'Mantém pragas da horta equilibradas naturalmente — sem precisar de veneno!'
      }
    },
    recycler: {
      id: 'recycler',
      emoji: '🍄',
      color: '#a855f7',
      label: { en: 'Forest Recycler', pt: 'Reciclador da Mata' },
      summary: {
        en: 'Turns fallen branches, leaves, and bark into rich dark forest soil!',
        pt: 'Transforma galhos secos, folhas e cascas em terra escura e fértil!'
      }
    },
    planter: {
      id: 'planter',
      emoji: '🌱',
      color: '#22c55e',
      label: { en: 'Seed Planter', pt: 'Plantador de Sementes' },
      summary: {
        en: 'Eats sweet fruit and drops seeds across the land to grow new trees!',
        pt: 'Come frutas doces e espalha sementes pela terra para nascerem novas árvores!'
      }
    },
    architect: {
      id: 'architect',
      emoji: '🐜',
      color: '#f97316',
      label: { en: 'Soil Architect', pt: 'Arquiteto do Solo' },
      summary: {
        en: 'Digs tiny air tunnels for roots and builds living shelters for wildlife!',
        pt: 'Escava túneis de ar para as raízes e cria abrigos vivos para a fauna!'
      }
    },
    indicator: {
      id: 'indicator',
      emoji: '✨',
      color: '#38bdf8',
      label: { en: 'Forest Sign', pt: 'Termômetro da Mata' },
      summary: {
        en: 'Only lives where water, soil, and Atlantic Forest trees are clean and healthy!',
        pt: 'Só vive onde água, solo e Mata Atlântica estão limpos e saudáveis!'
      }
    }
  };

  var ROLE_ORDER = ['pollinator', 'guardian', 'recycler', 'planter', 'architect', 'indicator'];

  var CREATURE_ROLES = {
    ghost: {
      role: 'indicator',
      tip: {
        en: 'Float quietly like morning mist to notice who visits the garden.',
        pt: 'Flutue calminho como neblina da manhã para observar quem visita o jardim.'
      }
    },
    maya: {
      role: 'guardian',
      tip: {
        en: 'Maya greets friends and guards the yard without disturbing wild creatures.',
        pt: 'Maya cumpre a ronda e protege o quintal sem assustar os bichos silvestres.'
      }
    },
    explorer: {
      role: 'planter',
      tip: {
        en: 'Every curious kid can learn, observe gently, and help the forest grow!',
        pt: 'Toda criança curiosa pode observar com carinho, aprender e ajudar a floresta a crescer!'
      }
    },
    ant: {
      role: 'architect',
      tip: {
        en: 'Ants aerate the soil under the kale so rainwater reaches every root!',
        pt: 'Formigas abrem túneis sob as couves para a chuva chegar em cada raiz!'
      }
    },
    caterpillar: {
      role: 'indicator',
      tip: {
        en: 'Every butterfly begins life as a caterpillar — sharing a leaf grows future pollinators!',
        pt: 'Toda borboleta começa como lagarta — dividir uma folha gera futuros polinizadores!'
      }
    },
    bee: {
      role: 'pollinator',
      tip: {
        en: 'Bees vibrate their wing muscles to shake loose golden pollen (buzz pollination!).',
        pt: 'Abelhas vibram os músculos das asas para soltar pólen (polinização por vibração!).'
      }
    },
    butterfly: {
      role: 'pollinator',
      tip: {
        en: 'Butterflies taste sweet nectar with tiny sensors on their feet!',
        pt: 'Borboletas sentem o doce do néctar usando sensores minúsculos nos pés!'
      }
    },
    toad: {
      role: 'guardian',
      tip: {
        en: 'At night, cururu toads quietly eat slugs and beetles so the garden stays healthy.',
        pt: 'À noite, sapos-cururu comem lesmas e besouros deixando a horta saudável.'
      }
    },
    toucan: {
      role: 'planter',
      tip: {
        en: 'Toucans swallow whole palm fruits and plant the clean seeds far away!',
        pt: 'Tucanos engolem frutos de palmeira inteiros e plantam as sementes longe!'
      }
    }
  };

  // 24 real species recorded in _data/lote.csv (exact IDs & coordinates)
  var BIO_GUIDE = [
    {
      csvId: 'mamangava-xylocopa',
      role: 'pollinator',
      emoji: '🐝',
      x: 86.5,
      z: 16.0,
      name: { en: 'Golden Carpenter Bee', pt: 'Mamangava-Dourada' },
      scientific: 'Xylocopa sp.',
      superpower: {
        en: 'Buzz-pollinator! Big furry body shakes passionflowers to unlock hidden pollen.',
        pt: 'Polinização por vibração! O corpo peludão sacode a flor do maracujá e solta o pólen.'
      },
      curiosity: {
        en: 'Males are golden-fuzzy and cannot even sting — they just patrol sunny flowers!',
        pt: 'Os machos são dourados, fofinhos e nem têm ferrão — só patrulham flores ao sol!'
      },
      gardenTip: {
        en: 'Leave dry dead branches nearby: solitary bees carve cozy wooden nurseries inside.',
        pt: 'Deixe galhos secos por perto: abelhas solitárias escavam ninhos aconchegantes neles.'
      }
    },
    {
      csvId: 'borboleta-estaladeira',
      role: 'indicator',
      emoji: '🦋',
      x: 95.5,
      z: 22.0,
      name: { en: 'Cracker Butterfly', pt: 'Borboleta-Estaladeira' },
      scientific: 'Hamadryas sp.',
      superpower: {
        en: 'Makes crisp clicking snaps in mid-air with its wings to say “this trunk is mine!”',
        pt: 'Faz estalos secos no ar com as asas para avisar “este tronco é meu!”'
      },
      curiosity: {
        en: 'It rests head-down on tree bark where its speckled wings vanish like camouflage!',
        pt: 'Ela pousa de cabeça para baixo nos troncos onde as asas somem como camuflagem!'
      },
      gardenTip: {
        en: 'Listen near the east veranda on sunny afternoons — you can hear the gentle clicks.',
        pt: 'Ouça perto da varanda leste nas tardes de sol — dá para escutar os estalinhos!'
      }
    },
    {
      csvId: 'borboleta-prateada-maracuja',
      role: 'pollinator',
      emoji: '🦋',
      x: 99.4,
      z: 21.5,
      name: { en: 'Silver Passionfruit Butterfly', pt: 'Borboleta-Prateada-do-Maracujá' },
      scientific: 'Dione moneta',
      superpower: {
        en: 'Flashing metallic silver mirrors under its wings dazzle hungry birds mid-flight.',
        pt: 'Espelhos prateados brilhantes sob as asas ofuscam pássaros famintos no voo.'
      },
      curiosity: {
        en: 'Its caterpillar eats bitter passionfruit leaves, borrowing their taste as armor!',
        pt: 'A lagarta come folhas amargas de maracujá e usa esse gosto como armadura!'
      },
      gardenTip: {
        en: 'Plant extra passion vines: sharing a few leaves brings shimmering butterflies.',
        pt: 'Plante um pé extra de maracujá: dividir algumas folhas traz borboletas prateadas.'
      }
    },
    {
      csvId: 'borboleta-oitenta-diaethria',
      role: 'indicator',
      emoji: '🦋',
      x: 98.6,
      z: 17.8,
      name: { en: 'Eighty-Eight Butterfly (88)', pt: 'Borboleta-Oitenta (88)' },
      scientific: 'Diaethria clymena',
      superpower: {
        en: 'Wears bold black-and-white “88” calligraphy and a bright crimson edge under its wings!',
        pt: 'Desenha um “88” preto-e-branco perfeito com borda carmim debaixo das asas!'
      },
      curiosity: {
        en: 'Instead of only flower nectar, it sips sweet juices from fallen ripe orchard fruits and damp stones!',
        pt: 'Além de flores, ela bebe o suco docinho de frutas maduras caídas e sais nas pedras úmidas!'
      },
      gardenTip: {
        en: 'Leave a few overripe fruits under orchard trees — 88 butterflies love fruit banquets!',
        pt: 'Deixe algumas frutas bem maduras sob o pomar — a borboleta-88 adora esse banquete!'
      }
    },
    {
      csvId: 'lacraia-dagua-corydalus',
      role: 'indicator',
      emoji: '🪽',
      x: 95.8,
      z: 13.6,
      name: { en: 'Winged Dobsonfly', pt: 'Lacraia-d’Água Alada' },
      scientific: 'Corydalus sp.',
      superpower: {
        en: 'Living pure-water badge! Its aquatic larva breathes only in clean, oxygen-rich running streams.',
        pt: 'Selo vivo de água pura! Sua larva aquática só respira em águas limpas e cheias de oxigênio.'
      },
      curiosity: {
        en: 'Despite its fierce jaws, the winged adult barely eats and lives peacefully near water for just days.',
        pt: 'Apesar das mandíbulas fortes, o adulto alado quase não come e vive em paz perto d’água.'
      },
      gardenTip: {
        en: 'Keep pond and stream edges free of soap or runoff so clean-water insects thrive.',
        pt: 'Mantenha margens do lago e riacho livres de sabão ou produtos químicos.'
      }
    },
    {
      csvId: 'besouro-serra-pau-oncideres',
      role: 'recycler',
      emoji: '🪲',
      x: 82.6,
      z: 23.4,
      name: { en: 'Twig-Girdler Longhorn Beetle', pt: 'Besouro Serra-Pau Pintado' },
      scientific: 'Oncideres sp.',
      superpower: {
        en: 'Nature’s tree pruner! Neatly rings small dry twigs so sunlight reaches the inner orchard.',
        pt: 'Podador natural da mata! Faz uma poda circular limpa em galhinhos para abrir luz na copa.'
      },
      curiosity: {
        en: 'Its sweeping antennae are longer than its speckled bark-camouflaged body!',
        pt: 'Suas antenas curvas são mais compridas que o corpo pintadinho cor de casca!'
      },
      gardenTip: {
        en: 'Keep pruned twigs mulching the orchard floor for a season before composting.',
        pt: 'Observe os galhinhos podados: eles renovam a copa das árvores nativas como o ingá.'
      }
    },
    {
      csvId: 'besouro-coelosis-biloba',
      role: 'recycler',
      emoji: '🪲',
      x: 90.6,
      z: 29.8,
      name: { en: 'Two-Lobed Horned Scarab', pt: 'Escaravelho-Bicorne Castanho' },
      scientific: 'Coelosis biloba',
      superpower: {
        en: 'Compost champion! Turns decaying wood and humus into deep, airy forest soil.',
        pt: 'Campeão do húmus! Transforma madeira velha em terra fofa e fértil para as raízes.'
      },
      curiosity: {
        en: 'Males wear a curved head horn and twin shoulder crests like a tiny medieval knight!',
        pt: 'O macho tem um chifre curvo e duas pontas no escudo como um mini cavaleiro medieval!'
      },
      gardenTip: {
        en: 'Dim outdoor lights late at night so nocturnal scarabs don’t get dizzy on the patio.',
        pt: 'Reduza luzes externas tarde da noite para os escaravelhos não ficarem desorientados.'
      }
    },
    {
      csvId: 'mariposa-cauda-andorinha-sematura',
      role: 'indicator',
      emoji: '🌙',
      x: 94.6,
      z: 25.2,
      name: { en: 'Swallowtail Moon Moth', pt: 'Mariposa-Cauda-de-Andorinha' },
      scientific: 'Sematura lunus',
      superpower: {
        en: 'Decoy tail-eyes! Twin spoon-shaped tails wear fake eyespots to trick hungry predators.',
        pt: 'Caudas com olhos falsos! Duas pontas em colher enganam predadores longe da cabeça.'
      },
      curiosity: {
        en: 'Though shaped like a daytime swallowtail butterfly, it is an Atlantic Forest night moth!',
        pt: 'Parece borboleta diurna de cauda longa, mas é uma mariposa noturna da Mata Atlântica!'
      },
      gardenTip: {
        en: 'Admire its cream-striped wings quietly on wooden walls without touching the powdery scales.',
        pt: 'Admire as listras creme na parede de madeira sem tocar no pozinho delicado das asas.'
      }
    },
    {
      csvId: 'mariposa-arlequim-idalus',
      role: 'pollinator',
      emoji: '🌙',
      x: 89.2,
      z: 25.8,
      name: { en: 'Tricolor Harlequin Moth', pt: 'Mariposa-Arlequim-Tricolor' },
      scientific: 'Idalus sp.',
      superpower: {
        en: 'Snow-white fur, crimson collar, and golden bands warn bats: “I taste bitter — don’t bite!”',
        pt: 'Pelagem branca, colar vermelho e faixas douradas avisam: “tenho gosto amargo!”'
      },
      curiosity: {
        en: 'Some tiger moths even click ultrasonic signals back at bats in the dark!',
        pt: 'Muitas mariposas-tigre até emitem estalinhos ultrassônicos no escuro para confundir morcegos!'
      },
      gardenTip: {
        en: 'Night-blooming native shrubs feed colourful nocturnal moths while the orchard sleeps.',
        pt: 'Flores noturnas alimentam essas mariposas coloridas enquanto o pomar dorme.'
      }
    },
    {
      csvId: 'mariposa-casca-rendada-geometridae',
      role: 'indicator',
      emoji: '🌙',
      x: 92.4,
      z: 29.4,
      name: { en: 'Scalloped Bark Moth', pt: 'Mariposa-Casca-Rendada' },
      scientific: 'Iridopsis sp.',
      superpower: {
        en: 'Invisible bark cloak! Presses scalloped wings flat against timber so shadows disappear.',
        pt: 'Capa invisível de casca! Cola as asas recortadas na madeira para não fazer sombra.'
      },
      curiosity: {
        en: 'Its caterpillars walk by looping like tiny measuring tapes — called “inchworms”!',
        pt: 'Suas lagartas caminham medindo palmos como uma fitinha métrica viva!'
      },
      gardenTip: {
        en: 'Look closely at stained wooden walls in the morning before opening doors or shutters.',
        pt: 'Olhe de pertinho as paredes de madeira pela manhã antes de abrir portas e janelas.'
      }
    },
    {
      csvId: 'mariposa-cinza-crista-lasiocampidae',
      role: 'indicator',
      emoji: '🌙',
      x: 93.6,
      z: 21.2,
      name: { en: 'Crested Ash-Grey Moth', pt: 'Mariposa-Cinza-de-Crista' },
      scientific: 'Euglyphis sp.',
      superpower: {
        en: 'Cozy fur coat! Thick velvety scales keep its flight muscles warm on cool misty nights.',
        pt: 'Casaco de veludo! Escamas felpudas mantêm o corpo quentinho nas noites de neblina.'
      },
      curiosity: {
        en: 'Rests with wings folded like a little A-frame cabin roof and feathery antennae tucked in!',
        pt: 'Descansa com as asas dobradas igual ao telhadinho A-Frame e antenas guardadas!'
      },
      gardenTip: {
        en: 'Native forest trees around the lot shelter soft silk cocoons through winter.',
        pt: 'Árvores nativas na borda do lote abrigam seus casulos macios de seda.'
      }
    },
    {
      csvId: 'tesourinha-predadora-doru',
      role: 'guardian',
      emoji: '🛡️',
      x: 88.8,
      z: 22.4,
      name: { en: 'Striped Predatory Earwig', pt: 'Tesourinha-Predadora Listrada' },
      scientific: 'Doru luteipes',
      superpower: {
        en: 'Top garden ally! Patrols leaves at night eating aphids and pest eggs — no pesticides needed.',
        pt: 'Super aliada da horta! Patrulha folhas à noite comendo pulgões e ovos de lagartas-praga.'
      },
      curiosity: {
        en: 'Caring insect mom: mother earwigs guard and clean their tiny eggs like a hen!',
        pt: 'Mãezona do mundo dos insetos: a fêmea cuida e limpa seus ovinhos com todo carinho!'
      },
      gardenTip: {
        en: 'Never fear its tail pincers — it is harmless to people and protects corn, kale, and fruit trees!',
        pt: 'Não tenha medo da pincinha — ela é inofensiva para nós e protege milho, couve e pomar!'
      }
    },
    {
      csvId: 'lagarta-do-limoeiro',
      role: 'indicator',
      emoji: '🐛',
      x: 81.7,
      z: 19.2,
      name: { en: 'Lemon Tree Caterpillar', pt: 'Lagarta-do-Limoeiro' },
      scientific: 'Heraclides thoas',
      superpower: {
        en: 'Master disguise! Looks like a bird dropping and pops out bright scent-horns if poked.',
        pt: 'Mestre do disfarce! Imita cocô de passarinho e mostra chifrinhos de cheiro se assustada.'
      },
      curiosity: {
        en: 'Those orange “horns” (osmeterium) smell like sour citrus — totally harmless to kids!',
        pt: 'Os “chifrinhos” laranja (osmetério) cheiram a limão forte — totalmente inofensivos!'
      },
      gardenTip: {
        en: 'If you spot one on a lemon sprout, watch quietly: soon it becomes a giant swallowtail!',
        pt: 'Se vir uma no limoeiro, observe sem machucar: logo vira borboleta cauda-de-andorinha!'
      }
    },
    {
      csvId: 'mariposa-espelho-rothschildia',
      role: 'indicator',
      emoji: '🌙',
      x: 64.9,
      z: 14.0,
      name: { en: 'Giant Mirror Moth', pt: 'Mariposa-Espelho Gigante' },
      scientific: 'Rothschildia jacobaeae',
      superpower: {
        en: 'Four see-through glass “windows” in its wings plus fake snake heads on the wingtips!',
        pt: 'Quatro “janelas” transparentes nas asas e pontas que parecem cabeças de cobra!'
      },
      curiosity: {
        en: 'As an adult moth, it doesn’t even have a mouth — it lives purely on caterpillar energy.',
        pt: 'Quando adulta, nem tem boca — vive só da energia guardada na fase de lagarta!'
      },
      gardenTip: {
        en: 'Turn off outdoor lights late at night so moths don’t waste their precious energy.',
        pt: 'Apague luzes externas tarde da noite para as mariposas não gastarem energia à toa.'
      }
    },
    {
      csvId: 'mariposa-onca-pantherodes',
      role: 'indicator',
      emoji: '🐆',
      x: 91.2,
      z: 16.1,
      name: { en: 'Jaguar Moth', pt: 'Mariposa-Onça-Amarela' },
      scientific: 'Pantherodes pardalaria',
      superpower: {
        en: 'Bright golden wings painted like jaguar spots warn birds it tastes bad!',
        pt: 'Asas douradas pintadas como onça-pintada avisam os pássaros de seu gosto ruim!'
      },
      curiosity: {
        en: 'Finding this moth is like a golden trophy proving the Atlantic Forest is healthy.',
        pt: 'Encontrar esta mariposa é um troféu provando que a Mata Atlântica está saudável.'
      },
      gardenTip: {
        en: 'Keep native shrubs along the fence to shelter daytime sleeping moths.',
        pt: 'Mantenha arbustos nativos na cerca para abrigar mariposas que dormem de dia.'
      }
    },
    {
      csvId: 'mariposa-folha-seca-domo',
      role: 'indicator',
      emoji: '🍂',
      x: 97.2,
      z: 18.8,
      name: { en: 'Dry-Leaf Moth', pt: 'Mariposa-Folha-Seca' },
      scientific: 'Oxytenis / Automeris sp.',
      superpower: {
        en: 'Complete invisibility! Even has fake leaf veins and dark mildew spots on its wings.',
        pt: 'Invisibilidade total! Tem até nervuras e manchinhas falsas de folha seca nas asas.'
      },
      curiosity: {
        en: 'If touched gently, some Automeris moths flash big owl-eyes hidden underneath!',
        pt: 'Se assustada, mostra enormes “olhos de coruja” escondidos sob as asas!'
      },
      gardenTip: {
        en: 'Look twice at “fallen leaves” on the Dome wall — one might blink and fly away!',
        pt: 'Olhe duas vezes para “folhas secas” no Domo — uma delas pode levantar voo!'
      }
    },
    {
      csvId: 'louva-a-deus',
      role: 'guardian',
      emoji: '🙏',
      x: 94.0,
      z: 18.0,
      name: { en: 'Green Praying Mantis', pt: 'Louva-a-Deus Verde' },
      scientific: 'Stagmomantis / Mantodea',
      superpower: {
        en: 'The ONLY insect that can rotate its head 180° to look right over its own shoulder!',
        pt: 'O ÚNICO inseto que gira a cabeça em 180° para olhar por cima do próprio ombro!'
      },
      curiosity: {
        en: 'It has a single ear located right on the middle of its chest to detect bat sonar.',
        pt: 'Ele tem um único ouvido bem no meio do peito para escutar o sonar de morcegos!'
      },
      gardenTip: {
        en: 'Zero sprays! One mantis quietly balances dozens of garden pests every week.',
        pt: 'Zero veneno! Um louva-a-deus equilibra dezenas de insetos da horta por semana.'
      }
    },
    {
      csvId: 'bicho-pau',
      role: 'recycler',
      emoji: '🌿',
      x: 67.0,
      z: 18.3,
      name: { en: 'Stick Insect', pt: 'Bicho-Pau' },
      scientific: 'Phasmatodea',
      superpower: {
        en: 'Rocks gently back and forth like a real twig trembling in the breeze!',
        pt: 'Balança devagarinho para frente e para trás como um galho no vento!'
      },
      curiosity: {
        en: 'Some stick insects can even regrow a missing leg when they shed their skin.',
        pt: 'Alguns bichos-pau conseguem fazer uma perna perdida crescer de novo na muda!'
      },
      gardenTip: {
        en: 'Watch without pulling — gentle handling keeps their delicate twig legs safe.',
        pt: 'Observe sem puxar — carinho e calma protegem as perninhas finas de graveto.'
      }
    },
    {
      csvId: 'besouro-estalador',
      role: 'recycler',
      emoji: '🪲',
      x: 67.8,
      z: 4.6,
      name: { en: 'Click Beetle (Salta-Martim)', pt: 'Besouro-Estalador (Salta-Martim)' },
      scientific: 'Chalcolepidius sp.',
      superpower: {
        en: 'If flipped on its back, it snaps a built-in chest hinge and catapults into the air!',
        pt: 'Se cair de costas, dispara uma trava no peito e pula alto dando mortal com estalo!'
      },
      curiosity: {
        en: 'That flip-jump happens in milliseconds with an audible “CLICK!” you can hear.',
        pt: 'O pulo acontece em milissegundos fazendo um “CLIQUE!” bem audível!'
      },
      gardenTip: {
        en: 'Their larvae live inside old wood, helping break logs back into fertile soil.',
        pt: 'Suas larvas vivem em madeira velha, ajudando a virar adubo para a mata.'
      }
    },
    {
      csvId: 'besouro-rinoceronte',
      role: 'recycler',
      emoji: '🦏',
      x: 88.0,
      z: 26.0,
      name: { en: 'Horned Rhinoceros Beetle', pt: 'Besouro-de-Chifre' },
      scientific: 'Strategus / Scarabaeidae',
      superpower: {
        en: 'One of the strongest creatures on Earth — can lift up to 850 times its own weight!',
        pt: 'Um dos seres mais fortes da Terra — levanta até 850 vezes o próprio peso!'
      },
      curiosity: {
        en: 'Those epic horns are just for wrestling rivals — totally harmless to people.',
        pt: 'Os chifres servem só para disputas entre machos — são mansos com pessoas!'
      },
      gardenTip: {
        en: 'Compost piles are nurseries for giant beetles that enrich your veggie beds.',
        pt: 'Composteiras abrigam larvas que transformam restos em terra riquíssima.'
      }
    },
    {
      csvId: 'donzelinha-argia',
      role: 'guardian',
      emoji: '💠',
      x: 98.8,
      z: 12.6,
      name: { en: 'Blue Damselfly', pt: 'Donzelinha-Azul' },
      scientific: 'Argia sp.',
      superpower: {
        en: 'Tiny neon helicopter! Catches mosquitoes in mid-air near the Stone Pond.',
        pt: 'Mini helicóptero azul! Caça pernilongos em pleno voo perto do Lago de Pedra.'
      },
      curiosity: {
        en: 'Unlike dragonflies, damselflies fold their lacy wings neatly over their back to rest.',
        pt: 'Diferente das libélulas, a donzelinha fecha as asinhas sobre as costas ao pousar.'
      },
      gardenTip: {
        en: 'Clean pond water without chemicals lets baby damselflies grow up eating larvae.',
        pt: 'Água limpa no lago sem químicos cria filhotes que controlam mosquitos.'
      }
    },
    {
      csvId: 'aranha-de-prata-stabilimentum',
      role: 'guardian',
      emoji: '🕸️',
      x: 100.1,
      z: 19.9,
      name: { en: 'Silver Garden Spider', pt: 'Aranha-de-Prata' },
      scientific: 'Argiope argentata',
      superpower: {
        en: 'Weaves an X-shaped bright zigzag ribbon so birds see the web and don’t crash through it!',
        pt: 'Tece um ziguezague brilhante em “X” para os pássaros verem e não quebrarem a teia!'
      },
      curiosity: {
        en: 'She keeps two legs together on each side so she looks like a giant silver X!',
        pt: 'Ela junta as pernas em pares formando um enorme “X” prateado no centro da teia!'
      },
      gardenTip: {
        en: 'Walk around webs on the path — she quietly catches flies and garden pests all day.',
        pt: 'Desvie das teias com cuidado — ela captura moscas e pragas o dia inteiro.'
      }
    },
    {
      csvId: 'aranha-fio-de-ouro',
      role: 'guardian',
      emoji: '✨',
      x: 78.5,
      z: 22.0,
      name: { en: 'Golden Silk Orb-Weaver', pt: 'Aranha-do-Fio-de-Ouro' },
      scientific: 'Trichonephila clavipes',
      superpower: {
        en: 'Spins real glistening yellow-gold silk stronger than steel of the same thickness!',
        pt: 'Fia seda dourada verdadeira, mais resistente que o aço na mesma espessura!'
      },
      curiosity: {
        en: 'Look at its leg tufts — they look like fuzzy black leg-warmers from the 80s.',
        pt: 'Repare nos tufinhos das pernas — parecem polainas peludas de bailarina!'
      },
      gardenTip: {
        en: 'Morning dew turns golden orb webs into shimmering rainbow necklaces.',
        pt: 'O orvalho da manhã transforma a teia dourada num colar brilhante de arco-íris.'
      }
    },
    {
      csvId: 'mosca-verde-ornidia',
      role: 'pollinator',
      emoji: '💚',
      x: 86.0,
      z: 15.0,
      name: { en: 'Metallic Green Hoverfly', pt: 'Mosca-Verde-Metálica' },
      scientific: 'Ornidia obesa',
      superpower: {
        en: 'Hovers like a hummingbird and pollinates flowers while pretending to be a shiny bee!',
        pt: 'Paira parada no ar como beija-flor e poliniza flores imitando uma abelha metálica!'
      },
      curiosity: {
        en: 'Emerald jewel armor with zero sting — it just loves nectar from white blossoms.',
        pt: 'Armadura de esmeralda sem ferrão — ama néctar de flores brancas do pomar!'
      },
      gardenTip: {
        en: 'Not every buzzing fly is bad: hoverflies are VIP helpers for fruit trees!',
        pt: 'Nem toda mosca atrapalha: sirfídeos são polinizadores VIP das frutíferas!'
      }
    },
    {
      csvId: 'besouro-tartaruga-dourado',
      role: 'indicator',
      emoji: '🪙',
      x: 87.2,
      z: 16.4,
      name: { en: 'Golden Tortoise Beetle', pt: 'Besouro-Tartaruga-Dourado' },
      scientific: 'Hemisphaerota sp.',
      superpower: {
        en: 'Carries a see-through golden glass shell and pulls its feet in just like a tiny turtle!',
        pt: 'Usa um casco dourado translúcido e encolhe as patas igual a uma mini tartaruga!'
      },
      curiosity: {
        en: 'Some tortoise beetles shift color from gleaming gold to bright orange when startled!',
        pt: 'Alguns mudam de cor do dourado espelhado para laranja quando se assustam!'
      },
      gardenTip: {
        en: 'Check sweet-potato and morning-glory leaves gently — you might spot a living jewel.',
        pt: 'Olhe folhas de batata-doce com cuidado — você pode achar uma joia viva!'
      }
    },
    {
      csvId: 'besouro-mergulhador-hydaticus',
      role: 'guardian',
      emoji: '🤿',
      x: 98.4,
      z: 11.2,
      name: { en: 'Striped Diving Beetle', pt: 'Besouro-Mergulhador' },
      scientific: 'Hydaticus sp.',
      superpower: {
        en: 'Packs a shiny silver air bubble under its wing-covers like a mini scuba tank!',
        pt: 'Carrega uma bolha de ar prateada sob as asas como um mini cilindro de mergulho!'
      },
      curiosity: {
        en: 'Its back legs are shaped like hairy oars to paddle smoothly under the pond surface.',
        pt: 'As pernas de trás parecem remos peludinhos para nadar rápido no lago.'
      },
      gardenTip: {
        en: 'Ponds with native water plants shelter diving beetles that eat mosquito larvae.',
        pt: 'Lagos com plantas aquáticas abrigam besouros que devoram larvas de mosquito.'
      }
    },
    {
      csvId: 'esperanca-verde',
      role: 'indicator',
      emoji: '🦗',
      x: 94.8,
      z: 20.5,
      name: { en: 'Green Katydid', pt: 'Esperança-Verde' },
      scientific: 'Scudderia / Tettigoniidae',
      superpower: {
        en: 'Sings night lullabies by rubbing its wings together — and HEARS with ears on its knees!',
        pt: 'Canta à noite esfregando as asas — e OUVE com ouvidos nos joelhos da frente!'
      },
      curiosity: {
        en: 'Its antennae are longer than its whole body, feeling leaf shapes in total darkness.',
        pt: 'As antenas são maiores que o corpo inteiro para tatear folhas no escuro.'
      },
      gardenTip: {
        en: 'Listen at 9 PM on the veranda: katydids are part of Paraíso’s real night orchestra!',
        pt: 'Ouça às 21h na varanda: esperanças fazem parte da orquestra noturna real de Paraíso!'
      }
    },
    {
      csvId: 'aranha-caranguejeira-vitalius',
      role: 'architect',
      emoji: '🕷️',
      x: 96.5,
      z: 43.4,
      name: { en: 'Atlantic Tarantula', pt: 'Caranguejeira-da-Mata' },
      scientific: 'Vitalius sp.',
      superpower: {
        en: 'Shy night burrower that keeps big beetles, roaches, and scorpions in check!',
        pt: 'Escavadora noturna tímida que controla besouros grandes, baratas e escorpiões!'
      },
      curiosity: {
        en: 'She feels footsteps through tiny hairs on her legs long before she ever sees them.',
        pt: 'Ela sente vibrações pelos pelinhos das pernas muito antes de enxergar alguém.'
      },
      gardenTip: {
        en: 'Admire from a respectful distance — tarantulas prefer hiding over bothering humans.',
        pt: 'Admire de longe com respeito — caranguejeiras preferem se esconder de pessoas.'
      }
    },
    {
      csvId: 'fungo-veu-de-noiva',
      role: 'recycler',
      emoji: '👰',
      x: 70.4,
      z: 1.5,
      name: { en: 'Veiled Lady Mushroom', pt: 'Cogumelo Véu-de-Noiva' },
      scientific: 'Phallus indusiatus',
      superpower: {
        en: 'Unfolds a delicate glowing lace skirt overnight to invite insects to spread its spores!',
        pt: 'Abre uma saia de renda delicada de madrugada para insetos espalharem seus esporos!'
      },
      curiosity: {
        en: 'It grows from a spongy “witch’s egg” in rich forest mulch and lasts just one morning!',
        pt: 'Nasce de um “ovo” esponjoso na mata úmida e dura só uma manhã inteirinha!'
      },
      gardenTip: {
        en: 'Never rake away all forest mulch — mushrooms are nature’s secret soil factories.',
        pt: 'Deixe folhas secas sob as árvores: cogumelos são as fábricas de adubo da mata!'
      }
    },
    {
      csvId: 'fungo-orelha-pau-vermelha',
      role: 'recycler',
      emoji: '🍄',
      x: 99.2,
      z: 17.0,
      name: { en: 'Red Bracket Fungus', pt: 'Orelha-de-Pau-Vermelha' },
      scientific: 'Pycnoporus sanguineus',
      superpower: {
        en: 'Bright sunset-orange shelf fungus that recycles tough dead wood back into soil.',
        pt: 'Cogumelo laranja-vivo que recicla madeira seca dura de volta em solo fértil.'
      },
      curiosity: {
        en: 'Its brilliant color comes from natural pigments that resist sun and tropical rain!',
        pt: 'Sua cor vibrante vem de pigmentos naturais que aguentam sol e chuva forte!'
      },
      gardenTip: {
        en: 'Seeing shelf fungi on old logs means the forest recycling team is hard at work.',
        pt: 'Ver orelha-de-pau em troncos velhos mostra a equipe de reciclagem trabalhando!'
      }
    },
    {
      csvId: 'fauna-sapo-cururu-calcada',
      role: 'guardian',
      emoji: '🐸',
      x: 87.3,
      z: 29.0,
      name: { en: 'Cururu Toad', pt: 'Sapo-Cururu' },
      scientific: 'Rhinella icterica',
      superpower: {
        en: 'Night patrol champion that snaps up slugs, beetles, and ants along the stone path.',
        pt: 'Campeão da ronda noturna que caça lesmas, besouros e formigas nas pedras.'
      },
      curiosity: {
        en: 'Toads blink to help push big bites down their throat using the roof of their mouth!',
        pt: 'Sapos piscam os olhos para ajudar a empurrar a comida pela garganta!'
      },
      gardenTip: {
        en: 'A small damp rock hideout invites helpful toads to protect your veggies all year.',
        pt: 'Uma pedrinha sombreada e úmida convida sapos amigos para cuidar da horta.'
      }
    },
    {
      csvId: 'fauna-tucano-bico-verde',
      role: 'planter',
      emoji: '🦜',
      x: 85.1,
      z: 10.5,
      name: { en: 'Green-Billed Toucan', pt: 'Tucano-de-Bico-Verde' },
      scientific: 'Ramphastos dicolorus',
      superpower: {
        en: 'Flying forest gardener! Spreads whole palm and fruit seeds to plant new trees.',
        pt: 'Jardineiro voador! Espalha sementes de palmeira e frutas plantando novas árvores.'
      },
      curiosity: {
        en: 'Even though its bill looks huge, it’s hollow like honeycomb and super lightweight!',
        pt: 'Apesar de gigante, o bico é oco como favo de mel e super levinho!'
      },
      gardenTip: {
        en: 'Native trees like Juçara, Pitanga, and Jabuticaba keep toucans visiting every season.',
        pt: 'Nativas como Juçara, Pitanga e Jabuticaba mantêm os tucanos visitando o pomar.'
      }
    },
    {
      csvId: 'fauna-azulao-jovem-muda',
      role: 'guardian',
      emoji: '🐦',
      x: 82.7,
      z: 31.8,
      name: { en: 'Ultramarine Grosbeak', pt: 'Azulão' },
      scientific: 'Cyanoloxia brissonii',
      superpower: {
        en: 'Sings flute-like dawn songs while balancing caterpillars, seeds, and orchard bugs.',
        pt: 'Canta melodias de flauta ao amanhecer enquanto equilibra insetos e sementes.'
      },
      curiosity: {
        en: 'Young males start brownish like females before gradually turning dazzling royal blue!',
        pt: 'Machos jovens começam marrons antes de ganharem a linda plumagem azul-cobalto!'
      },
      gardenTip: {
        en: 'Quiet corners with berry bushes give songbirds safe spots to rest and sing.',
        pt: 'Cantos tranquilos com arbustos frutíferos dão segurança para aves cantoras.'
      }
    }
  ];

  // 1-tap mini curiosity quizzes inside every Card Reveal modal (+2 bonus stars!)
  var CARD_QUIZZES = {
    maya: {
      q: {
        en: 'How does Maya help the wild animals of Paraíso?',
        pt: 'Como a Maya ajuda os animais silvestres de Paraíso?'
      },
      options: [
        { en: 'Patrols peacefully & guards', pt: 'Patrulha em paz e cuida do quintal' },
        { en: 'Plants seeds with wings', pt: 'Planta sementes voando' },
        { en: 'Builds spider webs', pt: 'Tece teias de aranha' }
      ],
      answerIdx: 0,
      explain: {
        en: 'Yes! Maya keeps watch calmly while leaving frogs, birds, and bugs safe.',
        pt: 'Isso aí! Maya cuida do terreno com calma deixando sapos, aves e insetos seguros.'
      }
    },
    'giant-kale': {
      q: {
        en: 'Why does kale grow so happily inside the Geodesic Dome?',
        pt: 'Por que a couve cresce tão feliz dentro do Domo Geodésico?'
      },
      options: [
        { en: 'It is shielded from frost & heavy rain', pt: 'Fica protegida de geadas e chuva forte' },
        { en: 'It glows in the dark', pt: 'Ela brilha no escuro' },
        { en: 'It eats mosquitoes', pt: 'Ela come pernilongos' }
      ],
      answerIdx: 0,
      explain: {
        en: 'Right! The warm microclimate keeps leaves tender even on cold Santa Catarina nights.',
        pt: 'Certinho! O microclima do domo mantém as folhas macias mesmo no frio de SC.'
      }
    },
    strawberry: {
      q: {
        en: 'What makes a strawberry extra special among fruits?',
        pt: 'O que torna o morango tão especial entre as frutas?'
      },
      options: [
        { en: 'Its seeds are on the outside!', pt: 'As sementes ficam do lado de fora!' },
        { en: 'It grows underwater', pt: 'Cresce debaixo d’água' },
        { en: 'It only has 1 giant seed', pt: 'Só tem 1 semente gigante' }
      ],
      answerIdx: 0,
      explain: {
        en: 'Spot on! One sweet strawberry wears about 200 tiny seeds right on its skin.',
        pt: 'Acertou! Um único morango doce carrega cerca de 200 sementinhas na casca.'
      }
    },
    dome: {
      q: {
        en: 'Which shape makes the Geodesic Dome super strong?',
        pt: 'Qual forma deixa o Domo Geodésico super forte?'
      },
      options: [
        { en: 'Triangles', pt: 'Triângulos' },
        { en: 'Wobbly noodles', pt: 'Espaguetes moles' },
        { en: 'Flat squares only', pt: 'Apenas quadrados planos' }
      ],
      answerIdx: 0,
      explain: {
        en: 'Yes! Triangles share weight evenly in every direction without bending.',
        pt: 'Isso! Triângulos dividem o peso igualmente sem deformar.'
      }
    },
    'slit-drum': {
      q: {
        en: 'How does a wooden slit drum make different notes?',
        pt: 'Como um tambor de língua faz notas diferentes?'
      },
      options: [
        { en: 'Different tongue lengths vibrate differently', pt: 'Cada língua tem um tamanho e vibração' },
        { en: 'Hidden Wi-Fi speakers', pt: 'Alto-falantes escondidos' },
        { en: 'Painting it blue', pt: 'Pintando de azul' }
      ],
      answerIdx: 0,
      explain: {
        en: 'Nice! Shorter wooden tongues make higher notes; longer ones sing deeper.',
        pt: 'Boa! Línguas curtas fazem notas agudas; as mais compridas fazem notas graves.'
      }
    },
    toucan: {
      q: {
        en: 'What is the toucan’s secret job in the forest?',
        pt: 'Qual é o trabalho secreto do tucano na mata?'
      },
      options: [
        { en: 'Spreading tree seeds far away', pt: 'Espalhar sementes de árvores longe' },
        { en: 'Digging ant tunnels', pt: 'Cavar túneis de formiga' },
        { en: 'Spinning silk webs', pt: 'Fiar teias de seda' }
      ],
      answerIdx: 0,
      explain: {
        en: 'You got it! Toucans swallow fruit and plant fresh seeds across the forest.',
        pt: 'Acertou! Tucanos comem frutos e ajudam novas árvores a nascerem longe.'
      }
    },
    caterpillar: {
      q: {
        en: 'How does the young Lemon Tree Caterpillar fool birds?',
        pt: 'Como a lagarta jovem do limoeiro engana passarinhos?'
      },
      options: [
        { en: 'It disguises itself like bird poop!', pt: 'Se disfarça de cocô de passarinho!' },
        { en: 'It barks like Maya', pt: 'Late igual à Maya' },
        { en: 'It swims underwater', pt: 'Nada embaixo d’água' }
      ],
      answerIdx: 0,
      explain: {
        en: 'Smart disguise! Birds skip right past it until it becomes a swallowtail butterfly.',
        pt: 'Disfarce esperto! Os pássaros ignoram até ela virar uma borboleta gigante!'
      }
    },
    bee: {
      q: {
        en: 'Why does the Golden Carpenter Bee shake passionflowers?',
        pt: 'Por que a Mamangava-Dourada sacode a flor do maracujá?'
      },
      options: [
        { en: 'To release golden pollen (buzz pollination)', pt: 'Para soltar o pólen (vibração)' },
        { en: 'To knock the flower off', pt: 'Para derrubar a flor' },
        { en: 'To take a nap inside', pt: 'Para tirar uma soneca' }
      ],
      answerIdx: 0,
      explain: {
        en: 'Buzz-tastic! Its vibration frees pollen so sweet passionfruit can grow.',
        pt: 'Show! A vibração solta o pólen para o maracujá poder crescer docinho!'
      }
    },
    passionflower: {
      q: {
        en: 'Who is the passionflower’s best pollinator friend?',
        pt: 'Quem é a melhor amiga polinizadora da flor do maracujá?'
      },
      options: [
        { en: 'The big Golden Carpenter Bee', pt: 'A Mamangava-Dourada grandona' },
        { en: 'A cururu toad', pt: 'Um sapo-cururu' },
        { en: 'A goldfish', pt: 'Um peixinho dourado' }
      ],
      answerIdx: 0,
      explain: {
        en: 'Right! Tiny bees are too small to touch the pollen arms — big carpenter bees fit perfectly!',
        pt: 'Isso! Abelhas pequenas não alcançam o pólen — a mamangava grande encaixa certinho!'
      }
    },
    starfruit: {
      q: {
        en: 'What shape appears when you slice a starfruit sideways?',
        pt: 'Que forma aparece quando cortamos a carambola de lado?'
      },
      options: [
        { en: 'A 5-pointed star!', pt: 'Uma estrela de 5 pontas!' },
        { en: 'A hexagon', pt: 'Um hexágono' },
        { en: 'A triangle', pt: 'Um triângulo' }
      ],
      answerIdx: 0,
      explain: {
        en: 'Yum! Every juicy slice shines like a golden edible star.',
        pt: 'Humm! Cada fatia suculenta parece uma estrela dourada comestível!'
      }
    },
    'blood-orange': {
      q: {
        en: 'What turns the inside of a blood orange ruby red?',
        pt: 'O que deixa o interior da laranja sanguínea vermelho-rubi?'
      },
      options: [
        { en: 'Cool winter nights making natural berry pigment', pt: 'Noites frias criando pigmento natural' },
        { en: 'Red paint on the trunk', pt: 'Tinta vermelha no tronco' },
        { en: 'Volcano lava', pt: 'Lava de vulcão' }
      ],
      answerIdx: 0,
      explain: {
        en: 'Yes! Cool SC winter nights paint the pulp ruby red with healthy anthocyanins.',
        pt: 'Isso! O friozinho de inverno em SC pinta a polpa de vermelho-rubi natural!'
      }
    },
    'cururu-toad': {
      q: {
        en: 'How does a toad help your night vegetable garden?',
        pt: 'Como o sapo ajuda a sua horta durante a noite?'
      },
      options: [
        { en: 'Eats slugs, ants, and beetles quietly', pt: 'Come lesmas, formigas e besouros' },
        { en: 'Waters plants with a hose', pt: 'Rega as plantas com mangueira' },
        { en: 'Mows the lawn', pt: 'Corta a grama' }
      ],
      answerIdx: 0,
      explain: {
        en: 'Hero toad! Amphibians protect veggies naturally while you sleep.',
        pt: 'Herói da horta! Anfíbios protegem as hortaliças enquanto dormimos.'
      }
    },
    'mirror-moth': {
      q: {
        en: 'What do the tips of the Giant Mirror Moth’s wings look like?',
        pt: 'O que as pontas das asas da Mariposa-Espelho lembram?'
      },
      options: [
        { en: 'Little snake heads to scare birds!', pt: 'Cabeças de cobra para espantar aves!' },
        { en: 'Tiny wheels', pt: 'Rodinhas' },
        { en: 'Orange carrots', pt: 'Cenouras laranja' }
      ],
      answerIdx: 0,
      explain: {
        en: 'Clever trick! Plus four glass-like windows break up its body outline.',
        pt: 'Truque genial! E as quatro janelinhas transparentes disfarçam seu contorno.'
      }
    },
    'jaguar-moth': {
      q: {
        en: 'What does spotting a Jaguar Moth tell us about the forest?',
        pt: 'O que encontrar uma Mariposa-Onça mostra sobre a floresta?'
      },
      options: [
        { en: 'The Atlantic Forest is clean & healthy!', pt: 'A Mata Atlântica está limpa e viva!' },
        { en: 'It is going to snow tomorrow', pt: 'Que vai nevar amanhã' },
        { en: 'A jaguar lives in the Dome', pt: 'Que há uma onça dentro do Domo' }
      ],
      answerIdx: 0,
      explain: {
        en: 'Exactly! It is a bioindicator — a living gold star for forest health.',
        pt: 'Exatamente! Ela é bioindicadora — uma estrela dourada de saúde ambiental!'
      }
    }
  };

  var POLLINATION_TIPS = [
    {
      en: 'About 1 in every 3 bites of food you eat exists thanks to pollinators like bees & butterflies!',
      pt: 'Cerca de 1 em cada 3 mordidas da nossa comida existe graças a abelhas e borboletas!'
    },
    {
      en: 'Passionflowers open wide for big carpenter bees — small bees can’t reach the pollen bar.',
      pt: 'A flor do maracujá foi feita para mamangavas grandes — abelhinhas nem alcançam o pólen!'
    },
    {
      en: 'Metallic green hoverflies hover like mini helicopters and pollinate fruit blossoms with zero sting!',
      pt: 'Moscas-verdes pairam como mini helicópteros e polinizam flores sem nenhum ferrão!'
    },
    {
      en: 'Tiny pollen grains ride on fuzzy bee hairs like microscopic golden backpacks.',
      pt: 'Grãos de pólen viajam nos pelinhos das abelhas como mochilinhas douradas microscópicas!'
    },
    {
      en: 'Skip chemical bug sprays on blooms: healthy flowers grow sweet fruit when pollinators visit.',
      pt: 'Evite venenos nas flores: frutas doces crescem quando polinizadores visitam em paz.'
    }
  ];

  var MOSAIC_ECO_FACTS = {
    butterfly: {
      en: 'Real butterflies in Paraíso start as caterpillars and grow into shimmering pollinators!',
      pt: 'As borboletas reais de Paraíso nascem lagartas e viram polinizadoras brilhantes!'
    },
    mushroom: {
      en: 'Real fungi like Orelha-de-Pau recycle fallen wood into dark fertile garden soil!',
      pt: 'Fungos reais como Orelha-de-Pau reciclam madeira seca em terra fértil!'
    },
    cactus: {
      en: 'Succulents and cacti store precious rainwater inside thick stems for dry weeks!',
      pt: 'Cactos e suculentas guardam água da chuva nos caules para aguentar semanas secas!'
    },
    serpent: {
      en: 'Respectful distance! Harmless snakes keep rodent populations balanced across the land.',
      pt: 'Respeite sempre a distância! Serpentes ajudam a equilibrar a fauna do terreno.'
    },
    cat: {
      en: 'Just like real mammals, calm observation helps wildlife feel safe in the garden.',
      pt: 'Como os mamíferos da mata, observar em silêncio deixa a fauna tranquila!'
    }
  };

  var BERRY_FACTS = [
    {
      en: 'A single strawberry wears around 200 tiny seeds on the outside of its bright red skin!',
      pt: 'Um único morango carrega cerca de 200 sementinhas do lado de fora da casca!'
    },
    {
      en: 'Ants help disperse strawberry seeds after nibbling the sweet juicy flesh!',
      pt: 'Formigas ajudam a espalhar sementes de morango depois de provar a polpa docinha!'
    },
    {
      en: 'Strawberries send out baby “runners” across the soil to plant clones of themselves!',
      pt: 'Morangueiros lançam “estolões” pelo solo para plantar novas mudinhas sozinhos!'
    }
  ];

  var MAYA_TIPS = {
    day: [
      {
        en: 'Tip: Hoverflies look shiny green like jewels — they help pollinate flowers without stinging!',
        pt: 'Dica: A mosca-verde brilha como joia — poliniza flores e não tem ferrão!'
      },
      {
        en: 'Did you know? A Praying Mantis can turn its head 180° to look over its shoulder!',
        pt: 'Sabia? O Louva-a-Deus gira a cabeça em 180° para olhar por cima do ombro!'
      },
      {
        en: 'Tip: Leave a dish of pebbles & water outside so thirsty bees can land safely to drink!',
        pt: 'Dica: Um pratinho com pedrinhas e água ajuda abelhas a beber sem se afogar!'
      },
      {
        en: 'Did you know? Toucans’ giant beaks are hollow inside — almost as light as feathers!',
        pt: 'Sabia? O bico gigante do tucano é oco por dentro — quase leve como uma pena!'
      }
    ],
    night: [
      {
        en: 'Did you know? Green Katydids sing with their wings and hear with ears on their knees!',
        pt: 'Sabia? A Esperança-Verde canta com as asas e ouve com ouvidos nos joelhos!'
      },
      {
        en: 'Night Tip: Turn off porch lights late so Giant Mirror Moths can navigate by moonlight!',
        pt: 'Dica noturna: Apague luzes tarde para as Mariposas-Espelho voarem pela lua!'
      },
      {
        en: 'Did you know? Cururu Toads blink their eyes to help swallow big beetle snacks!',
        pt: 'Sabia? O Sapo-Cururu pisca os olhos para ajudar a engolir besouros!'
      },
      {
        en: 'Night Tip: Shiny silver spider webs catch garden mosquitoes while we sleep peacefully.',
        pt: 'Dica noturna: As teias prateadas capturam mosquitos enquanto dormimos em paz.'
      }
    ]
  };

  var EXPLORER_RANKS = [
    { minStars: 0,  emoji: '🌱', title: { en: 'Little Seedling', pt: 'Sementinha Curiosa' } },
    { minStars: 6,  emoji: '🌿', title: { en: 'Garden Sprout', pt: 'Broto Explorador' } },
    { minStars: 14, emoji: '🐛', title: { en: 'Friend of Bugs', pt: 'Amigo dos Insetos' } },
    { minStars: 26, emoji: '🦋', title: { en: 'Forest Scout', pt: 'Batedor da Mata' } },
    { minStars: 40, emoji: '🏆', title: { en: 'Guardian of Paraíso', pt: 'Guardião de Paraíso' } }
  ];

  function getRole(roleId) {
    return ECO_ROLES[roleId] || ECO_ROLES.indicator;
  }

  function getBioEntry(csvId) {
    for (var i = 0; i < BIO_GUIDE.length; i++) {
      if (BIO_GUIDE[i].csvId === csvId) return BIO_GUIDE[i];
    }
    return null;
  }

  function getQuizForCard(cardId) {
    return Object.prototype.hasOwnProperty.call(CARD_QUIZZES, cardId) ? CARD_QUIZZES[cardId] : null;
  }

  function getExplorerRank(stars) {
    var val = Math.max(0, Math.floor(Number(stars) || 0));
    var best = EXPLORER_RANKS[0];
    var next = EXPLORER_RANKS[1] || null;
    for (var i = 0; i < EXPLORER_RANKS.length; i++) {
      if (val >= EXPLORER_RANKS[i].minStars) {
        best = EXPLORER_RANKS[i];
        next = EXPLORER_RANKS[i + 1] || null;
      }
    }
    return { current: best, next: next, stars: val };
  }

  function pickMayaTip(isNight, idx) {
    var pool = isNight ? MAYA_TIPS.night : MAYA_TIPS.day;
    var safeIdx = Math.abs(Math.floor(Number(idx) || 0)) % pool.length;
    return pool[safeIdx];
  }

  return {
    ECO_ROLES: ECO_ROLES,
    ROLE_ORDER: ROLE_ORDER,
    CREATURE_ROLES: CREATURE_ROLES,
    BIO_GUIDE: BIO_GUIDE,
    CARD_QUIZZES: CARD_QUIZZES,
    POLLINATION_TIPS: POLLINATION_TIPS,
    MOSAIC_ECO_FACTS: MOSAIC_ECO_FACTS,
    BERRY_FACTS: BERRY_FACTS,
    MAYA_TIPS: MAYA_TIPS,
    EXPLORER_RANKS: EXPLORER_RANKS,
    getRole: getRole,
    getBioEntry: getBioEntry,
    getQuizForCard: getQuizForCard,
    getExplorerRank: getExplorerRank,
    pickMayaTip: pickMayaTip
  };
});
