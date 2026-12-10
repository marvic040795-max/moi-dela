/* Свой часовой пояс приложения (localStorage mytasks_tz = IANA-имя, пусто = как на устройстве).
   Грузится первым: подменяет Date, чтобы «местное» время везде считалось в выбранном поясе. */
(function () {
  var Z = ""; try { Z = localStorage.getItem("mytasks_tz") || ""; } catch (e) {}
  if (!Z) return;
  var N = Date, fmt;
  try { fmt = new Intl.DateTimeFormat("en-US", { timeZone: Z, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }); } catch (e) { return; }
  var cache = {};
  function offAt(ts) {   // смещение пояса от UTC в минутах на момент ts
    var k = Math.floor(ts / 6e4); if (cache[k] != null) return cache[k];
    var p = {}; fmt.formatToParts(new N(ts)).forEach(function (x) { p[x.type] = +x.value; });
    var loc = N.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second);
    var o = Math.round((loc - Math.floor(ts / 1000) * 1000) / 6e4);
    if (Object.keys(cache).length > 5000) cache = {}; cache[k] = o; return o;
  }
  function fromLocal(y, mo, d, h, mi, s, ms) {
    var g = N.UTC(y, mo, d, h, mi, s, ms); if (isNaN(g)) return NaN;
    var t = g - offAt(g) * 6e4; t = g - offAt(t) * 6e4; return t;
  }
  function parts(ts) { var o = offAt(ts), d = new N(ts + o * 6e4); return [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds(), d.getUTCDay()]; }
  var RX = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?$/;
  function VDate(a, b, c, d, e, f, g) {
    var n = arguments.length;
    if (!(this instanceof VDate)) return new N().toString();
    var t;
    if (n === 0) t = N.now();
    else if (n === 1) {
      if (typeof a === "string") { var m = RX.exec(a); t = m ? fromLocal(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0), m[7] ? +(m[7] + "00").slice(0, 3) : 0) : N.parse(a); }
      else t = +a;
    } else { var y = +a; if (y >= 0 && y <= 99) y += 1900; t = fromLocal(y, +b, c === undefined ? 1 : +c, +(d || 0), +(e || 0), +(f || 0), +(g || 0)); }
    var o = new N(t); Object.setPrototypeOf(o, VDate.prototype); return o;
  }
  VDate.prototype = Object.create(N.prototype, { constructor: { value: VDate, writable: true, configurable: true } });
  VDate.now = N.now; VDate.UTC = N.UTC; VDate.parse = N.parse;
  var P = N.prototype;
  var G = { getFullYear: 0, getMonth: 1, getDate: 2, getHours: 3, getMinutes: 4, getSeconds: 5, getMilliseconds: 6, getDay: 7 };
  Object.keys(G).forEach(function (k) { var i = G[k]; VDate.prototype[k] = function () { var t = this.getTime(); return isNaN(t) ? NaN : parts(t)[i]; }; });
  VDate.prototype.getYear = function () { return this.getFullYear() - 1900; };
  VDate.prototype.getTimezoneOffset = function () { var t = this.getTime(); return isNaN(t) ? NaN : -offAt(t); };
  function setter(name, first, max) {   // first — индекс первого поля в parts, max — сколько аргументов принимает
    VDate.prototype[name] = function () {
      var t = this.getTime(); if (isNaN(t)) { if (name !== "setFullYear") return NaN; t = 0; }
      var p = parts(t).slice(0, 7);
      for (var i = 0; i < max && i < arguments.length; i++) p[first + i] = +arguments[i];
      var r = fromLocal(p[0], p[1], p[2], p[3], p[4], p[5], p[6]); P.setTime.call(this, r); return r;
    };
  }
  setter("setFullYear", 0, 3); setter("setMonth", 1, 2); setter("setDate", 2, 1); setter("setHours", 3, 4); setter("setMinutes", 4, 3); setter("setSeconds", 5, 2); setter("setMilliseconds", 6, 1);
  ["toLocaleString", "toLocaleDateString", "toLocaleTimeString"].forEach(function (k) {
    VDate.prototype[k] = function (loc, opt) { return P[k].call(this, loc, Object.assign({ timeZone: Z }, opt || {})); };
  });
  var WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], p2 = function (n) { return (n < 10 ? "0" : "") + n; };
  VDate.prototype.toDateString = function () { var p = parts(this.getTime()); return WD[p[7]] + " " + MN[p[1]] + " " + p2(p[2]) + " " + p[0]; };
  VDate.prototype.toTimeString = function () { var p = parts(this.getTime()); return p2(p[3]) + ":" + p2(p[4]) + ":" + p2(p[5]); };
  VDate.prototype.toString = function () { return isNaN(this.getTime()) ? "Invalid Date" : this.toDateString() + " " + this.toTimeString(); };
  window.Date = VDate; window.__tzZone = Z;
})();
