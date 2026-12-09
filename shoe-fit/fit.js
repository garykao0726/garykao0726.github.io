/* 林果試鞋小幫手：尺寸推估邏輯（不碰畫面，可用 node 測試） */
(function (root) {
  'use strict';
  var D = (typeof module !== 'undefined' && module.exports) ? require('./fit-data.js') : root.FIT_DATA;

  var FOOT_ADJ = { slim: -0.25, mid: 0, wide: 0.25 };
  var INSTEP_ADJ = { low: -0.25, mid: 0, high: 0.25 };
  var EU_PER_UK = 1.3; // 1 個 UK 號約 1.3 個歐碼（官網對照表平均）

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function avg(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }

  function chartFor(model) {
    if (model.id === '1702') return D.CHARTS.w1702;
    return model.g === 'w' ? D.CHARTS.women : D.CHARTS.men;
  }
  // 在對照表上線性內插：from/to 是欄位索引 0=UK 1=EU 2=JP；同一個 from 值有多列時取平均
  function interp(chart, x, from, to) {
    var pts = {};
    chart.forEach(function (r) { (pts[r[from]] = pts[r[from]] || []).push(r[to]); });
    var xs = Object.keys(pts).map(Number).sort(function (a, b) { return a - b; });
    var y = xs.map(function (k) { return avg(pts[k]); });
    var i = 0;
    while (i < xs.length - 2 && x > xs[i + 1]) i++;
    return y[i] + (y[i + 1] - y[i]) * (x - xs[i]) / (xs[i + 1] - xs[i]);
  }

  // 夥伴試穿紀錄：回傳 { offset, n }，offset = 實穿尺碼 − 球鞋 cm（已扣掉腳型影響）
  function trialStats(key) {
    var t = D.TRIALS[key];
    if (!t) return null;
    var people = t.g === 'w' ? D.WOMEN : D.MEN, base = t.g === 'w' ? 17 : 18;
    var scale = t.unit === 'EU' ? EU_PER_UK : 1;
    var offs = [];
    people.forEach(function (p, i) {
      if (t.v[i] == null) return;
      offs.push(t.v[i] - (p.us + base) - FOOT_ADJ[p.foot] * scale);
    });
    return { offset: avg(offs), n: offs.length, unit: t.unit };
  }

  // 球鞋尺寸相近的夥伴實穿
  function similarTrials(model, cm, limit) {
    var t = D.TRIALS[model.trial];
    if (!t) return [];
    var people = t.g === 'w' ? D.WOMEN : D.MEN, base = t.g === 'w' ? 17 : 18;
    return people.map(function (p, i) { return { cm: p.us + base, foot: p.foot, size: t.v[i], unit: t.unit }; })
      .filter(function (r) { return r.size != null && Math.abs(r.cm - cm) <= 1; })
      .sort(function (a, b) { return Math.abs(a.cm - cm) - Math.abs(b.cm - cm); })
      .slice(0, limit || 3);
  }

  function footShape(input) {
    var s = FOOT_ADJ[input.width || 'mid'] + INSTEP_ADJ[input.instep || 'mid'];
    return clamp(s, -0.5, 0.5);
  }

  function pickSizes(sizes, raw, preferUp) {
    var order = sizes.slice().sort(function (a, b) {
      var d = Math.abs(a - raw) - Math.abs(b - raw);
      if (Math.abs(d) > 1e-6) return d;
      return preferUp ? b - a : a - b;
    });
    var primary = order[0];
    var other = sizes.filter(function (s) { return raw >= primary ? s > primary : s < primary; })
      .sort(function (a, b) { return Math.abs(a - primary) - Math.abs(b - primary); })[0];
    if (other === undefined) other = order[1];
    return { primary: primary, backup: other };
  }

  // input: { cm: 球鞋標示 cm, sneakerGender: 'm'|'w', footCm?, width, instep }
  function recommend(model, input) {
    if (model.type === 'slipper') return recommendSlipper(model, input);
    var cm = Number(input.cm) || 0, footCm = Number(input.footCm) || 0;
    if (!cm && !footCm) return null;

    var eu = model.unit === 'EU', scale = eu ? EU_PER_UK : 1, chart = chartFor(model);
    var toUnit = function (uk) { return eu ? interp(chart, uk, 0, 1) : uk; };
    var halfCut = model.half ? 0.5 : 0;
    var sources = [];

    var stats = trialStats(model.trial);
    if (stats && cm) {
      var v = cm + stats.offset; // offset 的單位跟該楦型紀錄相同
      if (eu && stats.unit === 'UK') v = toUnit(v);
      v += model.shift * scale;
      sources.push({ key: 'trial', label: '夥伴試穿紀錄（' + stats.n + ' 人）', value: v, weight: model.g === 'w' ? 1 : 2 });
    }
    if (cm) {
      var uk = (model.g === 'w' ? cm - 20 : cm - 19.25) - halfCut;
      sources.push({ key: 'sneaker', label: '官網球鞋換算' + (halfCut ? '（寬楦減半號）' : ''), value: toUnit(uk), weight: 1 });
    }
    if (footCm) {
      var ukF = interp(chart, footCm, 2, 0) - halfCut;
      sources.push({ key: 'foot', label: '官網腳長對照' + (halfCut ? '（寬楦減半號）' : ''), value: toUnit(ukF), weight: 1.5 });
    }

    var sum = 0, w = 0;
    sources.forEach(function (s) { sum += s.value * s.weight; w += s.weight; });
    var raw = sum / w + footShape(input) * scale;

    var min = Math.min.apply(null, model.sizes), max = Math.max.apply(null, model.sizes);
    var step = eu ? 1 : 0.5;
    var outOfRange = raw > max + step ? 'big' : raw < min - step ? 'small' : '';
    var pick = pickSizes(model.sizes, raw, footShape(input) > 0);

    var vals = sources.map(function (s) { return s.value; });
    var spread = (Math.max.apply(null, vals) - Math.min.apply(null, vals)) / scale;
    var confidence = !stats || !cm ? 'chart' : (model.est || spread > 0.75) ? 'mid' : 'high';

    return {
      kind: 'shoe', unit: model.unit, raw: raw, primary: pick.primary, backup: pick.backup,
      outOfRange: outOfRange, confidence: confidence, spread: spread,
      sources: sources.map(function (s) { return { key: s.key, label: s.label, value: s.value }; }),
      similar: cm ? similarTrials(model, cm, 3) : []
    };
  }

  // 已經有一雙林果皮鞋（known 這款、穿 size 這個碼）：反推「等同多大的球鞋 cm」，
  // 之後直接丟進 recommend 就能換算成別款。用二分法找出讓 known 款算出 size 的 cm（腳寬、腳背一起算進去，不重複加）。
  function equivCm(known, size, input) {
    if (!known || known.type === 'slipper' || !isFinite(size)) return 0;
    var lo = 18, hi = 34, o = { width: input.width, instep: input.instep };
    for (var k = 0; k < 40; k++) {
      var mid = (lo + hi) / 2;
      o.cm = mid;
      if (recommend(known, o).raw < size) lo = mid; else hi = mid;
    }
    return Math.round(((lo + hi) / 2) * 100) / 100;
  }

  function recommendSlipper(model, input) {
    var cm = Number(input.cm) || 0, footCm = Number(input.footCm) || 0;
    if (!cm && !footCm) return null;
    var estimated = !footCm;
    // 夥伴紀錄：男生球鞋標示約比實際腳長多 1.5 cm，女生約多 0.5 cm
    var foot = footCm || cm - (input.sneakerGender === 'w' ? 0.5 : 1.5);
    var t = D.SLIPPER, i = 0;
    while (i < t.length - 1 && foot > t[i][2]) i++;
    if (input.width === 'wide' && i < t.length - 1 && foot >= t[i][2] - 0.25) i++;
    var slimDown = model.id === '2002' && input.width === 'slim' && i > 0;
    if (slimDown) i--;
    var backup = '';
    if (!slimDown) {
      if (i < t.length - 1 && foot >= t[i][2] - 0.5) backup = t[i + 1][0];
      else if (i > 0 && foot <= t[i][1] + 0.5) backup = t[i - 1][0];
    }
    return {
      kind: 'slipper', primary: t[i][0], backup: backup, footCm: foot, estimated: estimated, eur: t[i][3],
      range: t[i][1] + '~' + t[i][2],
      outOfRange: foot > 28.5 ? 'big' : foot < 21 ? 'small' : '', slimDown: slimDown
    };
  }

  function advice(model, input) {
    var tips = [], wide = input.width === 'wide', slim = input.width === 'slim', high = input.instep === 'high';
    var slipper = model.type === 'slipper';
    if (model.note && !(model.id === '2002' && slim)) tips.push(model.note + '。'); // 2002 偏瘦時結果區已說明
    if (!slipper) {
      if (model.width === 'wide') tips.push('這款是寬楦' + (model.half ? '，官網建議比平常的英碼小半號（上面的尺寸已經算進去）' : '') + '。');
      if (model.width === 'narrow') tips.push('這款是窄楦，鞋型修長。' + (wide || high ? '你的腳偏寬或腳背高，請多試大半號，或比較下面的寬楦款。' : '一般或偏瘦腳型穿起來最俐落。'));
      if (slim && model.width === 'wide') tips.push('寬楦對偏瘦的腳可能偏鬆，後跟若會滑動，可加後跟貼，或比較窄楦款。');
      if (slim && model.width !== 'wide') tips.push('偏瘦的腳如果後跟有空隙（走路時襪子往下滑），可在後跟貼後跟貼；建議先穿一天再決定要不要貼。');
      if (wide && model.type !== 'sandal') tips.push('皮革穿久會順著腳型變軟。前掌微緊時，門市可用皮革軟化劑與楦鞋器現場放鬆。');
      if (high) tips.push('腳背高的人，德比鞋（鞋襟打開）通常比牛津鞋好調整。');
      if (input.instep === 'low' && model.type !== 'sandal') tips.push('腳背偏低時，綁帶款可以收緊一些；樂福鞋要特別確認走路時後跟不會脫開。');
      if (wide && model.type === 'dress') tips.push('紳士鞋可做腳寬局部訂製，費用與工期請洽門市（部分楦頭無法訂製）。');
    }
    return tips;
  }

  var TRYON = [
    '傍晚試穿最準，腳在走動一天後會比早上略大。',
    '穿紳士襪或平常要搭的薄襪試，不要穿厚運動襪。',
    '用鞋拔穿鞋，綁好鞋帶後在地毯上走幾步，不要蹲下凹折鞋面。',
    '站著確認：大拇趾根與小趾根被皮革微微包住但不痛，腳跟後面約留一個小指的空隙。'
  ];

  var api = { recommend: recommend, equivCm: equivCm, advice: advice, trialStats: trialStats, interp: interp, chartFor: chartFor, TRYON: TRYON };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FIT = api;
})(this);
