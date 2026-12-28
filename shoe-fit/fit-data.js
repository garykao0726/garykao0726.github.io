/* 林果試鞋小幫手：資料檔（2026-12-08 建立）
 * 資料來源
 *  - 試穿紀錄：Drive《夥伴試穿報告.xlsx》（姓名、身體尺寸已移除，只留球鞋尺寸、腳型分類、各楦型實穿尺碼）
 *  - 尺寸對照與「楦頭較寬減半號」註記：官網各商品頁「尺寸表」圖片
 *  - 寬楦／窄楦分類：官網 /categories/wide-last、/categories/narrow-last
 *  - 型號、販售尺碼、商品連結：官網商品頁
 */
(function (root) {
  'use strict';

  // ---------- 夥伴試穿紀錄 ----------
  // us＝平常球鞋 US；foot＝腳型分類（slim 偏瘦扁／mid 適中／wide 偏寬厚）
  var MEN = [
    { us: 10.5, foot: 'wide' }, { us: 8.5, foot: 'wide' }, { us: 8.75, foot: 'slim' }, { us: 9.5, foot: 'wide' },
    { us: 9.5, foot: 'wide' }, { us: 9.5, foot: 'wide' }, { us: 10.5, foot: 'wide' }, { us: 9.5, foot: 'slim' }
  ];
  var WOMEN = [
    { us: 6.5, foot: 'mid' }, { us: 8, foot: 'slim' }, { us: 7, foot: 'slim' }, { us: 7.25, foot: 'slim' }, { us: 8.5, foot: 'wide' }
  ];
  var N = null;
  // 各楦型實穿尺碼，順序同上面的人員
  var TRIALS = {
    C:   { g: 'm', unit: 'UK', v: [8, 6, 6.5, 8.5, 7.5, 7.5, 8.5, 8] },
    D:   { g: 'm', unit: 'UK', v: [8.5, 6.5, 6.5, 8.5, 8, 8, 9, 8.5] },
    E:   { g: 'm', unit: 'UK', v: [9, 6.5, 7.5, 9, 8.5, 8, 9.5, 9] },
    L:   { g: 'm', unit: 'UK', v: [8.5, 5.5, 6, 8, 7, 7.5, 8.5, 8.5] },
    B59: { g: 'm', unit: 'UK', v: [8, 6, 6, 8, 7, 8, 9, 9] },
    B63: { g: 'm', unit: 'UK', v: [8, 6, 6, 8, 7, 7, 9, 9] },
    M:   { g: 'm', unit: 'UK', v: [8, 6, 6.5, 8.5, 8, 8, 9, 8.5] },
    J:   { g: 'm', unit: 'UK', v: [8.75, 7, 7.5, 9, 8.5, 8.5, 9.5, 9] },
    S75: { g: 'm', unit: 'UK', v: [8.25, 6, 6.5, 8.5, 8, 8, 9.5, 8] },
    S76: { g: 'm', unit: 'UK', v: [8.5, 6.5, 7, 8.5, 8, 8.5, 9.5, 8.5] },
    S77: { g: 'm', unit: 'EU', v: [43, 40, 41, 42, 42, 43, 44, 43] },
    S70: { g: 'm', unit: 'EU', v: [41, N, 38, 40, 40, 40, 43, 40] },
    S78: { g: 'm', unit: 'UK', v: [8, 6, 6, 9, 7, 8, 9, 9] },
    W1612: { g: 'w', unit: 'UK', v: [3.5, 5.5, 5.5, 3.5, 6.5] },
    W1614: { g: 'w', unit: 'UK', v: [3.5, 5, 5, 3.5, 6] },
    W1615: { g: 'w', unit: 'UK', v: [4, 5, 5, 4, 6] },
    W1616: { g: 'w', unit: 'UK', v: [3.5, 5, 5, 3.5, 6] },
    W1618: { g: 'w', unit: 'UK', v: [3, 5, 5, 3, 5.5] },
    W1619: { g: 'w', unit: 'UK', v: [3.5, 5, 5, 3.5, 6] },
    W1621: { g: 'w', unit: 'UK', v: [3.5, 5, 5, 4, N] },
    W1702: { g: 'w', unit: 'EU', v: [37, 39, 40, 38, 39] }
  };

  // ---------- 官網尺寸對照表：[UK, EU, JP(cm)] ----------
  var CHARTS = {
    men: [[3.5,36,22.5],[4,37,23],[4.5,37,23.5],[5,38,24],[5.5,39,24.5],[6,39,25],[6.5,40,25.5],[7,41,26],[7.5,41,26.5],
          [8,42,27],[8.5,42,27],[9,43,27.5],[9.5,44,28],[10,44,28.5],[10.5,45,29],[11,46,29.5],[12,47,30.5],[13,48,31.5]],
    women: [[2,34,22],[2.5,35,22.5],[3,36,23],[3.5,36,23.5],[4,37,24],[4.5,37,24.5],[5,38,25],[5.5,38,25.5],[6,39,26],[6.5,39,26.5],[7,40,27],[8,41,28]],
    w1702: [[2.5,35,22.5],[3,36,23],[3.5,37,23.5],[4,38,24],[4.5,39,24.5],[5,40,25],[5.5,40,25.5]]
  };
  var SLIPPER = [ // 室內拖鞋：[尺寸, 腳長下限, 上限, EUR]
    ['XS', 21, 23, '34~35'], ['S', 23, 25, '36~38'], ['M', 25, 27, '39~41'], ['L', 27, 28, '42~44']
  ];

  // ---------- 型號 ----------
  function range(a, b) { var r = []; for (var x = a; x <= b + 1e-9; x += 0.5) r.push(x); return r; }
  function whole(a, b) { var r = []; for (var x = a; x <= b; x++) r.push(x); return r; }
  var STD = range(4.5, 10), BIG13 = [11, 12, 13];
  var JM = range(5.5, 10.5);
  var BOOT = whole(4, 10), BOOT12 = whole(4, 12);
  var WSTD = [2].concat(range(2.5, 6.5));
  var EU37 = whole(37, 45), EU39 = whole(39, 46);
  var SLIP = ['XS', 'S', 'M', 'L'];

  // 欄位：g 男/女/不分、last 楦型名稱、trial 試穿資料代號、width wide|narrow|std、
  //       half 官網尺寸表註明「減小半號」、type dress|casual|boot|sandal|slipper、est 試穿資料借用說明、shift 借用時的修正
  function M(id, name, g, unit, sizes, slug, o) {
    o = o || {};
    return { id: id, name: name, g: g, unit: unit, sizes: sizes, slug: slug, last: o.last || '', trial: o.trial || '',
      width: o.width || 'std', half: !!o.half, type: o.type || 'dress', est: o.est || '', shift: o.shift || 0, note: o.note || '' };
  }
  var MODELS = [
    // C 楦（典雅圓頭・寬楦）
    M('8602','Wholecut 翼紋縫線牛津鞋','m','UK',range(3.5,10).concat([11,12]),'mshoes8602bk',{last:'C 楦（典雅圓頭）',trial:'C',width:'wide',half:true}),
    M('8605','鑲邊飾線德比鞋','m','UK',range(3.5,10).concat([11,12]),'mshoes8605br',{last:'C 楦（典雅圓頭）',trial:'C',width:'wide',half:true}),
    M('8606','1/4 雕花橫飾牛津鞋','m','UK',STD.concat(BIG13),'mshoes8606lb',{last:'C 楦（典雅圓頭）',trial:'C',width:'wide',half:true}),
    M('8668','鞍部牛津鞋','m','UK',range(3.5,10).concat([11,12]),'mshoes8668-b-rd',{last:'C 楦（典雅圓頭）',trial:'C',width:'wide',half:true}),
    M('8669','3/4 雕花翼紋牛津鞋','m','UK',range(3.5,10).concat([11,12]),'mshoes8669br',{last:'C 楦（典雅圓頭）',trial:'C',width:'wide',half:true}),
    // M 楦（都會雅仕・寬楦）
    M('5201','橫飾雕孔雙扣孟克鞋','m','UK',JM.concat(BIG13),'mshoes5201rd',{last:'M 楦（都會雅仕）',trial:'M',width:'wide',half:true}),
    M('5202','基本德比鞋','m','UK',JM.concat(BIG13),'mshoes5202db',{last:'M 楦（都會雅仕）',trial:'M',width:'wide',half:true}),
    M('5205','雕孔翼紋牛津鞋','m','UK',JM,'mshoesa5205br',{last:'M 楦（都會雅仕）',trial:'M',width:'wide',half:true}),
    M('5208','側鬆緊商務橫飾牛津鞋','m','UK',JM,'mshoes5208lb',{last:'M 楦（都會雅仕）',trial:'M',width:'wide',half:true}),
    M('5211','Essential 經典素面牛津鞋','m','UK',JM,'mshoes5211rb',{last:'M 楦（都會雅仕）',trial:'M',width:'wide',half:true}),
    // J 楦
    M('5107','鋸齒橫飾雕孔德比鞋','m','UK',JM,'mshoes5107co',{last:'J 楦（日式職男）',trial:'J',width:'narrow'}),
    M('5108','經典流線德比鞋','m','UK',JM,'mshoes5108br',{last:'J 楦（日式職男）',trial:'J',width:'narrow'}),
    M('5138','牛津鞋基本款','m','UK',JM.concat(BIG13),'mshoes5138-b-rd',{last:'J 楦（日式職男）',trial:'J'}),
    // E 楦
    M('6201','義式小方頭鵝頸牛津鞋','m','UK',STD,'mshoes6201br',{last:'E 楦（義式方頭）',trial:'E',width:'narrow'}),
    M('6202','V-Front 雕花小方頭德比鞋','m','UK',STD,'mshoes6202bk',{last:'E 楦（義式方頭）',trial:'E',width:'narrow'}),
    // D 楦
    M('8901','雙釦孟克紳士鞋','m','UK',STD.concat(BIG13),'mshoes8901br-1',{last:'D 楦（英式丹迪）',trial:'D',width:'narrow'}),
    M('8902','鵝頸橫飾牛津鞋','m','UK',STD.concat([11,12]),'mshoes8902db',{last:'D 楦（英式丹迪）',trial:'D',width:'narrow'}),
    M('8903','翼紋雕花德比鞋','m','UK',STD.concat([11,12]),'mshoes8903br',{last:'D 楦（英式丹迪）',trial:'D',width:'narrow'}),
    M('8905','基本橫飾德比鞋','m','UK',STD.concat(BIG13),'mshoes8905bk',{last:'D 楦（英式丹迪）',trial:'D',width:'narrow'}),
    M('8906','側彈性 1/2 雕花牛津鞋','m','UK',STD,'mshoes8906br',{last:'D 楦（英式丹迪）',trial:'D'}),
    M('8907','布呂歇爾德比鞋','m','UK',STD,'mshoes8907bk',{last:'D 楦（英式丹迪）',trial:'D',width:'narrow'}),
    // L 楦 樂福
    M('8501','皮革大底便士樂福鞋','m','UK',STD,'mshoes8501bl',{last:'L 楦（經典樂福）',trial:'L',width:'wide',half:true,type:'casual'}),
    M('8503','手工馬克縫馬銜扣樂福鞋','m','UK',STD,'mshoes8503bk',{last:'L 楦（經典樂福）',trial:'L',width:'narrow',type:'casual',est:'試穿紀錄是 8501（寬楦）的，這款為窄楦，已加半號推估',shift:0.5}),
    M('8301','裙飾比利時樂福鞋','m','UK',STD,'mshoes8301gy',{last:'L 楦（經典樂福）',trial:'L',width:'narrow',type:'casual',est:'試穿紀錄是 8501（寬楦）的，這款為窄楦，已加半號推估',shift:0.5}),
    M('8303','雙扣孟克比利時樂福鞋','m','UK',STD,'mshoes8303bl',{last:'L 楦（經典樂福）',trial:'L',width:'narrow',type:'casual',est:'試穿紀錄是 8501（寬楦）的，這款為窄楦，已加半號推估',shift:0.5}),
    M('8701','Vibram 長翼紋雕花德比鞋','m','UK',STD,'mshoes8701lb',{width:'wide'}),
    // 靴
    M('5901','卻爾喜膠底靴','m','UK',BOOT12,'mboots5901bbk-1',{last:'靴楦（59）',trial:'B59',type:'boot'}),
    M('5902','查卡膠底靴','m','UK',BOOT12,'mboots5902lb',{last:'靴楦（59）',trial:'B59',type:'boot'}),
    M('6309','雙扣孟克皮革大底短靴','m','UK',BOOT,'mboots6309bk',{last:'皮底靴楦（63）',trial:'B63',type:'boot'}),
    M('6310','ONE CUT 全裁片卻爾喜皮底靴','m','UK',BOOT,'mboots6310br',{last:'皮底靴楦（63）',trial:'B63',type:'boot'}),
    M('7801','Vibram 全裁片卻爾喜靴','m','UK',BOOT,'mboots7801co',{last:'78 系列',trial:'S78',type:'boot'}),
    M('7802','Flap Crest Vibram 查卡靴','m','UK',BOOT,'mboots7802br',{last:'78 系列',trial:'S78',type:'boot',est:'試穿紀錄是 7801 的，這款是推估'}),
    // 休閒
    M('7508','Combo 手作皮革休閒鞋','m','UK',range(5,10).concat([11,12]),'mshoes7508rd',{last:'75 系列 Combo',trial:'S75',type:'casual'}),
    M('7512','Combo 雙縫線休閒德比鞋','m','UK',range(5,10).concat([11,12]),'mshoes7512gy',{last:'75 系列 Combo',trial:'S75',type:'casual',half:true,width:'wide'}),
    M('7513','Combo 雙縫線橫飾休閒德比鞋','m','UK',range(5,10),'mshoes7513lb',{last:'75 系列 Combo',trial:'S75',type:'casual'}),
    M('7551','Bookbinder 便士樂福鞋','m','EU',EU39,'mshoes7551bk',{last:'75 系列 Combo',trial:'S75',type:'casual'}),
    M('7601','Blucher 雷根底德比鞋','m','UK',range(5,10),'mshoes7601bk',{last:'76 系列 雷根底',trial:'S76',type:'casual',half:true,width:'wide'}),
    M('7602','U-Tip 馬克縫雷根底德比鞋','m','UK',range(5,10),'mshoes7602br',{last:'76 系列 雷根底',trial:'S76',type:'casual',half:true,width:'wide'}),
    M('7603','虎骨扣雷根底軍靴','m','UK',BOOT,'mshoes7603br',{last:'76 系列 雷根底',trial:'S76',type:'boot'}),
    M('7605','輕量雷根底便士樂福鞋','m','UK',range(5,10),'mshoes7605bk',{last:'76 系列 雷根底',trial:'S76',type:'casual'}),
    M('7606','輕量雷根底流蘇樂福鞋','m','UK',range(5,10),'mshoes7606br',{last:'76 系列 雷根底',trial:'S76',type:'casual'}),
    M('7702','XV1 經典休閒鞋（男款）','m','EU',EU39,'mshoes7702mk',{last:'77 系列 XV',trial:'S77',type:'casual'}),
    M('7703','XV-S 馬克縫單線休閒鞋','m','EU',EU39,'mshoes7703bk',{last:'77 系列 XV',trial:'S77',type:'casual'}),
    M('7751','XVL 麂皮威尼斯樂福鞋','m','EU',EU39,'mshoes7751kh',{last:'77 系列 XV',trial:'S77',type:'casual'}),
    M('7752','XVB 經典三孔帆船鞋','m','EU',EU39,'mshoes7752gy',{last:'77 系列 XV',trial:'S77',type:'casual',half:true,width:'wide',est:'試穿紀錄是 77 系列其他鞋款的，這款是推估'}),
    M('7005','馬克縫雙孔帆船鞋','m','EU',EU37,'mshoes7005br',{last:'70 系列 Light',trial:'S70',type:'casual',half:true,width:'wide',note:'版型偏大，腳板較窄建議小一碼'}),
    M('7006','馬克縫反毛皮樂福鞋','m','EU',EU37,'mshoes7006gy',{last:'70 系列 Light',trial:'S70',type:'casual',half:true,width:'wide',note:'版型偏大，腳板較窄建議小一碼'}),
    M('7301','UH Dr.Sole 翼紋雕花德比休閒鞋','m','UK',range(5,10),'mshoes7301bk',{last:'UH 系列',type:'casual'}),
    M('7302','UH Dr.Sole U 型馬克縫袋鼠鞋','m','UK',range(5,10),'mshoes7302bk',{last:'UH 系列',type:'casual'}),
    M('7303','UH Dr.Sole 麂皮沙漠靴','m','UK',BOOT,'mshoes7303br',{last:'UH 系列',type:'boot'}),
    M('7305','UH Dr.Sole Logger 工作靴','m','UK',BOOT,'mshoes7305bk',{last:'UH 系列',type:'boot'}),
    M('2101','Combo 馬蹄釦雙條帶涼鞋','m','UK',whole(5,10),'mshoes2101br',{type:'sandal'}),
    M('2201','Vibram 鏤空編織漁夫涼鞋','m','UK',whole(5,10),'mshoes2201bk',{type:'sandal'}),
    // 女鞋
    M('1612','鞍片流蘇樂福鞋','w','UK',WSTD,'wshoes1612br',{last:'W 楦',trial:'W1612',type:'casual'}),
    M('1614','橫飾鋸齒雙扣孟克鞋','w','UK',WSTD,'wshoes1614co',{last:'W 楦',trial:'W1614'}),
    M('1615','雕孔卻爾喜皮底女靴','w','UK',[2,3,4,5,6],'wboots1615bk',{last:'W 楦 靴款',trial:'W1615',type:'boot'}),
    M('1616','流蘇飾片德比女鞋','w','UK',WSTD,'wshoes1616rd',{last:'W 楦',trial:'W1616'}),
    M('1617','皮革大底德比踝靴','w','UK',[2,3,4,5,6],'wboots1617wh',{last:'W 楦 靴款',trial:'W1615',type:'boot'}),
    M('1618','皮革大底便士樂福女鞋','w','UK',WSTD,'wshoes1618wh',{trial:'W1618',type:'casual'}),
    M('1619','簡約全素面皮革大底牛津鞋','w','UK',WSTD,'wshoes1619bk',{last:'W 楦',trial:'W1619'}),
    M('1621','經典皮革大底瑪莉珍鞋','w','UK',WSTD,'wshoes1621lb',{last:'W 楦',trial:'W1621',type:'casual'}),
    M('1702','XV1 皮革休閒鞋（女款）','w','EU',whole(35,40),'wshoes1702mk',{trial:'W1702',type:'casual'}),
    M('1503','虎骨扣雷根底女軍靴','w','UK',[3,4,5],'wboots1503bk',{last:'A 楦',type:'boot'}),
    M('1505','輕量雷根底便士樂福女鞋','w','UK',range(2.5,5.5),'wshoes1505bk',{last:'A 楦',type:'casual'}),
    M('1802','馬銜扣中跟樂福女鞋','w','UK',WSTD.concat([7,8]),'wshoes1802bk-1',{last:'W 楦 中跟',type:'casual'}),
    M('1803','T-Bar 雕花中跟瑪莉珍鞋','w','UK',WSTD,'wshoes1803rd',{last:'W 楦 中跟'}),
    // 室內拖鞋
    M('2001','蠟感牛皮皮底室內拖鞋（閉口）','u','S',SLIP,'mshoesn2001bk',{type:'slipper'}),
    M('2002','蠟感牛皮皮底室內拖鞋（開口）','u','S',SLIP,'mshoesn2002bl',{type:'slipper',note:'偏瘦長腳型，可以減一個尺碼穿著'}),
    M('2005','牛皮膠底室內拖鞋（閉口）','u','S',SLIP,'mshoesn2005br',{type:'slipper'}),
    M('2006','牛皮膠底室內拖鞋（開口）','u','S',SLIP,'mshoesn2006br',{type:'slipper'})
  ];

  var data = { MEN: MEN, WOMEN: WOMEN, TRIALS: TRIALS, CHARTS: CHARTS, SLIPPER: SLIPPER, MODELS: MODELS };
  if (typeof module !== 'undefined' && module.exports) module.exports = data; else root.FIT_DATA = data;
})(this);
