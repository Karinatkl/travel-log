/* 2026–2027 連續旅行行事曆 — 由 site.data.trips 即時渲染（12 月 2026 直接接 1 月 2027） */
(function () {
  var CFG = window.CAL || {};
  var YEARS = (CFG.years && CFG.years.length) ? CFG.years.slice() : [CFG.year || new Date().getFullYear()];
  YEARS.sort();
  var BASE = (CFG.base || "/").replace(/\/$/, "");
  var TRIPS = (CFG.trips || []).filter(function (t) {
    return t && t.start_date && t.end_date;
  });

  var COLORS = {
    SPORT: "#B45309", DIGITAL_NOMAD: "#0E7490", LEISURE: "#6D28D9",
    BUSINESS: "#334155", FAMILY: "#B23A48", TRANSIT: "#0F766E"
  };
  var ZH = ["一月","二月","三月","四月","五月","六月","七月","八月","九月","十月","十一月","十二月"];
  var EN = ["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"];
  var WD = ["一","二","三","四","五","六","日"];

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function parseD(s) { var p = String(s).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function key(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function mid(y, m) { return y + pad(m); }              /* 202611 */
  function shortTag(t) {
    var name = String(t.title_zh || "").replace(/^\d{4}\.\d{4}-\d{4}\s*/, "");
    name = name.split("（")[0].split("(")[0].trim();
    return name || t.city || t.country || t.trip_id;
  }
  function link(t) {
    var p = String(t.path || "").replace(/^\/|\/$/g, "").replace(/\.md$/i, "");
    return BASE + "/" + p + "/";
  }
  function linked(t) {
    return t.path ? '<a href="' + link(t) + '">' + esc(t.title) + "</a>"
                  : '<span class="cal-off">' + esc(t.title) + "</span>";
  }
  var COVERS = {};
  (window.CAL_COVER_ROWS || []).forEach(function (row) {
    var p = String(row).split("|");
    if (p[0] && p[1]) COVERS[p[0]] = p[1];
  });
  function cover(t) {
    return BASE + "/photos/" + t.id + "/" + (COVERS[t.id] || "cover.jpg");
  }

  /* ── 準備資料 ── */
  var trips = TRIPS.map(function (t) {
    return {
      raw: t, id: t.trip_id, path: t.detail_path || "", title: String(t.title_zh || "").replace(/^\d{4}\.\d{4}-\d{4}\s*/, ""),
      tag: shortTag(t), type: t.trip_type || "", kind: t.trip_type || "",
      color: COLORS[t.trip_type] || "#B5502F",
      start: parseD(t.start_date), end: parseD(t.end_date),
      nights: t.nights || "", with_: String(t.companions || "").replace(/^WITH:/, ""),
      city: t.city || "", country: t.country || ""
    };
  }).filter(function (t) {
    return YEARS.indexOf(t.start.getFullYear()) >= 0 || YEARS.indexOf(t.end.getFullYear()) >= 0;
  });

  var DAY = {};
  trips.forEach(function (t) {
    var d = new Date(t.start.getTime());
    while (d <= t.end) { DAY[key(d)] = t; d.setDate(d.getDate() + 1); }
  });

  /* 每段行程喺某年某月嘅覆蓋範圍 */
  function spanIn(t, y, m) {
    var s = new Date(Math.max(t.start, new Date(y, m - 1, 1)));
    var e = new Date(Math.min(t.end, new Date(y, m, 0)));
    return s <= e ? { s: s, e: e, days: Math.round((e - s) / 864e5) + 1 } : null;
  }
  function monthTrips(y, m) {
    return trips.filter(function (t) { return spanIn(t, y, m); });
  }

  /* ── 封面數字 ── */
  var daysOnRoad = trips.reduce(function (a, t) {
    return a + Math.round((t.end - t.start) / 864e5) + 1;
  }, 0);
  var nights = trips.reduce(function (a, t) { return a + (+t.nights || 0); }, 0);

  var stats = document.getElementById("calStats");
  if (stats) {
    stats.innerHTML =
      '<div><b>' + (12 * YEARS.length) + '</b>個月</div>' +
      '<div><b>' + pad(trips.length) + '</b>趟旅行</div>' +
      '<div><b>' + daysOnRoad + '</b>日出走</div>' +
      '<div><b>' + nights + '</b>晚異地</div>';
  }

  var route = document.getElementById("calRoute");
  var names = ["香港"];
  {
    trips.slice().sort(function (a, b) { return a.start - b.start; })
      .forEach(function (t) { if (names.indexOf(t.tag) < 0) names.push(t.tag); });
    var rtext = names.map(function (n, i) { return (i === 0 ? n : "<em>" + n + "</em>"); }).join(" → ");
    if (route) route.innerHTML = rtext;
  }

  /* ── 封面迷你月（只列有行程嘅月，橫跨兩年） ── */
  var minis = document.getElementById("calMinis");
  if (minis) {
    var html = "", shown = 0;
    YEARS.forEach(function (y) {
      for (var m = 1; m <= 12; m++) {
        if (shown >= 12) return;
        var mt = monthTrips(y, m);
        if (!mt.length) continue;
        var nDays = new Date(y, m, 0).getDate();
        var bars = "", tags = [], seen = {};
        for (var d = 1; d <= nDays; d++) {
          var t = DAY[y + "-" + pad(m) + "-" + pad(d)];
          if (t) {
            bars += '<i style="background:' + t.color + '"></i>';
            if (!seen[t.tag]) { seen[t.tag] = 1; tags.push(t.tag); }
          } else bars += "<i></i>";
        }
        html += '<div class="cal-mn"><b>' + pad(m) + " " + EN[m - 1].slice(0, 3) +
                '<em>' + String(y).slice(2) + "</em></b>" +
                '<div class="bars">' + bars + "</div>" +
                '<div class="dots">' + tags.join("·") + "</div></div>";
        shown++;
      }
    });
    minis.innerHTML = html;
  }

  /* ── 逐月頁（2026-01 → 2027-12，連續） ── */
  var wrap = document.getElementById("calMonths");
  var chips = document.getElementById("calChips");
  var monthHTML = "", chipHTML = "";

  YEARS.forEach(function (YEAR) {
    monthHTML += '<div class="cal-yr" id="y-' + YEAR + '">' +
      "<span>" + YEAR + "</span><em>JANUARY – DECEMBER " + YEAR + "</em></div>";
    chipHTML += '<span class="cal-chip-yr">' + String(YEAR).slice(2) + "</span>";

    for (var mm = 1; mm <= 12; mm++) {
      var first = new Date(YEAR, mm - 1, 1);
      var ndays = new Date(YEAR, mm, 0).getDate();
      var lead = (first.getDay() + 6) % 7; /* 星期一 = 0 */
      var cells = "";
      for (var i = 0; i < lead; i++) cells += '<div class="cal-cell void"></div>';

      var mTrips = monthTrips(YEAR, mm), within = 0;
      mTrips.forEach(function (t) { within += spanIn(t, YEAR, mm).days; });

      var prevTrip = null;
      for (var dd = 1; dd <= ndays; dd++) {
        var dateObj = new Date(YEAR, mm - 1, dd);
        var tt = DAY[key(dateObj)];
        if (tt) {
          var rgb = hexRGB(tt.color);
          var mark = (prevTrip !== tt)
            ? '<span class="chip">' + esc(tt.tag) + "</span>"
            : '<span class="dot"></span>';
          cells += '<div class="cal-cell on" style="--c:' + tt.color +
                   ';--bg2:rgba(' + rgb + ',.14);--bd2:rgba(' + rgb + ',.5)">' +
                   '<span class="d">' + dd + "</span>" + mark + "</div>";
        } else {
          cells += '<div class="cal-cell"><span class="d">' + dd + "</span></div>";
        }
        prevTrip = tt || null;
      }

      /* 左欄：行程卡 + 相 */
      var side = "";
      mTrips.forEach(function (t) {
        side += '<div class="cal-tcard" style="--c:' + t.color + '">' +
                linked(t) +
                '<div class="meta">' + (t.start.getMonth() + 1) + "." + pad(t.start.getDate()) +
                " – " + (t.end.getMonth() + 1) + "." + pad(t.end.getDate()) +
                (t.nights ? " · " + t.nights + " 晚" : "") + "</div>" +
                '<div class="kind">' + esc(t.kind) + "</div>" +
                (t.with_ ? '<div class="with">WITH：' + esc(t.with_) + "</div>" : "") +
                "</div>" +
                '<div class="cal-ph"><img loading="lazy" src="' + cover(t) + '" alt="' + esc(t.tag) +
                '" onerror="this.closest(\'.cal-ph\').classList.add(\'cal-ph-none\');this.remove()">' +
                '<div class="cap">' + esc(t.tag) + " · " +
                (t.start.getMonth() + 1) + "." + pad(t.start.getDate()) + "</div></div>";
      });

      if (!mTrips.length) {
        var mv = "";
        for (var v = 0; v < lead; v++) mv += '<i class="v"></i>';
        for (var md = 1; md <= ndays; md++) mv += "<i></i>";
        monthHTML +=
          '<section class="cal-m slim" id="m-' + mid(YEAR, mm) + '" data-has="0" data-y="' + YEAR + '">' +
          '<div class="cal-mhead"><span class="cal-no">' + pad(mm) + "</span>" +
          "<h2>" + ZH[mm - 1] + '</h2><span class="cal-en">' + EN[mm - 1] + " " + YEAR + "</span></div>" +
          '<div class="cal-slim"><div class="cal-mini">' + mv + "</div>" +
          '<div class="cal-slim-note">01 – ' + pad(ndays) + " " + EN[mm - 1].slice(0, 3) + " " + YEAR +
          " · 未有行程</div></div></section>";
        chipHTML += '<button class="cal-chip" data-m="' + mid(YEAR, mm) + '">' + pad(mm) + "</button>";
        continue;
      }

      monthHTML +=
        '<section class="cal-m" id="m-' + mid(YEAR, mm) + '" data-has="1" data-y="' + YEAR + '">' +
        '<div class="cal-mhead"><span class="cal-no">' + pad(mm) + "</span>" +
        "<h2>" + ZH[mm - 1] + '</h2><span class="cal-en">' + EN[mm - 1] + " " + YEAR + "</span>" +
        '<span class="cal-stat">' + (within
          ? "本月 " + within + " 日出走 · " + mTrips.length + " 段行程"
          : "本月 0 日出走") + "</span></div>" +
        '<div class="cal-body"><div class="cal-side">' + side + "</div>" +
        '<div class="cal-grid"><div class="cal-whead">' + WD.map(function (w) { return "<span>" + w + "</span>"; }).join("") +
        '</div><div class="cal-cells">' + cells + "</div>" +
        '<div class="cal-legend">' + legendHTML(mTrips) + "</div></div></div></section>";

      chipHTML += '<button class="cal-chip has" data-m="' + mid(YEAR, mm) +
        '" style="--c:' + mTrips[0].color + '">' + pad(mm) + "</button>";
    }
  });

  function legendHTML(list) {
    return (list || []).map(function (t) {
      return '<span><i style="background:' + t.color + '"></i>' + esc(t.tag) + "</span>";
    }).join("");
  }
  function hexRGB(h) {
    h = String(h).replace("#", "");
    return parseInt(h.slice(0, 2), 16) + "," + parseInt(h.slice(2, 4), 16) + "," + parseInt(h.slice(4, 6), 16);
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function goTo(id) {
    var target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (wrap) wrap.innerHTML = monthHTML;
  if (chips) chips.innerHTML = chipHTML;

  /* ── 跳到有行程嘅月份 ── */
  var jump = document.getElementById("calJump");
  if (jump) {
    var links = [];
    YEARS.forEach(function (y) {
      for (var m = 1; m <= 12; m++) {
        if (monthTrips(y, m).length) {
          links.push('<a href="#m-' + mid(y, m) + '">' + y + "·" + m + "月</a>");
        }
      }
    });
    jump.innerHTML = links.join("");
    jump.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (!a) return;
      e.preventDefault();
      goTo(a.getAttribute("href").slice(1));
    });
  }

  /* ── 年份掣 ── */
  var years = document.getElementById("calYears");
  if (years) {
    years.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (!a) return;
      e.preventDefault();
      goTo("y-" + a.dataset.y);
    });
  }
  function markYear(y) {
    Array.prototype.forEach.call(years ? years.querySelectorAll("a") : [], function (a) {
      a.classList.toggle("on", a.dataset.y === String(y));
    });
  }

  /* ── 月份 chip 跳轉 + 高亮 ── */
  if (chips) {
    chips.addEventListener("click", function (e) {
      var b = e.target.closest(".cal-chip");
      if (!b) return;
      goTo("m-" + b.dataset.m);
    });
  }
  var active = null;
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var sec = en.target;
        if (sec.classList.contains("cal-yr")) { markYear(sec.id.slice(2)); return; }
        active = sec.id.slice(2);
        markYear(active.slice(0, 4));
        Array.prototype.forEach.call(chips ? chips.children : [], function (c) {
          if (c.classList.contains("cal-chip")) c.classList.toggle("on", c.dataset.m === active);
        });
      });
    }, { rootMargin: "-45% 0px -45% 0px" });
    Array.prototype.forEach.call(document.querySelectorAll(".cal-m, .cal-yr"), function (s) { io.observe(s); });
  }

  /* ── 只睇有行程 ── */
  var tog = document.getElementById("onlyTrips");
  if (tog) {
    var saved = false;
    try { saved = localStorage.getItem("calOnlyTrips") === "1"; } catch (err) {}
    tog.checked = saved;
    var apply = function () {
      var only = tog.checked;
      Array.prototype.forEach.call(document.querySelectorAll(".cal-m"), function (s) {
        s.style.display = (only && s.dataset.has !== "1") ? "none" : "";
      });
      Array.prototype.forEach.call(chips ? chips.children : [], function (c) {
        if (c.classList.contains("cal-chip")) {
          c.style.display = (only && !c.classList.contains("has")) ? "none" : "";
        }
      });
      try { localStorage.setItem("calOnlyTrips", only ? "1" : "0"); } catch (err) {}
    };
    tog.addEventListener("change", apply);
    apply();
  }

  /* ── 封面滑鼠微傾（只限有滑鼠） ── */
  var book = document.getElementById("calBook");
  if (book && window.matchMedia("(hover: hover)").matches) {
    var stage = book.parentNode;
    stage.addEventListener("pointermove", function (e) {
      var r = stage.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      book.style.transform = "translateY(-4px) rotateY(" + (-24 + x * 8) + "deg) rotateX(" + (8 - y * 6) + "deg) rotateZ(-1.4deg)";
    });
    stage.addEventListener("pointerleave", function () {
      book.style.transform = "";
    });
  }

  /* ── 由 /calendar/2027/ 或 #y-2027 直接跳去該年 ── */
  function hashJump() {
    var h = String(location.hash || "").replace("#", "");
    if (!h) return;
    var id = /^\d{4}$/.test(h) ? "y-" + h : h;
    if (document.getElementById(id)) {
      setTimeout(function () { goTo(id); }, 60);
    }
  }
  hashJump();
  window.addEventListener("hashchange", hashJump);
})();