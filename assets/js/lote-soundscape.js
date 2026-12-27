/**
 * Paraíso Spatial Bioacoustics & Generative Ateliê Soundscape Engine (/lote)
 *
 * Zero-dependency Web Audio API engine that blends:
 *   1. Real open-licensed (CC0 / CC-BY / CC-BY-SA) and Paraíso field-recorded
 *      audio stems of birds, amphibians, and insects from _data/lote_soundscape.json,
 *      positioned in 3D lot coordinates (X = mapa_x, Y = elev_m, Z = mapa_y) and
 *      modulated by circadian solar altitude (Diurno / Crepuscular / Noturno).
 *   2. Gentle generative acoustic music modeled after the handcrafted wooden Slit Drum
 *      (Tambor de Língua) and Bamboo Ukulele built in the Ateliê (63.4m, 11.2m), plus
 *      stepped basalt pond water ambience at Lago de Pedra (98.1m, 10.1m).
 *
 * Compatible with both browser (window.LoteSoundscape) and Node.js unit testing.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.LoteSoundscape = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function clamp(v, lo, hi) {
    return Math.min(Math.max(v, lo), hi);
  }

  function smoothstep(e0, e1, x) {
    if (Math.abs(e1 - e0) < 1e-9) return x < e0 ? 0 : 1;
    var t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  /**
   * Compute circadian activity multiplier [0..1] for a species active period
   * ('diurno' | 'crepuscular' | 'noturno') given local solar hour (0..24) and sun elevation (deg).
   */
  function computeCircadianWeight(periodoAtivo, sunHour, sunElevationDeg) {
    var period = String(periodoAtivo || 'diurno').toLowerCase();
    var elev = Number.isFinite(Number(sunElevationDeg))
      ? Number(sunElevationDeg)
      : (sunHour >= 6.0 && sunHour <= 18.5 ? 25.0 : -15.0);

    if (period === 'continuo' || period === 'sempre') {
      return 1.0;
    }
    if (period === 'noturno') {
      // Full chorus below -3° solar elevation; smooth dusk/dawn wake-up starting at +5°
      return Number((1.0 - smoothstep(-3.0, 5.5, elev)).toFixed(3));
    }
    if (period === 'crepuscular') {
      // Peaks during dawn/dusk twilight (-4° .. +14°), softer presence midday & early night
      var twilightPeak = smoothstep(-8.0, -1.0, elev) * (1.0 - smoothstep(10.0, 26.0, elev));
      var dayBase = smoothstep(0.0, 12.0, elev) * 0.42;
      return Number(clamp(Math.max(twilightPeak, dayBase), 0, 1).toFixed(3));
    }
    // Default 'diurno': full chorus above +4°, silent in deep night below -4°
    return Number(smoothstep(-4.0, 4.5, elev).toFixed(3));
  }

  /**
   * Circular 24-hour bell curve [0..1] centered on `stem.peakHour` (or `stem.recordedHour`)
   * with half-width `stem.hourWindowHalfWidth` (hours), so dawn songbirds (07h), midday
   * carpenter bees (13h), evening 21h Paraíso crickets/frogs (21.2h), and deep-night Urutau (01h)
   * naturally hand off across the 24-hour clock.
   */
  function computeHourlyActivityWeight(stem, sunHour) {
    if (!stem) return 1.0;
    var p = String(stem.periodoAtivo || '').toLowerCase();
    if (p === 'continuo' || p === 'sempre') return 1.0;
    if (!Number.isFinite(Number(stem.peakHour)) && !Number.isFinite(Number(stem.recordedHour))) {
      return 1.0;
    }
    var targetHr = Number.isFinite(Number(stem.peakHour)) ? Number(stem.peakHour) : Number(stem.recordedHour);
    var hr = Number.isFinite(Number(sunHour)) ? Number(sunHour) : 15.5;
    var diff = Math.abs(((hr - targetHr + 36) % 24) - 12); // shortest circular distance on 24h clock? Wait:
    var rawDiff = Math.abs(hr - targetHr) % 24;
    diff = rawDiff > 12 ? (24 - rawDiff) : rawDiff;
    var halfW = Number(stem.hourWindowHalfWidth) > 0 ? Number(stem.hourWindowHalfWidth) : 4.5;
    // Gaussian-smooth bell: 1.0 at peakHour, ~0.5 at ±halfW, smooth floor 0.08 far outside window
    var bell = Math.exp(-0.693147 * Math.pow(diff / halfW, 2));
    return Number(clamp(bell, 0.0, 1.0).toFixed(3));
  }

  /**
   * Returns true ONLY when the listener is actively walking OUTSIDE the Paraíso lot proper
   * toward the kayak dock, basalt dam, or Salto do Rio das Flores waterfall canyon.
   * Inside the lot (x in [2..120], z in [0..60]) or in overview/satellite modes, returns false.
   */
  function isOutsideLotRiverTrailPose(pose) {
    if (!pose || pose.mode !== 'walk') return false;
    var lx = Number(pose.x);
    var lz = Number(pose.z);
    if (!Number.isFinite(lx) || !Number.isFinite(lz)) return false;
    if (lx >= 2.0 && lx <= 120.0 && lz >= 0.0 && lz <= 60.0) return false;
    var towardKayakOrRiver = (lz < 0.0 && lx <= 115.0 && lx >= -420.0);
    var towardDamOrSalto = (lx < -20.0 && lz <= 20.0 && lz >= -200.0);
    return towardKayakOrRiver || towardDamOrSalto;
  }

  /**
   * Compute 3D spatial gain [0..1], stereo pan [-1..+1], air-absorption lowpass cutoff (Hz),
   * and horizontal/3D distance (meters) from listenerPose { x, y, z, yawRad, zoomHalfH, mode }
   * to a soundscape stem.
   */
  function computeSpatialStemMix(stem, listenerPose, sunState, filterState) {
    if (!stem) {
      return { gain: 0, pan: 0, distanceM: Infinity, lowpassHz: 12000, circadian: 0 };
    }
    var filters = filterState || {};
    var pose = listenerPose || { x: 92.0, y: 3.5, z: 22.0, yawRad: 0, mode: 'walk' };
    // Strict zone gate: river/dam/waterfall trail stems play ONLY when walking outside the lot
    // heading toward the kayak dock, basalt dam, or Salto do Rio das Flores!
    if (stem.outsideZone === 'river_dam_salto' && !isOutsideLotRiverTrailPose(pose)) {
      return { gain: 0, pan: 0, distanceM: Infinity, lowpassHz: 12000, circadian: 0, hourlyWeight: 0 };
    }
    var taxon = String(stem.taxonGroup || 'aves').toLowerCase();
    if (taxon === 'aves' && filters.aves === false) {
      return { gain: 0, pan: 0, distanceM: Infinity, lowpassHz: 12000, circadian: 0 };
    }
    if (taxon === 'anfibios' && filters.anfibios === false) {
      return { gain: 0, pan: 0, distanceM: Infinity, lowpassHz: 12000, circadian: 0 };
    }
    if (taxon === 'insetos' && filters.insetos === false) {
      return { gain: 0, pan: 0, distanceM: Infinity, lowpassHz: 12000, circadian: 0 };
    }
    if (taxon === 'agua' && filters.aguaVento === false) {
      return { gain: 0, pan: 0, distanceM: Infinity, lowpassHz: 12000, circadian: 0 };
    }
    var sx = Number.isFinite(Number(stem.mapaX)) ? Number(stem.mapaX) : 92.0;
    var sz = Number.isFinite(Number(stem.mapaY)) ? Number(stem.mapaY) : 22.0;
    var sy = Number.isFinite(Number(stem.elevM)) ? Number(stem.elevM) : 2.8;

    var lx = Number.isFinite(Number(pose.x)) ? Number(pose.x) : 92.0;
    var lz = Number.isFinite(Number(pose.z)) ? Number(pose.z) : 22.0;
    var ly = Number.isFinite(Number(pose.y)) ? Number(pose.y) : 3.2;

    var dx = sx - lx;
    var dy = sy - ly;
    var dz = sz - lz;
    var dist3d = Math.hypot(dx, dy, dz);

    // In overview modes (Diorama zoomed out or 2D Satellite), widen reference radius slightly
    // so visitors hear a gentle lot panorama that focuses tightly as they zoom in or walk!
    var baseRef = Number(stem.refDistM) > 0 ? Number(stem.refDistM) : 14.0;
    var overviewScale = 1.0;
    if (pose.mode === 'diorama' && Number(pose.zoomHalfH) > 12) {
      overviewScale = clamp(Number(pose.zoomHalfH) / 12.0, 1.0, 2.2);
    } else if (pose.mode === 'satellite') {
      var satZoom = Number(pose.satelliteZoom) || 1.0;
      overviewScale = satZoom < 1.6 ? 2.1 : clamp(2.4 / satZoom, 0.95, 1.8);
    }
    var refDist = baseRef * overviewScale;

    var sunHr = sunState && Number.isFinite(Number(sunState.hour)) ? Number(sunState.hour) : 15.5;
    var sunEl = sunState && Number.isFinite(Number(sunState.elevationDeg)) ? Number(sunState.elevationDeg) : 28.0;
    var circadian = computeCircadianWeight(stem.periodoAtivo, sunHr, sunEl);
    var hourlyWeight = computeHourlyActivityWeight(stem, sunHr);
    var liveRecordingBoost = stem.originType === 'paraiso_live_recording' ? 1.18 : 1.0;

    var distAtten = 1.0 / (1.0 + Math.pow(dist3d / refDist, 1.85));
    var gain = clamp(circadian * hourlyWeight * distAtten * liveRecordingBoost, 0, 1);

    // Stereo azimuth relative to walker heading yawRad (0 rad looks toward -Z in walk engine, +X is right ear)
    var horizDist = Math.hypot(dx, dz);
    var pan = 0;
    if (horizDist > 0.35) {
      var yaw = Number(pose.yawRad) || 0;
      // In lote-3d-diorama.js walk camera: forward = (sin(yaw), -cos(yaw)), right = (cos(yaw), sin(yaw))
      var rightX = Math.cos(yaw);
      var rightZ = Math.sin(yaw);
      var rawDot = (dx * rightX + dz * rightZ) / horizDist;
      var panSpread = pose.mode === 'walk' ? 0.88 : 0.55;
      pan = clamp(rawDot * panSpread, -0.92, 0.92);
    }

    var lowpassHz = Math.round(clamp(2600 + 14500 * distAtten, 2400, 17500));

    return {
      gain: Number(gain.toFixed(4)),
      pan: Number(pan.toFixed(3)),
      distanceM: Number(dist3d.toFixed(1)),
      lowpassHz: lowpassHz,
      circadian: circadian,
      hourlyWeight: hourlyWeight
    };
  }

  // Pentatonic frequencies (Hz) tuned to Ateliê Wooden Slit Drum & Bamboo Ukulele
  // Day: Warm D Major Pentatonic (D3, F#3, A3, B3, D4, E4, F#4, A4)
  // Night: Contemplative B Minor / Lydian Nocturne (B2, D3, F#3, A3, B3, C#4, D4, F#4)
  var DAY_ATELIE_NOTES_HZ = [146.83, 185.00, 220.00, 246.94, 293.66, 329.63, 369.99, 440.00];
  var NIGHT_ATELIE_NOTES_HZ = [123.47, 146.83, 185.00, 220.00, 246.94, 277.18, 293.66, 369.99];

  var ATELIE_COORDS = { x: 63.4, y: 2.8, z: 11.2 };
  var POND_COORDS = { x: 98.1, y: 1.8, z: 10.1 };

  function createEngine(options) {
    var opts = options || {};
    var stems = Array.isArray(opts.stems) ? opts.stems.slice() : [];
    var themes = Array.isArray(opts.themes) ? opts.themes.slice() : [];
    var activeThemeId = 'spatial-auto';
    var getListenerPose = typeof opts.getListenerPose === 'function'
      ? opts.getListenerPose
      : function () { return { x: 92.0, y: 3.5, z: 22.0, yawRad: 0, mode: 'satellite' }; };
    var getSunState = typeof opts.getSunState === 'function'
      ? opts.getSunState
      : function () { return { hour: 15.5, elevationDeg: 28.0, isNight: false }; };
    var onVoicesChanged = typeof opts.onVoicesChanged === 'function' ? opts.onVoicesChanged : null;

    var ctx = null;
    var masterGain = null;
    var waterGain = null;
    var waterPanner = null;
    var waterSource = null;

    var enabled = false;
    var masterVolume = 0.72;
    var filterState = {
      aves: true,
      anfibios: true,
      insetos: true,
      musicaAtelie: true,
      aguaVento: true
    };

    var bufferCache = {};
    var loadingPromises = {};
    var nextStemPlayAt = {};
    var activeVoicesMap = {};
    var schedulerTimer = null;
    var nextMusicNoteAt = 0;
    var musicStepIdx = 0;

    function ensureContext() {
      if (ctx) return ctx;
      var AudioCtx = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = masterVolume;
      masterGain.connect(ctx.destination);
      setupPondWaterLayer();
      return ctx;
    }

    function setupPondWaterLayer() {
      if (!ctx || waterSource) return;
      // Create a 3-second seamless filtered pink-noise buffer for Lago de Pedra Basalto water & bamboo breeze
      var sr = ctx.sampleRate;
      var len = sr * 3;
      var buf = ctx.createBuffer(1, len, sr);
      var data = buf.getChannelData(0);
      var b0 = 0, b1 = 0, b2 = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.0990460;
        b1 = 0.96300 * b1 + white * 0.2965164;
        b2 = 0.57000 * b2 + white * 1.0526913;
        var env = 0.78 + 0.22 * Math.sin((i / len) * Math.PI * 4);
        data[i] = (b0 + b1 + b2 + white * 0.18) * 0.045 * env;
      }

      var bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 680;
      bandpass.Q.value = 0.65;

      waterGain = ctx.createGain();
      waterGain.gain.value = 0.0;

      if (ctx.createStereoPanner) {
        waterPanner = ctx.createStereoPanner();
        bandpass.connect(waterPanner);
        waterPanner.connect(waterGain);
      } else {
        bandpass.connect(waterGain);
      }
      waterGain.connect(masterGain);

      waterSource = ctx.createBufferSource();
      waterSource.buffer = buf;
      waterSource.loop = true;
      waterSource.connect(bandpass);
      waterSource.start(0);
    }

    function loadStemBuffer(stem) {
      if (!ctx || !stem || !stem.audioUrl) return Promise.resolve(null);
      if (bufferCache[stem.id]) return Promise.resolve(bufferCache[stem.id]);
      if (loadingPromises[stem.id]) return loadingPromises[stem.id];

      loadingPromises[stem.id] = fetch(stem.audioUrl)
        .then(function (resp) {
          if (!resp.ok) throw new Error('HTTP ' + resp.status);
          return resp.arrayBuffer();
        })
        .then(function (arr) {
          return ctx.decodeAudioData(arr);
        })
        .then(function (decoded) {
          bufferCache[stem.id] = decoded;
          return decoded;
        })
        .catch(function () {
          delete loadingPromises[stem.id];
          return null;
        });

      return loadingPromises[stem.id];
    }

    function triggerWildlifeStem(stem, mix, isPreview) {
      if (!ctx) return;
      loadStemBuffer(stem).then(function (buffer) {
        if (!buffer || (!enabled && !isPreview)) return;
        var now = ctx.currentTime;
        var src = ctx.createBufferSource();
        src.buffer = buffer;
        src.playbackRate.value = isPreview ? 1.0 : (0.965 + Math.random() * 0.07);

        var filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = isPreview ? 17500 : mix.lowpassHz;

        var gainNode = ctx.createGain();
        var targetGain = isPreview ? 0.85 : clamp(mix.gain * 0.88, 0.03, 0.9);
        gainNode.gain.setValueAtTime(0.001, now);
        gainNode.gain.exponentialRampToValueAtTime(targetGain, now + 0.18);

        src.connect(filter);
        if (ctx.createStereoPanner) {
          var panner = ctx.createStereoPanner();
          panner.pan.setValueAtTime(isPreview ? 0 : mix.pan, now);
          filter.connect(panner);
          panner.connect(gainNode);
        } else {
          filter.connect(gainNode);
        }
        gainNode.connect(masterGain);

        var dur = buffer.duration / src.playbackRate.value;
        activeVoicesMap[stem.id] = {
          id: stem.id,
          nomePopular: stem.nomePopular,
          nomeCientifico: stem.nomeCientifico,
          taxonGroup: stem.taxonGroup,
          periodoAtivo: stem.periodoAtivo,
          distanceM: mix.distanceM,
          expiresAt: Date.now() + Math.round(dur * 1000)
        };
        emitActiveVoices();

        src.onended = function () {
          if (activeVoicesMap[stem.id] && Date.now() >= activeVoicesMap[stem.id].expiresAt - 120) {
            delete activeVoicesMap[stem.id];
            emitActiveVoices();
          }
        };
        src.start(now);
      });
    }

    /**
     * Synthesizes a single organic note from the Ateliê Wooden Slit Drum (Tambor de Língua)
     * or Bamboo Ukulele, blended softly as background harmony.
     */
    function triggerAtelieInstrumentNote(pose, sun) {
      if (!ctx || !enabled || !filterState.musicaAtelie) return;
      var now = ctx.currentTime;
      var isNight = Boolean(sun && (sun.isNight || sun.elevationDeg < 0));
      var scale = isNight ? NIGHT_ATELIE_NOTES_HZ : DAY_ATELIE_NOTES_HZ;

      // Melodic walk across the pentatonic tongues
      var stepChoices = [0, 1, 2, 4, 3, 5, 2, 6, 4, 7, 5, 3];
      var noteIdx = stepChoices[musicStepIdx % stepChoices.length];
      musicStepIdx += (Math.random() < 0.35 ? 2 : 1);
      var freq = scale[noteIdx % scale.length];
      var isUkulelePluck = (musicStepIdx % 3 === 0);

      // Gentle global presence (0.11) + spatial bloom up to 0.30 when walking near Ateliê (63.4, 11.2)
      var dAtelie = Math.hypot(ATELIE_COORDS.x - (pose.x || 92), ATELIE_COORDS.z - (pose.z || 22));
      var nearBoost = 1.0 / (1.0 + Math.pow(dAtelie / 20.0, 1.6));
      var noteGain = 0.055 + 0.11 * nearBoost;

      var oscFund = ctx.createOscillator();
      var oscOver = ctx.createOscillator();
      oscFund.type = isUkulelePluck ? 'triangle' : 'sine';
      oscOver.type = 'sine';
      oscFund.frequency.setValueAtTime(freq, now);
      oscOver.frequency.setValueAtTime(isUkulelePluck ? freq * 3.0 : freq * 2.0, now);

      var lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(isUkulelePluck ? 1950 : 1150, now);
      lp.frequency.exponentialRampToValueAtTime(340, now + 1.8);

      var env = ctx.createGain();
      var overGain = ctx.createGain();
      overGain.gain.setValueAtTime(isUkulelePluck ? 0.16 : 0.24, now);
      overGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

      var decayS = isUkulelePluck ? 1.55 : 2.35;
      env.gain.setValueAtTime(0.0008, now);
      env.gain.linearRampToValueAtTime(noteGain, now + (isUkulelePluck ? 0.012 : 0.022));
      env.gain.exponentialRampToValueAtTime(0.0008, now + decayS);

      oscFund.connect(lp);
      oscOver.connect(overGain);
      overGain.connect(lp);

      if (ctx.createStereoPanner) {
        var panNode = ctx.createStereoPanner();
        var atelieMix = computeSpatialStemMix(
          { mapaX: ATELIE_COORDS.x, mapaY: ATELIE_COORDS.z, elevM: ATELIE_COORDS.y, refDistM: 22, periodoAtivo: isNight ? 'noturno' : 'diurno' },
          pose,
          sun,
          {}
        );
        panNode.pan.setValueAtTime(atelieMix.pan * 0.65, now);
        lp.connect(panNode);
        panNode.connect(env);
      } else {
        lp.connect(env);
      }
      env.connect(masterGain);

      oscFund.start(now);
      oscOver.start(now);
      oscFund.stop(now + decayS + 0.05);
      oscOver.stop(now + decayS + 0.05);
    }

    function tickScheduler() {
      if (!enabled || !ctx) return;
      var nowMs = Date.now();
      var pose = getListenerPose() || { x: 92, y: 3.5, z: 22, yawRad: 0, mode: 'satellite' };
      var sun = getSunState() || { hour: 15.5, elevationDeg: 28, isNight: false };

      // 1. Update continuous Lago de Pedra Basalto water & breeze spatial bed
      if (waterGain) {
        if (filterState.aguaVento) {
          var pondMix = computeSpatialStemMix(
            { mapaX: POND_COORDS.x, mapaY: POND_COORDS.z, elevM: POND_COORDS.y, refDistM: 17.5, periodoAtivo: sun.isNight ? 'noturno' : 'diurno' },
            pose,
            sun,
            {}
          );
          var targetWater = clamp(0.05 + pondMix.gain * 0.42, 0.03, 0.45);
          waterGain.gain.setTargetAtTime(targetWater, ctx.currentTime, 0.35);
          if (waterPanner) waterPanner.pan.setTargetAtTime(pondMix.pan, ctx.currentTime, 0.35);
        } else {
          waterGain.gain.setTargetAtTime(0.0, ctx.currentTime, 0.2);
        }
      }

      // 2. Schedule organic Ateliê Slit Drum & Bamboo Ukulele background notes
      if (filterState.musicaAtelie && nowMs >= nextMusicNoteAt) {
        triggerAtelieInstrumentNote(pose, sun);
        var baseBeatMs = (sun && sun.isNight) ? 2350 : 1750;
        nextMusicNoteAt = nowMs + baseBeatMs + Math.round(Math.random() * 1400);
      }

      // 3. Schedule spatial wildlife calls from real stems (or prioritize selected realistic background theme)
      var pinnedTheme = activeThemeId !== 'spatial-auto'
        ? themes.find(function (t) { return t && t.id === activeThemeId && t.stemId; })
        : null;
      var candidates = [];
      for (var i = 0; i < stems.length; i++) {
        var st = stems[i];
        var mix = computeSpatialStemMix(st, pose, sun, filterState);
        var outsideBlocked = st.outsideZone === 'river_dam_salto' && !isOutsideLotRiverTrailPose(pose);
        if (pinnedTheme && st.id === pinnedTheme.stemId && !outsideBlocked) {
          mix = Object.assign({}, mix, { gain: 0.92, lowpassHz: 17500, distanceM: 0 });
        }
        if (mix.gain >= 0.045) {
          candidates.push({ stem: st, mix: mix, isPinnedTheme: Boolean(pinnedTheme && st.id === pinnedTheme.stemId) });
        }
      }
      candidates.sort(function (a, b) {
        if (a.isPinnedTheme !== b.isPinnedTheme) return a.isPinnedTheme ? -1 : 1;
        return b.mix.gain - a.mix.gain;
      });

      // Cap concurrent wildlife voices to 4 clearest nearby species so the mix stays crystalline
      var activeCount = Object.keys(activeVoicesMap).length;
      for (var c = 0; c < candidates.length && activeCount < 4; c++) {
        var item = candidates[c];
        var sid = item.stem.id;
        var dueAt = nextStemPlayAt[sid] || 0;
        if (nowMs >= dueAt && !activeVoicesMap[sid]) {
          triggerWildlifeStem(item.stem, item.mix, false);
          activeCount += 1;
          var range = Array.isArray(item.stem.intervalRangeS) ? item.stem.intervalRangeS : [8, 16];
          var minS = item.isPinnedTheme ? Math.max(3.5, (Number(item.stem.durationS) || 10) - 1.2) : (Number(range[0]) || 8);
          var maxS = item.isPinnedTheme ? (minS + 0.6) : (Number(range[1]) || 16);
          var waitMs = (minS + Math.random() * Math.max(0.2, maxS - minS)) * 1000;
          nextStemPlayAt[sid] = nowMs + Math.round(waitMs);
        }
      }

      emitActiveVoices();
    }

    function emitActiveVoices() {
      if (!onVoicesChanged) return;
      var nowMs = Date.now();
      var list = [];
      var keys = Object.keys(activeVoicesMap);
      for (var i = 0; i < keys.length; i++) {
        var v = activeVoicesMap[keys[i]];
        if (v && v.expiresAt > nowMs) {
          list.push(v);
        } else {
          delete activeVoicesMap[keys[i]];
        }
      }
      list.sort(function (a, b) { return a.distanceM - b.distanceM; });
      onVoicesChanged(list);
    }

    function start() {
      var audioCtx = ensureContext();
      if (!audioCtx) return false;
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      enabled = true;
      if (masterGain) {
        masterGain.gain.setTargetAtTime(masterVolume, audioCtx.currentTime, 0.15);
      }
      // Stagger initial vocalizations gently over the first 0.2..4.5s so opening feels alive immediately
      var nowMs = Date.now();
      for (var i = 0; i < stems.length; i++) {
        nextStemPlayAt[stems[i].id] = nowMs + Math.round((i % 4) * 950 + Math.random() * 700);
      }
      nextMusicNoteAt = nowMs + 300;
      if (!schedulerTimer) {
        schedulerTimer = setInterval(tickScheduler, 550);
      }
      tickScheduler();
      return true;
    }

    function stop() {
      enabled = false;
      if (schedulerTimer) {
        clearInterval(schedulerTimer);
        schedulerTimer = null;
      }
      if (ctx && masterGain) {
        masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.18);
      }
      activeVoicesMap = {};
      emitActiveVoices();
    }

    function toggle() {
      if (enabled) {
        stop();
        return false;
      }
      return start();
    }

    function setVolume(val) {
      masterVolume = clamp(Number(val) || 0, 0, 1);
      if (ctx && masterGain && enabled) {
        masterGain.gain.setTargetAtTime(masterVolume, ctx.currentTime, 0.08);
      }
    }

    function setLayerEnabled(layerKey, isOn) {
      if (Object.prototype.hasOwnProperty.call(filterState, layerKey)) {
        filterState[layerKey] = Boolean(isOn);
        if (enabled) tickScheduler();
      }
    }

    function playStemPreview(stemId) {
      var audioCtx = ensureContext();
      if (!audioCtx) return false;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      if (masterGain && !enabled) {
        masterGain.gain.setValueAtTime(masterVolume, audioCtx.currentTime);
      }
      for (var i = 0; i < stems.length; i++) {
        if (stems[i].id === stemId) {
          triggerWildlifeStem(stems[i], { gain: 0.9, pan: 0, distanceM: 0, lowpassHz: 17500 }, true);
          return true;
        }
      }
      return false;
    }

    function setBackgroundTheme(themeId) {
      var nextId = String(themeId || 'spatial-auto');
      var found = themes.find(function (t) { return t && t.id === nextId; });
      activeThemeId = found ? found.id : 'spatial-auto';
      if (found && found.stemId) {
        nextStemPlayAt[found.stemId] = 0;
      }
      if (enabled) tickScheduler();
      return activeThemeId;
    }

    return {
      start: start,
      stop: stop,
      toggle: toggle,
      isEnabled: function () { return enabled; },
      setVolume: setVolume,
      getVolume: function () { return masterVolume; },
      setLayerEnabled: setLayerEnabled,
      getFilterState: function () { return Object.assign({}, filterState); },
      setBackgroundTheme: setBackgroundTheme,
      getBackgroundTheme: function () { return activeThemeId; },
      getThemes: function () { return themes.slice(); },
      playStemPreview: playStemPreview,
      refreshNow: tickScheduler
    };
  }

  return {
    computeCircadianWeight: computeCircadianWeight,
    computeHourlyActivityWeight: computeHourlyActivityWeight,
    isOutsideLotRiverTrailPose: isOutsideLotRiverTrailPose,
    computeSpatialStemMix: computeSpatialStemMix,
    DAY_ATELIE_NOTES_HZ: DAY_ATELIE_NOTES_HZ,
    NIGHT_ATELIE_NOTES_HZ: NIGHT_ATELIE_NOTES_HZ,
    createEngine: createEngine
  };
});
