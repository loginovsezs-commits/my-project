/* Shared order data + geo lookup for dashboard and map */
(function (global) {
  const CUSTOMERS = [
    'ООО "Альфа"', 'ЗАО "Бета"', 'ИП Васильев', 'ООО "Гамма"', 'АО "Дельта"',
    'ООО "Эпсилон"', 'ООО "Зета"', 'ПАО "Иота"', 'ООО "Кappa"', 'ООО "Лambda"'
  ];
  const CARRIERS = [
    'Troyka', 'Агентство ВТН', 'Адженс', 'Albagor Shipping',
    'ООО «Байкал-Транс»', 'ТЭК «Восток»', 'Логистик Про', 'Импэкс',
    'Союз-Транс', 'Форвардинг Центр'
  ];
  const COUNTRIES = ['Тайвань', 'Индия', 'Иран', 'Казахстан', 'Китай', 'РФ', 'Турция', 'Узбекистан', 'Южная Корея'];
  const LOGISTS = ['Иванов А.', 'Петров С.', 'Сидорова М.', 'Козлов Д.', 'Новикова Е.', 'Морозов В.'];
  const SUPPLIERS = ['Supplier A', 'Supplier B', 'Supplier C', 'Supplier D', 'Supplier E', 'Supplier F'];
  const REGIONS = ['Shanghai', 'Shandong', 'Jiangsu', 'Guangdong', 'Zhejiang', 'Beijing', 'Fujian'];
  const TS_TYPES = ['Авиа', 'Авто', 'Ж/Д', 'FTL', 'LTL'];
  const LOAD_TYPES = ['Полная', 'Сборная', 'Контейнер', 'Негабарит'];
  const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const TRANSPORTS = ['air', 'road', 'rail', 'ftl', 'ltl'];

  const TRANSPORT_LABELS = { air: 'Авиа', road: 'Авто', rail: 'Ж/Д', ftl: 'FTL', ltl: 'LTL' };

  const STORAGE_KEY = 'dashOrders';
  const VERSION_KEY = 'dashOrdersVersion';

  function seededRandom(seed) {
    let s = seed;
    return () => { s = (s * 16807 + 0) % 2147483647; return (s - 1) / 2147483646; };
  }

  function generateOrders() {
    const orders = [];
    let id = 1;
    const yearTargets = { 2023: 204, 2024: 186, 2025: 142 };

    for (let year = 2023; year <= 2025; year++) {
      const rnd = seededRandom(year * 1000);
      const total = yearTargets[year];
      const inProgress = year === 2023 ? 6 : Math.round(total * 0.03);
      const late = year === 2023 ? 3 : Math.max(1, Math.round(total * 0.015));

      for (let n = 0; n < total; n++) {
        const q = 1 + Math.floor(rnd() * 4);
        const month = q === 1 ? 1 + Math.floor(rnd() * 3) : q === 2 ? 4 + Math.floor(rnd() * 3) :
          q === 3 ? 7 + Math.floor(rnd() * 3) : 10 + Math.floor(rnd() * 3);
        let status, isLate;
        if (n < inProgress) { status = 'inProgress'; isLate = false; }
        else if (n < inProgress + late) { status = 'completed'; isLate = true; }
        else { status = 'completed'; isLate = false; }

        const country = COUNTRIES[Math.floor(rnd() * COUNTRIES.length)];
        const region = /китай|china/i.test(country)
          ? REGIONS[Math.floor(rnd() * REGIONS.length)]
          : country;

        const costUsd = 4000 + rnd() * 11000;
        const ratePlan = costUsd * (0.92 + rnd() * 0.16);
        const rateFact = ratePlan * (0.88 + rnd() * 0.24);
        const tsType = TS_TYPES[Math.floor(rnd() * TS_TYPES.length)];
        const loadType = LOAD_TYPES[Math.floor(rnd() * LOAD_TYPES.length)];
        const deliveryDays = 8 + Math.floor(rnd() * 38);
        const depDay = 1 + Math.floor(rnd() * 26);
        const orderDay = Math.max(1, depDay - 2 - Math.floor(rnd() * 8));
        const orderDate = new Date(year, month - 1, orderDay);
        const loadPlanDate = new Date(orderDate);
        loadPlanDate.setDate(loadPlanDate.getDate() + 1);
        const depDate = new Date(year, month - 1, depDay);
        const loadFactDate = new Date(depDate);
        loadFactDate.setDate(loadFactDate.getDate() - Math.floor(rnd() * 2));
        const deliveryDaysPlan = deliveryDays - (isLate ? 0 : 1 + Math.floor(rnd() * 3));
        const arrivalPlanDate = new Date(depDate);
        arrivalPlanDate.setDate(arrivalPlanDate.getDate() + deliveryDaysPlan);
        const planDev = isLate ? 1 + Math.floor(rnd() * 6) : (rnd() > 0.88 ? Math.floor(rnd() * 2) : 0);
        const arrDate = new Date(arrivalPlanDate);
        arrDate.setDate(arrDate.getDate() + planDev);
        const fxUsd = 88 + rnd() * 4;
        const fxEur = 94 + rnd() * 3;
        const fxCny = 12 + rnd() * 0.5;
        const borderArr = new Date(depDate);
        borderArr.setDate(borderArr.getDate() + Math.floor(deliveryDays * 0.45));
        const borderDep = new Date(borderArr);
        borderDep.setDate(borderDep.getDate() + 1 + Math.floor(rnd() * 3));
        const customsRelease = new Date(borderDep);
        customsRelease.setDate(customsRelease.getDate() + 1 + Math.floor(rnd() * 4));
        const svhDeparture = new Date(customsRelease);
        svhDeparture.setDate(svhDeparture.getDate() + Math.floor(rnd() * 2));
        const hasClaim = isLate && rnd() > 0.55;
        const ports = ['Shanghai', 'Ningbo', 'Qingdao'];
        const vessels = ['COSCO STAR', 'MAERSK LINE', 'EVER GIVEN'];
        orders.push({
          id: id++,
          customer: CUSTOMERS[Math.floor(rnd() * CUSTOMERS.length)],
          carrier: CARRIERS[Math.floor(rnd() * CARRIERS.length)],
          country,
          logist: LOGISTS[Math.floor(rnd() * LOGISTS.length)],
          supplier: SUPPLIERS[Math.floor(rnd() * SUPPLIERS.length)],
          region,
          year, quarter: q, month,
          tsType,
          loadType,
          transport: TRANSPORTS[Math.floor(rnd() * TRANSPORTS.length)],
          cargoStatus: status === 'inProgress' ? 'inTransit' : 'delivered',
          status,
          late: isLate,
          deliveryDays,
          deliveryDaysPlan,
          planDeviationDays: planDev,
          orderDate: orderDate.toISOString().slice(0, 10),
          loadPlanDate: loadPlanDate.toISOString().slice(0, 10),
          loadFactDate: loadFactDate.toISOString().slice(0, 10),
          departureDate: depDate.toISOString().slice(0, 10),
          arrivalPlanDate: arrivalPlanDate.toISOString().slice(0, 10),
          arrivalDate: arrDate.toISOString().slice(0, 10),
          prepDays: Math.max(0, Math.round((depDate - orderDate) / 86400000)),
          borderArrivalDate: borderArr.toISOString().slice(0, 10),
          borderDepartureDate: borderDep.toISOString().slice(0, 10),
          borderDays: Math.round((borderDep - borderArr) / 86400000),
          customsReleaseDate: customsRelease.toISOString().slice(0, 10),
          svhDepartureDate: svhDeparture.toISOString().slice(0, 10),
          svhDays: Math.round((customsRelease - borderDep) / 86400000),
          warehouseDate: arrDate.toISOString().slice(0, 10),
          hasClaim,
          containerNo: rnd() > 0.5 ? `CNTR${100000 + id}` : '',
          carNo: tsType === 'Авто' ? `A${100 + id}` : '',
          vesselName: /мор|конт|ж\/д/i.test(tsType) ? vessels[Math.floor(rnd() * vessels.length)] : '',
          flightNo: tsType === 'Авиа' ? `SU${1000 + id % 900}` : '',
          portDeparture: ports[Math.floor(rnd() * ports.length)],
          portArrival: 'Санкт-Петербург',
          airportDeparture: tsType === 'Авиа' ? 'PVG' : '',
          airportArrival: tsType === 'Авиа' ? 'LED' : '',
          stationDeparture: tsType === 'Ж/Д' ? 'Manzhouli' : '',
          stationArrival: tsType === 'Ж/Д' ? 'Москва' : '',
          borderCrossing: 'Манчжурия',
          costUsd,
          costEur: costUsd / 1.08,
          costCny: costUsd * 7.2,
          costRub: costUsd * fxUsd,
          fxUsd, fxEur, fxCny,
          ratePlan,
          rateFact,
          rate: costUsd,
          volume: 60000 + rnd() * 450000
        });
      }
    }
    return orders;
  }

  function persistOrders(orders, version) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
      localStorage.setItem(STORAGE_KEY + 'At', String(Date.now()));
      if (version != null) localStorage.setItem(VERSION_KEY, String(version));
    } catch (_) { /* quota / private mode */ }
  }

  function normalizeOrder(o) {
    const costUsd = o.costUsd > 0 ? o.costUsd : (o.rate > 0 ? o.rate : 0);
    const tsType = o.tsType || TRANSPORT_LABELS[o.transport] || o.transport || 'Не указан';
    const loadType = o.loadType || 'Не указан';
    const seed = (o.id || 0) * 0.017;
    const ratePlan = o.ratePlan > 0 ? o.ratePlan : (costUsd ? costUsd * (0.95 + (seed % 0.1)) : 0);
    const rateFact = o.rateFact > 0 ? o.rateFact : (ratePlan ? ratePlan * (0.92 + (seed % 0.16)) : 0);
    return enrichOrder({
      ...o,
      costUsd,
      costEur: o.costEur > 0 ? o.costEur : (costUsd ? costUsd / 1.08 : 0),
      costCny: o.costCny > 0 ? o.costCny : (costUsd ? costUsd * 7.2 : 0),
      rate: o.rate > 0 ? o.rate : costUsd,
      ratePlan,
      rateFact,
      tsType,
      loadType,
      year: Number(o.year) || 0,
      quarter: Number(o.quarter) || 0,
      month: Number(o.month) || 0,
      hasClaim: !!o.hasClaim
    });
  }

  function isoDate(d) {
    if (!d) return null;
    if (d instanceof Date && !isNaN(d)) return d.toISOString().slice(0, 10);
    const s = String(d).slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
  }

  function daysBetween(a, b) {
    const da = isoDate(a);
    const db = isoDate(b);
    if (!da || !db) return null;
    const diff = Math.round((new Date(db + 'T00:00:00') - new Date(da + 'T00:00:00')) / 86400000);
    return diff >= 0 ? diff : null;
  }

  function buildTimeline(o) {
    const stages = [
      ['order', 'Заявка', o.orderDate],
      ['loadPlan', 'Загрузка (план)', o.loadPlanDate],
      ['loadFact', 'Загрузка (факт)', o.loadFactDate || o.departureDate],
      ['departure', 'Выезд', o.departureDate],
      ['borderIn', 'Граница (въезд)', o.borderArrivalDate],
      ['borderOut', 'Граница (выезд)', o.borderDepartureDate],
      ['customs', 'Выпуск ДТ', o.customsReleaseDate],
      ['svhOut', 'Вывоз СВХ', o.svhDepartureDate],
      ['warehouse', 'Склад разгрузки', o.warehouseDate || o.arrivalDate],
      ['arrivalPlan', 'Прибытие (план)', o.arrivalPlanDate],
      ['arrivalFact', 'Прибытие (факт)', o.arrivalDate]
    ];
    return stages
      .map(([key, label, date]) => ({ key, label, date: isoDate(date) }))
      .filter(s => s.date)
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  function enrichOrder(o) {
    const base = { ...o };
    base.orderDate = isoDate(base.orderDate);
    base.loadPlanDate = isoDate(base.loadPlanDate);
    base.loadFactDate = isoDate(base.loadFactDate);
    base.departureDate = isoDate(base.departureDate);
    base.arrivalPlanDate = isoDate(base.arrivalPlanDate);
    base.arrivalDate = isoDate(base.arrivalDate);
    base.borderArrivalDate = isoDate(base.borderArrivalDate);
    base.borderDepartureDate = isoDate(base.borderDepartureDate);
    base.customsReleaseDate = isoDate(base.customsReleaseDate);
    base.svhDepartureDate = isoDate(base.svhDepartureDate);
    base.warehouseDate = isoDate(base.warehouseDate);

    let deliveryDaysPlan = Number(base.deliveryDaysPlan) || null;
    if (deliveryDaysPlan == null && base.loadPlanDate && base.arrivalPlanDate) {
      deliveryDaysPlan = daysBetween(base.loadPlanDate, base.arrivalPlanDate);
    }

    let planDeviationDays = base.planDeviationDays != null ? Number(base.planDeviationDays) : null;
    if (planDeviationDays == null && base.arrivalPlanDate && base.arrivalDate) {
      planDeviationDays = daysBetween(base.arrivalPlanDate, base.arrivalDate);
    } else if (planDeviationDays == null && deliveryDaysPlan != null && base.deliveryDays > 0) {
      planDeviationDays = base.deliveryDays - deliveryDaysPlan;
    }

    let prepDays = base.prepDays != null ? Number(base.prepDays) : null;
    if (prepDays == null && base.orderDate && base.departureDate) {
      prepDays = daysBetween(base.orderDate, base.departureDate);
    }

    let borderDays = base.borderDays != null ? Number(base.borderDays) : null;
    if (borderDays == null && base.borderArrivalDate && base.borderDepartureDate) {
      borderDays = daysBetween(base.borderArrivalDate, base.borderDepartureDate);
    }

    let svhDays = base.svhDays != null ? Number(base.svhDays) : null;
    if (svhDays == null && base.borderDepartureDate && base.customsReleaseDate) {
      svhDays = daysBetween(base.borderDepartureDate, base.customsReleaseDate);
    }

    const fxUsd = Number(base.fxUsd) || 0;
    const costRub = base.costRub > 0 ? base.costRub
      : (base.costUsd > 0 && fxUsd ? base.costUsd * fxUsd : 0);

    base.deliveryDaysPlan = deliveryDaysPlan;
    base.planDeviationDays = planDeviationDays;
    base.prepDays = prepDays;
    base.borderDays = borderDays;
    base.svhDays = svhDays;
    base.costRub = costRub;
    base.timeline = buildTimeline(base);
    base.hasPlanDeviation = planDeviationDays != null && planDeviationDays > 0;
    return base;
  }

  function loadOrders(expectedVersion) {
    try {
      if (expectedVersion != null) {
        const storedVer = localStorage.getItem(VERSION_KEY);
        if (storedVer !== String(expectedVersion)) {
          localStorage.removeItem(STORAGE_KEY);
          localStorage.setItem(VERSION_KEY, String(expectedVersion));
        }
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed.map(normalizeOrder);
      }
    } catch (_) { /* ignore */ }
    const orders = generateOrders().map(normalizeOrder);
    persistOrders(orders, expectedVersion);
    return orders;
  }

  function normGeoKey(s) {
    return String(s ?? '')
      .toLowerCase()
      .replace(/[«»""''`]/g, '')
      .replace(/\s*(province|область|край|респ\.?)\s*$/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const REGION_POINTS = {
    shanghai: { lat: 31.2304, lng: 121.4737, label: 'Shanghai' },
    шанхай: { lat: 31.2304, lng: 121.4737, label: 'Shanghai' },
    shandong: { lat: 36.6685, lng: 117.0216, label: 'Shandong' },
    шаньдун: { lat: 36.6685, lng: 117.0216, label: 'Shandong' },
    jiangsu: { lat: 32.0603, lng: 118.7969, label: 'Jiangsu' },
    цзянсу: { lat: 32.0603, lng: 118.7969, label: 'Jiangsu' },
    guangdong: { lat: 23.1291, lng: 113.2644, label: 'Guangdong' },
    гуандун: { lat: 23.1291, lng: 113.2644, label: 'Guangdong' },
    zhejiang: { lat: 30.2741, lng: 120.1551, label: 'Zhejiang' },
    чжэцзян: { lat: 30.2741, lng: 120.1551, label: 'Zhejiang' },
    beijing: { lat: 39.9042, lng: 116.4074, label: 'Beijing' },
    пекин: { lat: 39.9042, lng: 116.4074, label: 'Beijing' },
    fujian: { lat: 26.0745, lng: 119.2965, label: 'Fujian' },
    фуцзянь: { lat: 26.0745, lng: 119.2965, label: 'Fujian' },
    hebei: { lat: 38.0428, lng: 114.5149, label: 'Hebei' },
    хэбэй: { lat: 38.0428, lng: 114.5149, label: 'Hebei' },
    liaoning: { lat: 41.8057, lng: 123.4315, label: 'Liaoning' },
    ляонин: { lat: 41.8057, lng: 123.4315, label: 'Liaoning' },
    hubei: { lat: 30.5928, lng: 114.3055, label: 'Hubei' },
    hunan: { lat: 28.2282, lng: 112.9388, label: 'Hunan' },
    sichuan: { lat: 30.5728, lng: 104.0668, label: 'Sichuan' },
    chongqing: { lat: 29.4316, lng: 106.9123, label: 'Chongqing' },
    anhui: { lat: 31.8206, lng: 117.2272, label: 'Anhui' },
    henan: { lat: 34.7466, lng: 113.6254, label: 'Henan' },
    tianjin: { lat: 39.3434, lng: 117.3616, label: 'Tianjin' },
    тяньцзинь: { lat: 39.3434, lng: 117.3616, label: 'Tianjin' },
    jilin: { lat: 43.8171, lng: 125.3235, label: 'Jilin' },
    heilongjiang: { lat: 45.8038, lng: 126.5349, label: 'Heilongjiang' },
    shaanxi: { lat: 34.3416, lng: 108.9398, label: 'Shaanxi' },
    shanxi: { lat: 37.8706, lng: 112.5489, label: 'Shanxi' },
    yunnan: { lat: 25.0453, lng: 102.7097, label: 'Yunnan' },
    guangxi: { lat: 22.8152, lng: 108.3275, label: 'Guangxi' },
    'inner mongolia': { lat: 40.8183, lng: 111.6705, label: 'Inner Mongolia' },
    xinjiang: { lat: 43.7930, lng: 87.6271, label: 'Xinjiang' },
    guizhou: { lat: 26.6470, lng: 106.6302, label: 'Guizhou' },
    jiangxi: { lat: 28.6820, lng: 115.8579, label: 'Jiangxi' },
    gansu: { lat: 36.0611, lng: 103.8343, label: 'Gansu' },
    hainan: { lat: 20.0174, lng: 110.3492, label: 'Hainan' },
    ningxia: { lat: 38.4872, lng: 106.2309, label: 'Ningxia' },
    qinghai: { lat: 36.6171, lng: 101.7782, label: 'Qinghai' },
    tibet: { lat: 29.6520, lng: 91.1721, label: 'Tibet' },
    moscow: { lat: 55.7558, lng: 37.6173, label: 'Москва' },
    москва: { lat: 55.7558, lng: 37.6173, label: 'Москва' },
    'saint petersburg': { lat: 59.9311, lng: 30.3609, label: 'Санкт-Петербург' },
    'санкт-петербург': { lat: 59.9311, lng: 30.3609, label: 'Санкт-Петербург' },
    novosibirsk: { lat: 55.0084, lng: 82.9357, label: 'Новосибирск' },
    новосибирск: { lat: 55.0084, lng: 82.9357, label: 'Новосибирск' },
    istanbul: { lat: 41.0082, lng: 28.9784, label: 'Стамбул' },
    стамбул: { lat: 41.0082, lng: 28.9784, label: 'Стамбул' },
    mumbai: { lat: 19.0760, lng: 72.8777, label: 'Mumbai' },
    мumbai: { lat: 19.0760, lng: 72.8777, label: 'Mumbai' },
    delhi: { lat: 28.6139, lng: 77.2090, label: 'Delhi' },
    tehran: { lat: 35.6892, lng: 51.3890, label: 'Tehran' },
    тегеран: { lat: 35.6892, lng: 51.3890, label: 'Tehran' },
    almaty: { lat: 43.2220, lng: 76.8512, label: 'Алматы' },
    алматы: { lat: 43.2220, lng: 76.8512, label: 'Алматы' },
    astana: { lat: 51.1694, lng: 71.4491, label: 'Астана' },
    астана: { lat: 51.1694, lng: 71.4491, label: 'Астана' },
    tashkent: { lat: 41.2995, lng: 69.2401, label: 'Ташкент' },
    ташкент: { lat: 41.2995, lng: 69.2401, label: 'Ташкент' },
    seoul: { lat: 37.5665, lng: 126.9780, label: 'Seoul' },
    сеул: { lat: 37.5665, lng: 126.9780, label: 'Seoul' },
    taipei: { lat: 25.0330, lng: 121.5654, label: 'Taipei' },
    тайбэй: { lat: 25.0330, lng: 121.5654, label: 'Taipei' }
  };

  const COUNTRY_POINTS = {
    китай: { lat: 35.8617, lng: 104.1954, label: 'Китай' },
    china: { lat: 35.8617, lng: 104.1954, label: 'Китай' },
    cn: { lat: 35.8617, lng: 104.1954, label: 'Китай' },
    рф: { lat: 61.5240, lng: 105.3188, label: 'РФ' },
    russia: { lat: 61.5240, lng: 105.3188, label: 'РФ' },
    россия: { lat: 61.5240, lng: 105.3188, label: 'РФ' },
    индия: { lat: 20.5937, lng: 78.9629, label: 'Индия' },
    india: { lat: 20.5937, lng: 78.9629, label: 'Индия' },
    иран: { lat: 32.4279, lng: 53.6880, label: 'Иран' },
    iran: { lat: 32.4279, lng: 53.6880, label: 'Иран' },
    казахстан: { lat: 48.0196, lng: 66.9237, label: 'Казахстан' },
    kazakhstan: { lat: 48.0196, lng: 66.9237, label: 'Казахстан' },
    турция: { lat: 38.9637, lng: 35.2433, label: 'Турция' },
    turkey: { lat: 38.9637, lng: 35.2433, label: 'Турция' },
    узбекистан: { lat: 41.3775, lng: 64.5853, label: 'Узбекистан' },
    uzbekistan: { lat: 41.3775, lng: 64.5853, label: 'Узбекистан' },
    'южная корея': { lat: 36.5, lng: 127.8, label: 'Южная Корея' },
    'south korea': { lat: 36.5, lng: 127.8, label: 'Южная Корея' },
    korea: { lat: 36.5, lng: 127.8, label: 'Южная Корея' },
    тайвань: { lat: 23.6978, lng: 120.9605, label: 'Тайвань' },
    taiwan: { lat: 23.6978, lng: 120.9605, label: 'Тайвань' }
  };

  function lookupPoint(map, key) {
    if (!key) return null;
    const k = normGeoKey(key);
    if (map[k]) return { ...map[k] };
    const partial = Object.keys(map).find(name => k.includes(name) || name.includes(k));
    return partial ? { ...map[partial] } : null;
  }

  function resolveLocation(region, country) {
    const r = String(region ?? '').trim();
    const c = String(country ?? '').trim();
    if (r && r !== 'Не указан' && r !== '—') {
      const pt = lookupPoint(REGION_POINTS, r);
      if (pt) {
        pt.display = c && c !== 'Не указана' ? `${r}, ${c}` : r;
        return pt;
      }
    }
    if (c && c !== 'Не указана' && c !== '—') {
      const byCountry = lookupPoint(COUNTRY_POINTS, c);
      if (byCountry) {
        const display = r && r !== 'Не указан' && r !== c ? `${r}, ${c}` : c;
        byCountry.display = display;
        return byCountry;
      }
      const byRegionAsCountry = lookupPoint(REGION_POINTS, c);
      if (byRegionAsCountry) {
        byRegionAsCountry.display = c;
        return byRegionAsCountry;
      }
    }
    if (r && r !== 'Не указан') {
      return { lat: 30, lng: 60, label: r, display: r, unknown: true };
    }
    return null;
  }

  function aggregateByRegion(orders) {
    const groups = {};
    orders.forEach(o => {
      const region = String(o.region ?? '').trim() || 'Не указан';
      const country = String(o.country ?? '').trim() || 'Не указана';
      const key = `${country}::${region}`;
      if (!groups[key]) {
        groups[key] = { region, country, count: 0, orders: [] };
      }
      groups[key].count += 1;
      groups[key].orders.push(o);
    });

    return Object.values(groups)
      .map(g => {
        const loc = resolveLocation(g.region, g.country);
        return { ...g, location: loc };
      })
      .filter(g => g.location)
      .sort((a, b) => b.count - a.count);
  }

  function hashStr(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return h;
  }

  function orderRate(o, currency) {
    const cur = String(currency || 'USD').toUpperCase();
    const key = cur === 'EUR' ? 'costEur' : cur === 'CNY' ? 'costCny' : 'costUsd';
    if (o[key] > 0) return o[key];
    if (key === 'costUsd') return o.costUsd > 0 ? o.costUsd : (o.rate > 0 ? o.rate : 0);
    const usd = o.costUsd > 0 ? o.costUsd : (o.rate > 0 ? o.rate : 0);
    if (!usd) return 0;
    if (key === 'costEur') return o.costEur > 0 ? o.costEur : usd / 1.08;
    return o.costCny > 0 ? o.costCny : usd * 7.2;
  }

  function orderWeight(o) {
    const v = Number(o.volume);
    return v > 0 ? v : 1;
  }

  function weightedAvgRate(items) {
    let sumWV = 0;
    let sumW = 0;
    for (const i of items) {
      if (!(i.rate > 0)) continue;
      const w = i.weight > 0 ? i.weight : 1;
      sumWV += i.rate * w;
      sumW += w;
    }
    return sumW ? sumWV / sumW : 0;
  }

  function roundRate(n) {
    return Math.round(n * 100) / 100;
  }

  /** OHLC from daily volume-weighted averages (single country within period) */
  function ohlcFromDailyWeighted(items) {
    const sorted = [...items].sort((a, x) => String(a.date).localeCompare(String(x.date)) || a.id - x.id);
    const byDate = new Map();
    for (const item of sorted) {
      const d = String(item.date).slice(0, 10);
      if (!byDate.has(d)) byDate.set(d, []);
      byDate.get(d).push(item);
    }

    const dailyAvgs = [...byDate.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, dayItems]) => weightedAvgRate(dayItems))
      .filter(v => v > 0);

    let open;
    let close;
    let high;
    let low;

    if (dailyAvgs.length >= 2) {
      open = dailyAvgs[0];
      close = dailyAvgs[dailyAvgs.length - 1];
      high = Math.max(...dailyAvgs);
      low = Math.min(...dailyAvgs);
    } else {
      const chunkCount = Math.min(4, sorted.length);
      const chunkSize = Math.max(1, Math.ceil(sorted.length / chunkCount));
      const chunkAvgs = [];
      for (let i = 0; i < sorted.length; i += chunkSize) {
        const avg = weightedAvgRate(sorted.slice(i, i + chunkSize));
        if (avg > 0) chunkAvgs.push(avg);
      }
      if (!chunkAvgs.length) return null;
      open = chunkAvgs[0];
      close = chunkAvgs[chunkAvgs.length - 1];
      high = Math.max(...chunkAvgs);
      low = Math.min(...chunkAvgs);
    }

    return {
      open: roundRate(open),
      high: roundRate(high),
      low: roundRate(low),
      close: roundRate(close),
      avg: roundRate(weightedAvgRate(sorted)),
      method: 'daily'
    };
  }

  /** OHLC from per-country volume-weighted averages (multiple countries in period) */
  function ohlcFromCountryWeighted(items) {
    const byCountry = new Map();
    for (const item of items) {
      const c = item.country || 'Не указана';
      if (!byCountry.has(c)) byCountry.set(c, []);
      byCountry.get(c).push(item);
    }

    const countryStats = [...byCountry.entries()].map(([country, countryItems]) => {
      const sorted = [...countryItems].sort((a, x) => String(a.date).localeCompare(String(x.date)) || a.id - x.id);
      const totalWeight = countryItems.reduce((s, i) => s + (i.weight > 0 ? i.weight : 1), 0);
      return {
        country,
        avg: weightedAvgRate(countryItems),
        totalWeight,
        firstDate: sorted[0]?.date || ''
      };
    }).filter(s => s.avg > 0);

    if (!countryStats.length) return null;
    if (countryStats.length === 1) return ohlcFromDailyWeighted(items);

    countryStats.sort((a, b) =>
      String(a.firstDate).localeCompare(String(b.firstDate)) || a.country.localeCompare(b.country, 'ru')
    );

    const avgs = countryStats.map(s => s.avg);
    const avg = weightedAvgRate(countryStats.map(s => ({ rate: s.avg, weight: s.totalWeight })));

    return {
      open: roundRate(avgs[0]),
      high: roundRate(Math.max(...avgs)),
      low: roundRate(Math.min(...avgs)),
      close: roundRate(avgs[avgs.length - 1]),
      avg: roundRate(avg),
      method: 'country',
      countries: countryStats.length
    };
  }

  function ohlcFromWeightedItems(items) {
    if (!items.length) return null;

    const countries = new Set(items.map(i => i.country || 'Не указана'));
    if (countries.size <= 1) return ohlcFromDailyWeighted(items);
    return ohlcFromCountryWeighted(items);
  }

  /** OHLC candlesticks by month or quarter — volume-weighted rates */
  function buildRateCandles(orders, options) {
    const opts = options || {};
    const period = opts.period === 'quarter' ? 'quarter' : 'month';
    const currency = opts.currency || 'USD';
    const yearFilter = opts.year != null ? Number(opts.year) : null;

    const buckets = new Map();

    for (const o of orders) {
      const year = Number(o.year);
      if (!year) continue;
      if (yearFilter && year !== yearFilter) continue;

      const rate = orderRate(o, currency);
      if (!(rate > 0)) continue;

      const month = Number(o.month) || 1;
      const quarter = Number(o.quarter) || Math.ceil(month / 3);
      let key;
      let sortKey;
      let label;
      let time;

      if (period === 'quarter') {
        key = `${year}-Q${quarter}`;
        sortKey = year * 10 + quarter;
        label = `Q${quarter} ${year}`;
        const qMonth = (quarter - 1) * 3 + 1;
        time = `${year}-${String(qMonth).padStart(2, '0')}-01`;
      } else {
        key = `${year}-${String(month).padStart(2, '0')}`;
        sortKey = year * 100 + month;
        label = `${MONTHS[month - 1] || month} ${year}`;
        time = `${year}-${String(month).padStart(2, '0')}-01`;
      }

      const dateStr = o.departureDate || time;
      if (!buckets.has(key)) {
        buckets.set(key, { sortKey, label, time, items: [] });
      }
      buckets.get(key).items.push({
        rate,
        weight: orderWeight(o),
        date: dateStr,
        country: o.country || 'Не указана',
        id: Number(o.id) || 0
      });
    }

    return [...buckets.values()]
      .sort((a, b) => a.sortKey - b.sortKey)
      .map(b => {
        const ohlc = ohlcFromWeightedItems(b.items);
        if (!ohlc) return null;
        return {
          key: b.label,
          time: b.time,
          open: ohlc.open,
          high: ohlc.high,
          low: ohlc.low,
          close: ohlc.close,
          avg: ohlc.avg,
          count: b.items.length,
          method: ohlc.method,
          countries: ohlc.countries || 1
        };
      })
      .filter(Boolean);
  }

  function planDeviationStats(orders) {
    const withPlan = orders.filter(o => o.planDeviationDays != null && o.status === 'completed');
    const deviated = withPlan.filter(o => o.planDeviationDays > 0);
    return {
      total: withPlan.length,
      deviated: deviated.length,
      pct: withPlan.length ? (deviated.length / withPlan.length * 100) : 0,
      avgDev: deviated.length
        ? deviated.reduce((s, o) => s + o.planDeviationDays, 0) / deviated.length
        : 0
    };
  }

  function prepTimeStats(orders) {
    const withPrep = orders.filter(o => o.prepDays != null && o.prepDays >= 0);
    const avg = withPrep.length
      ? withPrep.reduce((s, o) => s + o.prepDays, 0) / withPrep.length
      : 0;
    return { count: withPrep.length, avgDays: avg };
  }

  function borderSvhStats(orders) {
    const border = orders.filter(o => o.borderDays != null && o.borderDays >= 0);
    const svh = orders.filter(o => o.svhDays != null && o.svhDays >= 0);
    return {
      borderAvg: border.length ? border.reduce((s, o) => s + o.borderDays, 0) / border.length : 0,
      svhAvg: svh.length ? svh.reduce((s, o) => s + o.svhDays, 0) / svh.length : 0,
      borderCount: border.length,
      svhCount: svh.length
    };
  }

  function groupByKey(arr, key) {
    const map = {};
    arr.forEach(o => {
      const k = o[key] || 'Не указан';
      if (!map[k]) map[k] = [];
      map[k].push(o);
    });
    return map;
  }

  function avgPlanDeviationByGroup(orders, groupKey) {
    const groups = groupByKey(
      orders.filter(o => o.planDeviationDays != null && o.status === 'completed'),
      groupKey
    );
    return Object.entries(groups)
      .map(([label, items]) => {
        const deviated = items.filter(o => o.planDeviationDays > 0);
        const avgDev = deviated.length
          ? deviated.reduce((s, o) => s + o.planDeviationDays, 0) / deviated.length
          : 0;
        return { label, avgDev, count: deviated.length, total: items.length };
      })
      .filter(g => g.count > 0)
      .sort((a, b) => b.avgDev - a.avgDev)
      .slice(0, 10);
  }

  function logistPrepStats(orders) {
    const groups = groupByKey(orders.filter(o => o.prepDays != null), 'logist');
    return Object.entries(groups)
      .map(([logist, items]) => ({
        logist,
        avgPrep: items.reduce((s, o) => s + o.prepDays, 0) / items.length,
        count: items.length
      }))
      .sort((a, b) => b.count - a.count);
  }

  function topProblemOrders(orders, limit) {
    return orders
      .filter(o => o.planDeviationDays != null && o.planDeviationDays > 0)
      .sort((a, b) => b.planDeviationDays - a.planDeviationDays || b.id - a.id)
      .slice(0, limit || 10);
  }

  function buildCarrierRating(orders) {
    const groups = groupByKey(orders.filter(o => o.carrier), 'carrier');
    return Object.entries(groups)
      .map(([carrier, items]) => {
        const completed = items.filter(o => o.status === 'completed');
        const sla = completed.length
          ? (completed.filter(o => !o.late).length / completed.length * 100)
          : 0;
        const withDev = completed.filter(o => o.planDeviationDays != null);
        const avgDev = withDev.length
          ? withDev.reduce((s, o) => s + Math.max(0, o.planDeviationDays), 0) / withDev.length
          : 0;
        const claimPct = items.length
          ? (items.filter(o => o.hasClaim).length / items.length * 100)
          : 0;
        const score = sla * 0.4
          + Math.max(0, 100 - avgDev * 8) * 0.3
          + Math.max(0, 100 - claimPct * 2) * 0.2
          + Math.min(items.length / 2, 50) * 0.1;
        return {
          carrier,
          score: Math.round(score * 10) / 10,
          sla: Math.round(sla * 10) / 10,
          avgDev: Math.round(avgDev * 10) / 10,
          claimPct: Math.round(claimPct * 10) / 10,
          orders: items.length
        };
      })
      .filter(r => r.orders >= 3)
      .sort((a, b) => b.score - a.score);
  }

  function rubCostSeries(orders) {
    const points = orders
      .filter(o => o.costRub > 0 && o.orderDate)
      .map(o => ({ date: o.orderDate, costRub: o.costRub, fxUsd: o.fxUsd || 0 }))
      .sort((a, b) => a.date.localeCompare(b.date));
    const byMonth = new Map();
    points.forEach(p => {
      const key = p.date.slice(0, 7);
      if (!byMonth.has(key)) byMonth.set(key, { sum: 0, n: 0, fx: 0 });
      const b = byMonth.get(key);
      b.sum += p.costRub;
      b.fx += p.fxUsd;
      b.n += 1;
    });
    return [...byMonth.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([key, v]) => ({
        month: key,
        avgCostRub: Math.round(v.sum / v.n),
        avgFxUsd: Math.round((v.fx / v.n) * 100) / 100
      }));
  }

  global.DashData = {
    MONTHS,
    generateOrders,
    persistOrders,
    loadOrders,
    resolveLocation,
    aggregateByRegion,
    hashStr,
    normGeoKey,
    orderRate,
    orderWeight,
    weightedAvgRate,
    buildRateCandles,
    enrichOrder,
    buildTimeline,
    planDeviationStats,
    prepTimeStats,
    borderSvhStats,
    avgPlanDeviationByGroup,
    logistPrepStats,
    topProblemOrders,
    buildCarrierRating,
    rubCostSeries
  };
})(typeof window !== 'undefined' ? window : globalThis);
