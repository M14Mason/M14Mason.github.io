'use strict';
/* Sky & conditions: sun, moon, solunar periods, weather, wildlife activity estimate, elevation */

F.sky = {
  wx: null, wxAt: 0, wxKey: '', elev: null, elevKey: '',
  WX: { 0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 80: 'Showers', 81: 'Showers', 82: 'Violent showers', 95: 'Thunderstorm', 96: 'Thunderstorm, hail', 99: 'Thunderstorm, hail' },
  async weather() {
    const c = F.center(), key = c.map(v => v.toFixed(2)).join();
    if (this.wx && key === this.wxKey && Date.now() - this.wxAt < 15 * 60000) return this.wx;
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${c[1]}&longitude=${c[0]}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,wind_gusts_10m,wind_direction_10m,weather_code&hourly=temperature_2m,precipitation_probability,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,weather_code&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&forecast_days=3`;
    this.wx = await F.fetchJSON(u); this.wxAt = Date.now(); this.wxKey = key;
    return this.wx;
  },
  async elevation() {
    const c = F.state.pos || F.center(), key = c.map(v => v.toFixed(4)).join();
    if (key === this.elevKey && this.elev != null) return this.elev;
    const d = await F.fetchJSON(`https://epqs.nationalmap.gov/v1/json?x=${c[0]}&y=${c[1]}&units=Feet&wkid=4326&includeDate=false`, 30000);
    this.elev = Math.round(+d.value); this.elevKey = key;
    return this.elev;
  },
  /* solunar: moon overhead/underfoot = major (2 h), moonrise/set = minor (1 h) */
  solunar(day, lat, lng) {
    const start = new Date(day); start.setHours(0, 0, 0, 0);
    let max = { a: -9 }, min = { a: 9 };
    for (let m = 0; m < 1440; m += 5) {
      const t = new Date(start.getTime() + m * 60000), a = SunCalc.getMoonPosition(t, lat, lng).altitude;
      if (a > max.a) max = { a, t }; if (a < min.a) min = { a, t };
    }
    const mt = SunCalc.getMoonTimes(start, lat, lng);
    const win = (t, h) => t ? [new Date(t.getTime() - h * 3600000), new Date(t.getTime() + h * 3600000)] : null;
    return {
      major: [win(max.t, 1), win(min.t, 1)].filter(Boolean),
      minor: [win(mt.rise, 0.5), win(mt.set, 0.5)].filter(Boolean),
      rise: mt.rise, set: mt.set, transit: max.t
    };
  },
  phaseName(p) {
    return p < 0.03 || p > 0.97 ? 'New moon' : p < 0.22 ? 'Waxing crescent' : p < 0.28 ? 'First quarter' : p < 0.47 ? 'Waxing gibbous' : p < 0.53 ? 'Full moon' : p < 0.72 ? 'Waning gibbous' : p < 0.78 ? 'Last quarter' : 'Waning crescent';
  },
  moonSVG(p) {
    const r = 26, f = Math.cos(2 * Math.PI * p), waxing = p < 0.5, x = Math.abs(r * f);
    const s1 = waxing ? 1 : 0, s2 = waxing ? (f > 0 ? 0 : 1) : (f > 0 ? 1 : 0);
    return `<svg viewBox="-30 -30 60 60" width="64" height="64" aria-label="moon phase"><circle r="${r}" fill="#24312a"/>
      <path d="M0 ${-r}A${r} ${r} 0 0 ${s1} 0 ${r}A${x} ${r} 0 0 ${s2} 0 ${-r}Z" fill="#f1ead2"/></svg>`;
  },
  /* Heuristic hourly activity: crepuscular peaks + solunar + weather. Labeled as an estimate in the UI. */
  activity(times, sol, wx, moonFrac) {
    const day = new Date(); day.setHours(0, 0, 0, 0);
    const hrs = t => t && !isNaN(t) ? (t - day) / 3600000 : null;
    const sr = hrs(times.sunrise), ss = hrs(times.sunset);
    const inWin = (h, wins) => wins.some(w => { const a = hrs(w[0]), b = hrs(w[1]); return h + 0.5 >= a && h + 0.5 <= b; });
    const out = [];
    for (let h = 0; h < 24; h++) {
      const mid = h + 0.5;
      let v = (mid < sr || mid > ss) ? 0.4 : 0.15;
      if (sr != null) v += 1.0 * Math.exp(-(((mid - sr) / 1.3) ** 2));
      if (ss != null) v += 1.0 * Math.exp(-(((mid - ss) / 1.3) ** 2));
      if (inWin(h, sol.major)) v += 0.35; else if (inWin(h, sol.minor)) v += 0.2;
      v *= 1 + 0.12 * Math.abs(moonFrac - 0.5) * 2;
      if (wx?.hourly) {
        const i = h, w = wx.hourly.wind_speed_10m?.[i], pp = wx.hourly.precipitation_probability?.[i], tt = wx.hourly.temperature_2m?.[i];
        if (w > 15) v *= 0.7; if (pp > 60) v *= 0.8; if (tt > 95) v *= 0.7;
      }
      out.push(v);
    }
    const mx = Math.max(...out);
    return out.map(v => Math.round(v / mx * 100));
  },
  async render(el) {
    const c = F.center(), lat = c[1], lng = c[0], now = new Date();
    const T = SunCalc.getTimes(now, lat, lng), mi = SunCalc.getMoonIllumination(now), sol = this.solunar(now, lat, lng);
    const win = w => `${F.fmtTime(w[0])} – ${F.fmtTime(w[1])}`;
    const draw = (wx, elev) => {
      const cur = wx?.current;
      const act = this.activity(T, sol, wx, mi.fraction);
      const best = act.map((v, h) => [v, h]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]).sort((a, b) => a - b);
      const hh = h => new Date(2000, 0, 1, h).toLocaleTimeString([], { hour: 'numeric' });
      let snake = '', fire = '', wind = '';
      if (cur) {
        const t = cur.temperature_2m, rh = cur.relative_humidity_2m, g = cur.wind_gusts_10m;
        snake = t < 55 ? ['Low', 'ok'] : t < 65 ? ['Moderate', 'warn'] : t <= 90 ? ['High', 'bad'] : ['Moderate (hiding in shade, out at dusk)', 'warn'];
        fire = rh <= 15 && g >= 25 ? ['Critical', 'bad'] : rh < 25 && g >= 15 ? ['Elevated', 'warn'] : ['Low', 'ok'];
        const from = F.geo.cardinal(cur.wind_direction_10m), to = F.geo.cardinal((cur.wind_direction_10m + 180) % 360);
        wind = `Wind from ${from} at ${Math.round(cur.wind_speed_10m)} mph. Approach animals from the ${to} side, walking into the wind, so they can't smell you.`;
      }
      const tag = ([t, l]) => `<span class="badge" style="background:${l === 'bad' ? '#4a1d1d' : l === 'warn' ? '#4a3a12' : '#1d4a2c'}">${F.esc(t)}</span>`;
      el.innerHTML = `
        <h2>Sky & conditions</h2>
        <div class="grid2">
          <div class="stat"><b>${F.fmtTime(T.sunrise)}</b><span>sunrise · first light ${F.fmtTime(T.dawn)}</span></div>
          <div class="stat"><b>${F.fmtTime(T.sunset)}</b><span>sunset · last light ${F.fmtTime(T.dusk)}</span></div>
          <div class="stat"><b>${F.fmtTime(T.goldenHour)}</b><span>evening golden hour</span></div>
          <div class="stat"><b>${elev != null ? elev.toLocaleString() + ' ft' : F.state.alt != null ? Math.round(F.ft(F.state.alt)) + ' ft' : '–'}</b><span>elevation here (${elev != null ? 'USGS' : 'GPS'})</span></div>
        </div>
        <div class="card"><div class="row between"><h3>Wildlife activity today</h3><span class="small">estimate</span></div>
          <div class="bars">${act.map((v, h) => `<div class="${h === now.getHours() ? 'now' : best.includes(h) ? 'hot' : ''}" style="height:${Math.max(4, v)}%" title="${hh(h)}: ${v}"></div>`).join('')}</div>
          <div class="axis"><span>12a</span><span>6a</span><span>12p</span><span>6p</span><span>11p</span></div>
          <p style="margin:8px 0 0;font-size:14.5px">Best windows: <b>${best.map(hh).join(', ')}</b>. Green bars are the peaks, orange is now.</p>
          <p class="small" style="margin:4px 0 0">Built from dawn/dusk timing, solunar periods and weather. A rule of thumb, not measured data.</p></div>
        <div class="card row" style="flex-wrap:nowrap;gap:14px">${this.moonSVG(mi.phase)}
          <div><h3 style="margin:0">${this.phaseName(mi.phase)}</h3><div class="mut">${Math.round(mi.fraction * 100)}% lit · rises ${F.fmtTime(sol.rise)} · sets ${F.fmtTime(sol.set)}</div>
          <div style="font-size:14px;margin-top:4px">Major: ${sol.major.map(win).join(', ') || '–'}<br>Minor: ${sol.minor.map(win).join(', ') || '–'}</div></div></div>
        ${cur ? `<div class="card"><div class="row between"><h3>Right now</h3><span class="small">Open-Meteo</span></div>
          <div class="row" style="gap:16px"><div class="big">${Math.round(cur.temperature_2m)}°F</div><div class="mut">${F.esc(this.WX[cur.weather_code] || '')}<br>feels ${Math.round(cur.apparent_temperature)}° · humidity ${cur.relative_humidity_2m}%<br>gusts ${Math.round(cur.wind_gusts_10m)} mph</div></div>
          <p style="font-size:14.5px;margin:8px 0">${F.esc(wind)}</p>
          <dl class="kv"><dt>Rattlesnake activity</dt><dd>${tag(snake)}</dd><dt>Fire weather</dt><dd>${tag(fire)} <span class="small">check NWS for Red Flag Warnings</span></dd><dt>UV max today</dt><dd>${wx.daily?.uv_index_max?.[0] ?? '–'}</dd></dl></div>
          <div class="card"><h3>Next 3 days</h3>${(wx.daily?.time || []).map((d, i) => `<div class="row between" style="padding:4px 0;border-bottom:1px solid var(--line)"><span>${new Date(d + 'T12:00').toLocaleDateString([], { weekday: 'short' })} · ${F.esc(this.WX[wx.daily.weather_code[i]] || '')}</span><span>${Math.round(wx.daily.temperature_2m_max[i])}° / ${Math.round(wx.daily.temperature_2m_min[i])}° · rain ${wx.daily.precipitation_probability_max[i] ?? 0}%</span></div>`).join('')}</div>`
          : '<div class="card mut">Weather loads when you have signal.</div>'}`;
    };
    draw(null, null);
    const [wx, elev] = await Promise.all([this.weather().catch(() => null), this.elevation().catch(() => null)]);
    if (F.ui.tab === 'sky') draw(wx, elev);
  }
};
