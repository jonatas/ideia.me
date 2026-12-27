/* Translucent 2027 Garage Arch Event Strip & Navigable Specifications Drawer UI.
 * Zero external dependencies, zero innerHTML (strict createElement/createElementNS/textContent),
 * accessible tabs/buttons/aria-live, responsive side-panel (desktop) & bottom sheet (mobile).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./lote-garage-proposals.js'));
  } else {
    root.LoteGarageUI = factory(root.LoteGarageProposals);
  }
})(typeof self !== 'undefined' ? self : this, function (P) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var v = attrs[k];
        if (v === null || v === undefined || v === false) continue;
        if (k === 'className') node.className = String(v);
        else if (k === 'text') node.textContent = String(v);
        else if (k.indexOf('on') === 0 && typeof v === 'function') {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else {
          node.setAttribute(k, v === true ? '' : String(v));
        }
      }
    }
    if (Array.isArray(children)) {
      for (var c = 0; c < children.length; c++) {
        var ch = children[c];
        if (ch === null || ch === undefined || ch === false) continue;
        node.appendChild(typeof ch === 'string' ? document.createTextNode(ch) : ch);
      }
    }
    return node;
  }

  function svgEl(tag, attrs) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        node.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    return node;
  }

  function fmtKg(n) {
    var num = Math.round(Number(n) || 0);
    return num.toLocaleString('pt-BR') + ' kg';
  }

  function buildLoadChartSvg(currentYear, activeProposalId) {
    var w = 380, h = 190;
    var padL = 44, padR = 14, padT = 16, padB = 28;
    var plotW = w - padL - padR;
    var plotH = h - padT - padB;
    var minY = 2023, maxY = 2035;
    var maxLoad = 4200;

    function xFor(yr) {
      return padL + ((Math.max(minY, Math.min(maxY, yr)) - minY) / (maxY - minY)) * plotW;
    }
    function yFor(kg) {
      return padT + plotH - (Math.max(0, Math.min(maxLoad, kg)) / maxLoad) * plotH;
    }

    var svg = svgEl('svg', {
      viewBox: '0 0 ' + w + ' ' + h,
      class: 'gsp-chart-svg',
      role: 'img',
      'aria-label': 'Gráfico comparando o crescimento do peso do jasmim de 2023 a 2035 com a capacidade média de cada alternativa em arco'
    });

    // Grid lines
    var ticksKg = [0, 1000, 2000, 3000, 4000];
    for (var ti = 0; ti < ticksKg.length; ti++) {
      var tk = ticksKg[ti];
      var ty = yFor(tk);
      svg.appendChild(svgEl('line', {
        x1: padL, y1: ty, x2: w - padR, y2: ty,
        stroke: 'rgba(148,163,184,0.18)', 'stroke-width': 1
      }));
      var tl = svgEl('text', {
        x: padL - 6, y: ty + 3, fill: '#94a3b8',
        'font-size': 9, 'text-anchor': 'end', 'font-family': 'JetBrains Mono, monospace'
      });
      tl.textContent = tk === 0 ? '0' : (tk / 1000) + 't';
      svg.appendChild(tl);
    }

    // X-axis labels
    var ticksYr = [2023, 2026, 2027, 2030, 2035];
    for (var yi = 0; yi < ticksYr.length; yi++) {
      var yr = ticksYr[yi];
      var tx = xFor(yr);
      var xl = svgEl('text', {
        x: tx, y: h - 10, fill: yr === 2027 ? '#38bdf8' : '#94a3b8',
        'font-size': 9, 'text-anchor': 'middle',
        'font-weight': yr === 2027 ? '700' : '400',
        'font-family': 'JetBrains Mono, monospace'
      });
      xl.textContent = String(yr);
      svg.appendChild(xl);
    }

    // Capacity lines: Legacy + A + B + C + D
    var capLines = [
      { id: 'legacy', kg: P.EXISTING_SYSTEM.safeLoadAvgKg, color: '#ef4444', label: 'Atual ~215kg', dash: '4,3' },
      { id: 'fan-rib-arches', kg: P.getProposalById('fan-rib-arches').safeLoadAvgKg, color: '#f59e0b', label: 'B · 1,2t', dash: '6,3' },
      { id: 'box-arch-tunnel', kg: P.getProposalById('box-arch-tunnel').safeLoadAvgKg, color: '#38bdf8', label: 'A · 1,85t', dash: '6,3' },
      { id: 'quad-dome-geodesic', kg: P.getProposalById('quad-dome-geodesic').safeLoadAvgKg, color: '#34d399', label: 'D · 2,2t', dash: '6,3' },
      { id: 'crisscross-arches', kg: P.getProposalById('crisscross-arches').safeLoadAvgKg, color: '#e879f9', label: 'C · 3,5t', dash: '6,3' }
    ];
    for (var ci = 0; ci < capLines.length; ci++) {
      var cl = capLines[ci];
      var cy = yFor(cl.kg);
      var isAct = cl.id === activeProposalId;
      svg.appendChild(svgEl('line', {
        x1: padL, y1: cy, x2: w - padR, y2: cy,
        stroke: cl.color,
        'stroke-width': isAct ? 2.4 : 1.25,
        'stroke-dasharray': isAct ? 'none' : cl.dash,
        opacity: isAct ? '1' : '0.68'
      }));
      var capLbl = svgEl('text', {
        x: w - padR - 2,
        y: Math.max(padT + 9, cy - 4),
        fill: cl.color,
        'font-size': isAct ? 9.5 : 8.5,
        'font-weight': isAct ? '700' : '500',
        'text-anchor': 'end',
        'font-family': 'system-ui, sans-serif'
      });
      capLbl.textContent = cl.label;
      svg.appendChild(capLbl);
    }

    // 2027 vertical event marker
    var x2027 = xFor(2027);
    svg.appendChild(svgEl('line', {
      x1: x2027, y1: padT, x2: x2027, y2: padT + plotH,
      stroke: 'rgba(56,189,248,0.45)', 'stroke-width': 1, 'stroke-dasharray': '2,3'
    }));

    // Jasmine peak load curve (wet foliage + hanging baskets + wind allowance)
    var ptsPeak = [];
    var ptsWet = [];
    for (var y = minY; y <= maxY; y++) {
      var ld = P.computeJasmineLoadByYear(y);
      ptsPeak.push(xFor(y).toFixed(1) + ',' + yFor(ld.designPeakKg).toFixed(1));
      ptsWet.push(xFor(y).toFixed(1) + ',' + yFor(ld.totalWetKg).toFixed(1));
    }
    svg.appendChild(svgEl('polyline', {
      fill: 'none', stroke: '#34d399', 'stroke-width': 2.2,
      points: ptsWet.join(' ')
    }));
    svg.appendChild(svgEl('polyline', {
      fill: 'none', stroke: '#fbbf24', 'stroke-width': 1.5, 'stroke-dasharray': '3,2',
      points: ptsPeak.join(' ')
    }));

    // Current year active marker
    var cyr = Math.max(minY, Math.min(maxY, Number(currentYear) || 2026));
    var curLoad = P.computeJasmineLoadByYear(cyr);
    var cx = xFor(cyr);
    var cyPeak = yFor(curLoad.designPeakKg);
    var cyWet = yFor(curLoad.totalWetKg);
    svg.appendChild(svgEl('line', {
      x1: cx, y1: padT, x2: cx, y2: padT + plotH,
      stroke: '#ffffff', 'stroke-width': 1.2, opacity: '0.55'
    }));
    svg.appendChild(svgEl('circle', {
      cx: cx, cy: cyWet, r: 4, fill: '#34d399', stroke: '#0b101b', 'stroke-width': 1.5
    }));
    svg.appendChild(svgEl('circle', {
      cx: cx, cy: cyPeak, r: 3.5, fill: '#fbbf24', stroke: '#0b101b', 'stroke-width': 1.5
    }));

    return svg;
  }

  function createController(opts) {
    if (!P) return null;
    var eventStripEl = opts.eventStripEl || null;
    var drawerEl = opts.drawerEl || null;
    var getYear = opts.getYear || function () { return 2026; };
    var setYear = opts.setYear || function () {};
    var getProposalId = opts.getProposalId || function () { return P.DEFAULT_PROPOSAL_ID; };
    var setProposalId = opts.setProposalId || function () {};
    var onFocusGarage = opts.onFocusGarage || function () {};
    var onFocusZone = opts.onFocusZone || function () {};
    var announce = opts.announce || function () {};
    var onVisibilityChange = opts.onVisibilityChange || function () {};

    var activeTab = 'overview'; // 'overview' | 'compare' | 'materials' | 'steps'
    var isOpen = false;
    var lastTriggerEl = null;

    function selectProposalAndEnsure2027(pid, shouldFocus) {
      var prop = P.getProposalById(pid);
      if ((Number(getYear()) || 2026) < P.EVENT_YEAR) {
        setYear(P.EVENT_YEAR);
      }
      setProposalId(prop.id);
      if (shouldFocus) onFocusGarage();
      renderAll();
      announce('Proposta ' + prop.code + ' selecionada: ' + prop.name.pt + ' (capacidade média ~' + fmtKg(prop.safeLoadAvgKg) + ').');
    }

    function openDrawer(triggerEl, shouldFocus) {
      if (document.body.classList.contains('is-game-mode')) return;
      if (!drawerEl) return;
      if (triggerEl) lastTriggerEl = triggerEl;
      if ((Number(getYear()) || 2026) < P.EVENT_YEAR) {
        setYear(P.EVENT_YEAR);
      }
      isOpen = true;
      drawerEl.hidden = false;
      onVisibilityChange(true);
      if (shouldFocus) onFocusGarage();
      renderDrawer();
      announce('Especificações da Obra 2027 — Garagem em Arcos abertas.');
      var focusBtn = drawerEl.querySelector('#gsp-close-btn');
      if (focusBtn && typeof focusBtn.focus === 'function') {
        try { focusBtn.focus({ preventScroll: true }); } catch (e) {}
      }
    }

    function closeDrawer(restoreFocus) {
      if (!drawerEl || !isOpen) return;
      isOpen = false;
      drawerEl.hidden = true;
      onVisibilityChange(false);
      if (restoreFocus && lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
        try { lastTriggerEl.focus({ preventScroll: true }); } catch (e) {}
      }
    }

    function renderEventStrip() {
      if (!eventStripEl) return;
      while (eventStripEl.firstChild) eventStripEl.removeChild(eventStripEl.firstChild);
      var yr = Number(getYear()) || 2026;
      var activePid = getProposalId();
      var ev = P.CONSTRUCTION_EVENTS[0];
      var isActive = P.isEventActive(ev, yr);

      var card = el('div', { className: 'gsp-strip-card' + (isActive ? ' is-active' : '') });
      var head = el('div', { className: 'gsp-strip-head' }, [
        el('span', { className: 'gsp-strip-title', text: isActive ? '🏗️ Obra 2027 ativa · Garagem' : '🏗️ Evento em 2027 · Garagem' }),
        el('span', { className: 'gsp-strip-badge', text: isActive ? String(yr) : 'Proposta' })
      ]);
      card.appendChild(head);

      if (!isActive) {
        card.appendChild(el('p', {
          className: 'gsp-strip-copy',
          text: 'Mantenha ' + yr + ' para ver os postes atuais ou avance para 2027 e compare 3 opções em arco.'
        }));
        var goRow = el('div', { className: 'gsp-strip-actions' }, [
          el('button', {
            type: 'button',
            className: 'diorama-ctrl-btn gsp-strip-primary',
            onClick: function (e) { openDrawer(e.currentTarget, true); },
            text: 'Ver 2027 · 3 opções em arco'
          })
        ]);
        card.appendChild(goRow);
      } else {
        var swRow = el('div', { className: 'gsp-strip-prop-row', role: 'group', 'aria-label': 'Alternativas da garagem 2027' });
        for (var i = 0; i < P.GARAGE_PROPOSALS.length; i++) {
          (function (prop) {
            var btn = el('button', {
              type: 'button',
              className: 'gsp-mini-pill',
              'aria-pressed': String(prop.id === activePid),
              style: '--gsp-accent: ' + prop.accentHex,
              onClick: function () { selectProposalAndEnsure2027(prop.id, false); },
              text: prop.code + ' · ' + (prop.shortLabel || prop.shortName.pt)
            });
            swRow.appendChild(btn);
          })(P.GARAGE_PROPOSALS[i]);
        }
        card.appendChild(swRow);
        var actRow = el('div', { className: 'gsp-strip-actions' }, [
          el('button', {
            type: 'button',
            className: 'diorama-ctrl-btn gsp-strip-primary',
            onClick: function (e) { openDrawer(e.currentTarget, true); },
            text: '📋 Especificações & Cargas'
          }),
          el('button', {
            type: 'button',
            className: 'diorama-ctrl-btn',
            onClick: function () { onFocusGarage(); },
            text: 'Focar 3D'
          })
        ]);
        card.appendChild(actRow);
      }

      eventStripEl.appendChild(card);
    }

    function renderOverviewTab(prop, yr) {
      var cmp = P.getLoadComparisonForYear(yr);
      var ld = cmp.load;
      var legacyRow = cmp.rows[0];
      var propRow = cmp.rows.find(function (r) { return r.id === prop.id; }) || cmp.rows[1];
      var pct = Math.min(100, propRow.utilizationPct);
      var utilColor = propRow.status === 'overload' ? '#ef4444' : (propRow.status === 'warning' ? '#f59e0b' : '#10b981');

      var wrap = el('div', { className: 'gsp-section' });

      // Multi-zone quick focus bar for Option D (Quad Dome covering Garage + Ramp + House Entry!)
      if (Array.isArray(prop.zones) && prop.zones.length > 0) {
        var zGrid = el('div', { className: 'gsp-zone-grid', role: 'group', 'aria-label': 'Focar zonas do Quad Dome em 3D' });
        prop.zones.forEach(function (z) {
          var zBtn = el('button', {
            type: 'button',
            className: 'gsp-zone-btn',
            onClick: function () {
              onFocusZone(z);
              announce('Focando em ' + z.label + ' — pé-direito livre ' + z.clearHeightM.toFixed(2).replace('.', ',') + ' m.');
            }
          }, [
            el('strong', { text: '🎥 ' + z.label.split(' (')[0] }),
            el('span', { text: z.areaM2.toFixed(1).replace('.', ',') + ' m² · h ≥ ' + z.clearHeightM.toFixed(2).replace('.', ',') + ' m' })
          ]);
          zGrid.appendChild(zBtn);
        });
        wrap.appendChild(el('div', { className: 'gsp-card', style: 'border-color: rgba(52,211,153,0.45); background: rgba(6,78,59,0.24);' }, [
          el('div', { className: 'gsp-card-title', text: '3 Zonas Integradas (149,2 m² · 3 fases)' }),
          zGrid
        ]));
      }

      // Live capacity gauge
      wrap.appendChild(el('div', { className: 'gsp-kpi-grid' }, [
        el('div', { className: 'gsp-kpi-box' }, [
          el('span', { className: 'gsp-kpi-label', text: 'Carga segura média' }),
          el('strong', { className: 'gsp-kpi-val', text: fmtKg(prop.safeLoadAvgKg) }),
          el('span', { className: 'gsp-kpi-sub', text: prop.safeLoadPerM2Kg.toFixed(1).replace('.', ',') + ' kg/m² · ~' + fmtKg(prop.perArchSafeKg) + '/arco' })
        ]),
        el('div', { className: 'gsp-kpi-box' }, [
          el('span', { className: 'gsp-kpi-label', text: 'Vida útil · Custo' }),
          el('strong', { className: 'gsp-kpi-val', text: prop.lifespanYears.label }),
          el('span', { className: 'gsp-kpi-sub', text: prop.costTier + ' · ' + prop.maxHangingBaskets + ' vasos' })
        ])
      ]));

      var gaugeBox = el('div', { className: 'gsp-card' }, [
        el('div', { className: 'gsp-gauge-head' }, [
          el('span', { text: 'Uso da capacidade em ' + yr + ' (pico úmido + vento: ' + fmtKg(ld.designPeakKg) + ')' }),
          el('strong', { style: 'color:' + utilColor, text: propRow.utilizationPct + '%' })
        ]),
        el('div', { className: 'gsp-gauge-track', role: 'progressbar', 'aria-valuenow': String(propRow.utilizationPct), 'aria-valuemin': '0', 'aria-valuemax': '100' }, [
          el('div', { className: 'gsp-gauge-fill', style: 'width:' + pct + '%;background:' + utilColor })
        ]),
        el('p', {
          className: 'gsp-small-note',
          text: 'Comparação c/ sistema atual (madeira + cabos): ' + legacyRow.utilizationPct + '% (' + (legacyRow.utilizationPct > 100 ? 'SOBRECARGA!) ' : 'ok) ') +
            '· Jasmim molhado ~' + fmtKg(ld.vineWetKg) + ' + ' + (ld.basketCount || 9) + ' vasos (~' + fmtKg(ld.basketsKg) + ').'
        })
      ]);
      wrap.appendChild(gaugeBox);

      // SVG Chart
      var chartCard = el('div', { className: 'gsp-card' }, [
        el('div', { className: 'gsp-card-title', text: 'Peso do Jasmim vs. Capacidade dos Arcos (2023–2035)' }),
        buildLoadChartSvg(yr, prop.id),
        el('div', { className: 'gsp-legend-row' }, [
          el('span', { className: 'gsp-leg-item' }, [el('i', { className: 'gsp-dot', style: 'background:#34d399' }), 'Jasmim molhado + vasos']),
          el('span', { className: 'gsp-leg-item' }, [el('i', { className: 'gsp-dot', style: 'background:#fbbf24' }), 'Pico c/ vento']),
          el('span', { className: 'gsp-leg-item' }, [el('i', { className: 'gsp-dot', style: 'background:#ef4444' }), 'Atual (~215kg)'])
        ])
      ]);
      wrap.appendChild(chartCard);

      // Why old system burst
      wrap.appendChild(el('div', { className: 'gsp-card gsp-card-warn' }, [
        el('div', { className: 'gsp-card-title', text: 'Por que os postes antigos estouraram?' }),
        el('p', { className: 'gsp-body-copy', text: P.EXISTING_SYSTEM.diagnosis.pt }),
        el('p', { className: 'gsp-body-copy gsp-mono-hint', text: 'Física do cabo: H = (W × L) ÷ (8 × flecha). No vão médio de 10,2 m com flecha de 14 cm, 360 kg geram ~' + P.EXISTING_SYSTEM.cableThrustAt360Kgf.toLocaleString('pt-BR') + ' kgf de puxão horizontal!' })
      ]));

      // Load Path & Wall interface
      wrap.appendChild(el('div', { className: 'gsp-card' }, [
        el('div', { className: 'gsp-card-title', text: 'Como a Opção ' + prop.code + ' resolve & caminho da carga' }),
        el('p', { className: 'gsp-body-copy', text: prop.fixesLegacyProblem.pt }),
        el('p', { className: 'gsp-body-copy gsp-path-box', text: 'Caminho: ' + prop.loadPath.pt }),
        el('p', { className: 'gsp-small-note', text: 'Muro de basalto: ' + prop.wallInterface.pt })
      ]));

      // Pros & Cons
      var pcGrid = el('div', { className: 'gsp-pc-grid' });
      var prosList = el('ul', { className: 'gsp-list' });
      prop.pros.forEach(function (t) { prosList.appendChild(el('li', { text: '✓ ' + t })); });
      var consList = el('ul', { className: 'gsp-list' });
      prop.cons.forEach(function (t) { consList.appendChild(el('li', { text: '• ' + t })); });
      pcGrid.appendChild(el('div', { className: 'gsp-card' }, [el('div', { className: 'gsp-card-title text-success', text: 'Vantagens' }), prosList]));
      pcGrid.appendChild(el('div', { className: 'gsp-card' }, [el('div', { className: 'gsp-card-title text-warning', text: 'Atenção' }), consList]));
      wrap.appendChild(pcGrid);

      // Reference link box (connected to the user's 3 real inspiration links!)
      var refChildren = [
        el('div', { className: 'gsp-card-title', text: 'Referência de inspiração aplicada no 3D' }),
        el('p', { className: 'gsp-small-note mb-0', text: P.CONSTRUCTION_EVENTS[0].inspirationsNote.pt })
      ];
        if (prop.referenceUrl) {
        refChildren.push(el('a', {
          href: prop.referenceUrl,
          target: prop.referenceUrl.charAt(0) === '/' ? '_self' : '_blank',
          rel: prop.referenceUrl.charAt(0) === '/' ? null : 'noopener noreferrer',
          className: 'gsp-ref-link',
          text: '↗ ' + (prop.referenceLabel || 'Abrir imagem de referência')
        }));
      }
      wrap.appendChild(el('div', { className: 'gsp-card gsp-card-info' }, refChildren));

      return wrap;
    }

    function renderCompareTab(activePid) {
      var load2035 = P.computeJasmineLoadByYear(2035);
      var wrap = el('div', { className: 'gsp-section' });
      var tableWrap = el('div', { className: 'gsp-table-wrap' });
      var table = el('table', { className: 'gsp-table' });
      table.appendChild(el('thead', null, [
        el('tr', null, [
          el('th', { text: 'Opção' }),
          el('th', { text: 'Carga média' }),
          el('th', { text: 'Folga 2035' }),
          el('th', { text: 'Vida útil' }),
          el('th', { text: 'Custo' })
        ])
      ]));
      var tbody = el('tbody');
      var rows = [
        {
          id: 'legacy',
          name: 'Atual (Madeira)',
          load: '~215 kg (2,7/m²)',
          margin: 'Sobrecarga (' + Math.round((load2035.totalWetKg / P.EXISTING_SYSTEM.safeLoadAvgKg) * 100) + '%)',
          life: '4–6 anos',
          cost: 'Já instalado',
          accent: '#ef4444'
        }
      ];
      P.GARAGE_PROPOSALS.forEach(function (p) {
        var util = Math.round((load2035.designPeakKg / p.safeLoadAvgKg) * 100);
        rows.push({
          id: p.id,
          name: p.shortName.pt,
          load: fmtKg(p.safeLoadAvgKg) + ' (' + p.safeLoadPerM2Kg.toFixed(1).replace('.', ',') + '/m²)',
          margin: Math.max(0, 100 - util) + '% livre (' + util + '% uso)',
          life: p.lifespanYears.label,
          cost: p.costTier,
          accent: p.accentHex
        });
      });
      rows.forEach(function (r) {
        var tr = el('tr', { className: r.id === activePid ? 'is-selected' : '' }, [
          el('td', { style: 'border-left:3px solid ' + r.accent, text: r.name }),
          el('td', { text: r.load }),
          el('td', { text: r.margin }),
          el('td', { text: r.life }),
          el('td', { text: r.cost })
        ]);
        if (r.id !== 'legacy') {
          tr.setAttribute('tabindex', '0');
          tr.setAttribute('role', 'button');
          tr.setAttribute('aria-label', 'Selecionar ' + r.name + ' no modelo 3D');
          tr.addEventListener('click', function () { selectProposalAndEnsure2027(r.id, false); });
          tr.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault();
              selectProposalAndEnsure2027(r.id, false);
            }
          });
        }
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      tableWrap.appendChild(table);
      wrap.appendChild(tableWrap);

      wrap.appendChild(el('div', { className: 'gsp-card' }, [
        el('div', { className: 'gsp-card-title', text: 'Geometria real calibrada por LiDAR' }),
        el('p', {
          className: 'gsp-small-note',
          text: 'Vão oeste: 11,42 m · Vão central: 10,18 m · Vão leste: 8,93 m · Largura norte: 8,43 m · Área: ~80,6 m² · Pé-direito livre: ~2,95 m · Topo do muro de basalto: cota ~8,86 m.'
        })
      ]));
      return wrap;
    }

    function renderMaterialsTab(prop) {
      var wrap = el('div', { className: 'gsp-section' });
      wrap.appendChild(el('div', { className: 'gsp-card' }, [
        el('div', { className: 'gsp-card-title', text: 'Estimativa de custo & prazo · Opção ' + prop.code }),
        el('p', { className: 'gsp-body-copy', text: 'Faixa conceitual: ' + prop.costEstimateBrl }),
        el('p', { className: 'gsp-small-note', text: 'Execução estimada: ' + prop.buildDays + ' · Peso próprio: ~' + fmtKg(prop.selfWeightKg) }),
        el('p', { className: 'gsp-small-note', text: 'Normas de referência: ' + prop.refStandards.join(' · ') })
      ]));
      var list = el('div', { className: 'gsp-bom-list' });
      prop.materials.forEach(function (m) {
        list.appendChild(el('div', { className: 'gsp-bom-item' }, [
          el('div', { className: 'gsp-bom-top' }, [
            el('strong', { text: m.item }),
            el('span', { className: 'gsp-bom-qty', text: m.qty })
          ]),
          el('span', { className: 'gsp-small-note', text: m.spec })
        ]));
      });
      wrap.appendChild(list);
      return wrap;
    }

    function renderStepsTab(prop) {
      var wrap = el('div', { className: 'gsp-section' });
      var stepsList = el('ol', { className: 'gsp-steps-list' });
      prop.steps.forEach(function (s) {
        stepsList.appendChild(el('li', { className: 'gsp-step-item' }, [
          el('div', { className: 'gsp-step-title', text: s.step + '. ' + s.title }),
          el('p', { className: 'gsp-small-note', text: s.detail })
        ]));
      });
      wrap.appendChild(stepsList);

      var mCard = el('div', { className: 'gsp-card' }, [
        el('div', { className: 'gsp-card-title', text: 'Plano de manutenção · ' + prop.maintenanceLevel.pt })
      ]);
      var mList = el('ul', { className: 'gsp-list' });
      prop.maintenance.forEach(function (mt) {
        mList.appendChild(el('li', { text: mt.period + ': ' + mt.task }));
      });
      mCard.appendChild(mList);
      wrap.appendChild(mCard);
      return wrap;
    }

    function renderDrawer() {
      if (!drawerEl || !isOpen) return;
      while (drawerEl.firstChild) drawerEl.removeChild(drawerEl.firstChild);
      var yr = Number(getYear()) || 2026;
      var prop = P.getProposalById(getProposalId());
      var ev = P.CONSTRUCTION_EVENTS[0];

      // Header
      var header = el('div', { className: 'gsp-header' }, [
        el('div', null, [
          el('div', { className: 'gsp-eyebrow', text: 'Evento da Linha do Tempo · 2027' }),
          el('h2', { className: 'gsp-title', id: 'gsp-drawer-title', text: 'Garagem em Arcos · 2027' })
        ]),
        el('div', { className: 'gsp-header-btns' }, [
          el('button', {
            type: 'button',
            className: 'gsp-icon-action',
            title: 'Focar câmera na garagem',
            'aria-label': 'Focar câmera 3D na garagem',
            onClick: function () { onFocusGarage(); },
            text: '🎥'
          }),
          el('button', {
            type: 'button',
            id: 'gsp-close-btn',
            className: 'gsp-icon-action',
            title: 'Fechar especificações (Esc)',
            'aria-label': 'Fechar painel de especificações',
            onClick: function () { closeDrawer(true); },
            text: '✕'
          })
        ])
      ]);
      drawerEl.appendChild(header);

      // Year comparison switcher (2026 legacy / 2027 proposal / 2035 mature)
      var yrRow = el('div', { className: 'gsp-year-row', role: 'group', 'aria-label': 'Comparar anos da garagem' });
      [
        { yr: 2026, lbl: '2026 · Atual' },
        { yr: 2027, lbl: '2027 · Obra' },
        { yr: 2035, lbl: '2035 · Maduro' }
      ].forEach(function (item) {
        var b = el('button', {
          type: 'button',
          className: 'gsp-yr-pill',
          'aria-pressed': String(yr === item.yr),
          onClick: function () {
            setYear(item.yr);
            renderAll();
            announce('Visualizando ano ' + item.yr + (item.yr < 2027 ? ' (sistema atual de madeira)' : ' (proposta em arcos)'));
          },
          text: item.lbl
        });
        yrRow.appendChild(b);
      });
      drawerEl.appendChild(yrRow);

      // Proposal selector pills (A / B / C)
      var propBar = el('div', { className: 'gsp-prop-bar', role: 'group', 'aria-label': 'Escolher alternativa estrutural' });
      P.GARAGE_PROPOSALS.forEach(function (p) {
        var pb = el('button', {
          type: 'button',
          className: 'gsp-prop-btn',
          style: '--gsp-accent:' + p.accentHex,
          'aria-pressed': String(p.id === prop.id),
          onClick: function () { selectProposalAndEnsure2027(p.id, false); }
        }, [
          el('strong', { text: p.code + ' · ' + (p.shortLabel || p.shortName.pt) }),
          el('span', { text: '~' + (p.safeLoadAvgKg / 1000).toFixed(p.safeLoadAvgKg % 1000 === 0 ? 0 : 2).replace('.', ',') + 't · ' + p.costTier })
        ]);
        propBar.appendChild(pb);
      });
      drawerEl.appendChild(propBar);

      // Navigable Tabs
      var tabsMeta = [
        { id: 'overview', label: 'Física' },
        { id: 'compare', label: 'Comparar' },
        { id: 'materials', label: 'Materiais' },
        { id: 'steps', label: 'Obra' }
      ];
      var tablist = el('div', { className: 'gsp-tablist', role: 'tablist', 'aria-label': 'Detalhes da especificação' });
      var tabBtns = [];
      tabsMeta.forEach(function (tm, idx) {
        var tb = el('button', {
          type: 'button',
          role: 'tab',
          id: 'gsp-tab-' + tm.id,
          className: 'gsp-tab-btn',
          'aria-selected': String(activeTab === tm.id),
          tabindex: activeTab === tm.id ? '0' : '-1',
          onClick: function () {
            activeTab = tm.id;
            renderDrawer();
          },
          onKeydown: function (ev) {
            if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
              ev.preventDefault();
              var nextIdx = (idx + (ev.key === 'ArrowRight' ? 1 : tabsMeta.length - 1)) % tabsMeta.length;
              activeTab = tabsMeta[nextIdx].id;
              renderDrawer();
              var nb = drawerEl.querySelector('#gsp-tab-' + activeTab);
              if (nb && nb.focus) nb.focus();
            }
          },
          text: tm.label
        });
        tabBtns.push(tb);
        tablist.appendChild(tb);
      });
      drawerEl.appendChild(tablist);

      // Scrollable body
      var body = el('div', { className: 'gsp-body', role: 'tabpanel', 'aria-labelledby': 'gsp-tab-' + activeTab });
      body.appendChild(el('p', { className: 'gsp-tagline', text: prop.name.pt + ' — ' + prop.tagline.pt }));
      if (activeTab === 'overview') body.appendChild(renderOverviewTab(prop, yr));
      else if (activeTab === 'compare') body.appendChild(renderCompareTab(prop.id));
      else if (activeTab === 'materials') body.appendChild(renderMaterialsTab(prop));
      else body.appendChild(renderStepsTab(prop));
      body.appendChild(el('p', { className: 'gsp-disclaimer', text: ev.disclaimer.pt }));
      drawerEl.appendChild(body);
    }

    function renderAll() {
      renderEventStrip();
      if (isOpen) renderDrawer();
    }

    if (drawerEl) {
      drawerEl.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') {
          ev.stopPropagation();
          closeDrawer(true);
        }
      });
    }

    renderAll();

    return {
      openDrawer: openDrawer,
      closeDrawer: closeDrawer,
      isOpen: function () { return isOpen; },
      sync: renderAll,
      selectProposal: selectProposalAndEnsure2027
    };
  }

  return {
    createController: createController,
    buildLoadChartSvg: buildLoadChartSvg
  };
});
