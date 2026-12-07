(function () {
  "use strict";

  const features = {
    pagesExport: true
  };

  function sampleProject() {
    const performers = [
      { id: "01", role: "领舞 · Lead", start: "D3", end: "C3", movement: "向前一步" },
      { id: "02", role: "左翼 · Left Wing", start: "B4", end: "B3", movement: "向左两步" },
      { id: "03", role: "右翼 · Right Wing", start: "E4", end: "E3", movement: "向右两步" },
      { id: "04", role: "中左 · Center Left", start: "C5", end: "D4", movement: "斜向前" },
      { id: "05", role: "中右 · Center Right", start: "D5", end: "C4", movement: "斜向前" },
      { id: "06", role: "后排 · Rear Line", start: "F5", end: "F4", movement: "停留并转身" },
      { id: "07", role: "前左 · Front Left", start: "A4", end: "B4", movement: "向后交叉" },
      { id: "08", role: "前右 · Front Right", start: "G4", end: "F4", movement: "向后交叉" },
      { id: "09", role: "后中 · Back Center", start: "F6", end: "E5", movement: "向前一步" }
    ];
    const positions = [
      [[0, 0.3], [-3, -0.5], [3, -0.5], [-1.4, -2], [1.4, -2], [0, -3], [-3.2, 1.6], [3.2, 1.6], [0, -3.5]],
      [[-0.8, 1], [-3.6, 0.5], [3.6, 0.5], [-0.5, -1], [0.5, -1], [0, -2.7], [-2.6, 1.8], [2.6, 1.8], [0, -3.3]],
      [[0, 1.4], [-3.4, 0], [3.4, 0], [-1.7, 0], [1.7, 0], [0, -1.7], [-2.8, 1.2], [2.8, 1.2], [0, -3]],
      [[0, 1.3], [-2.9, 0.1], [2.9, 0.1], [-1.5, -1.5], [1.5, -1.5], [0, -2.8], [-3.1, 1.5], [3.1, 1.5], [0, -3.4]]
    ];
    const descriptions = [
      [18, "Opening Turn", "向右半步，在中心汇合", "扇尖朝东", "open"],
      [34, "Ribbon Sweep", "扫一次后收回腰侧", "扇尖朝东北", "sweep"],
      [51, "Five-Point Line", "保持五点横线，左脚在前", "扇尖朝北", "waist"],
      [67, "Flower Opening", "用两拍缓慢展开", "扇尖朝舞台中心", "raised"]
    ];
    return {
      version: 1, title: "繁花初开", stage: { width: 10, depth: 8 }, performers,
      keyframes: descriptions.map((d, frame) => ({
        time: d[0], title: d[1], action: d[2], direction: d[3],
        actors: performers.map((p, i) => ({
          id: p.id, x: positions[frame][i][0], z: positions[frame][i][1], rotation: frame === 1 ? (i % 2 ? -25 : 25) : 0, turn: "auto",
          pose: d[4], leftFan: { open: 180, rotation: -20 },
          rightFan: { open: 180, rotation: 20 }
        }))
      }))
    };
  }
  if (typeof document === "undefined") {
    if (typeof module !== "undefined") module.exports = sampleProject();
    return;
  }

  const $ = id => document.getElementById(id);
  const readOnly = Boolean(window.REHEARSAL_PRESENTATION);
  const storageKey = "fan-dance-project-v1";
  const sessionKey = "fan-dance-view-v1";
  const clone = obj => JSON.parse(JSON.stringify(obj));
  const notice = message => { $("notice").textContent = message; };
  const handDefaults = { x: 0, y: 0, z: 0, rotationX: 0, rotationY: 0, rotationZ: 0 };
  const fanDefaults = { x: 0, y: 0, z: 0, rotationX: 0, rotationZ: 0 };
  const legacyPositionFields = [
    { key: "x", label: "左右位置", min: -.5, max: .5, step: .01, unit: "" },
    { key: "y", label: "上下位置", min: -.5, max: .5, step: .01, unit: "" },
    { key: "z", label: "前后位置", min: -.5, max: .5, step: .01, unit: "" }
  ];
  const partFields = [
    { key: "rotationX", label: "前后转动", min: -180, max: 180, step: 1, unit: "°" },
    { key: "rotationY", label: "左右转动", min: -180, max: 180, step: 1, unit: "°" },
    { key: "rotationZ", label: "侧向转动", min: -180, max: 180, step: 1, unit: "°" }
  ];
  const fanFields = [
    { key: "open", label: "扇面开合", min: 0, max: 180, step: 1, unit: "°" },
    ...partFields.filter(field => field.key !== "rotationY"),
    { key: "rotation", label: "左右转动", min: -180, max: 180, step: 1, unit: "°" }
  ];
  const partNames = { leftHand: "左手", rightHand: "右手", leftFan: "左扇子", rightFan: "右扇子" };
  const mirrorPart = value => ({
    ...clone(value),
    rotationY: value.rotationY === undefined ? undefined : -value.rotationY,
    rotationZ: value.rotationZ === undefined ? undefined : -value.rotationZ,
    rotation: value.rotation === undefined ? undefined : -value.rotation
  });
  const mirrorActor = actor => {
    const mirrored = clone(actor);
    mirrored.x = -actor.x;
    mirrored.rotation = -actor.rotation;
    mirrored.turn = actor.turn === "left" ? "right" : actor.turn === "right" ? "left" : "auto";
    mirrored.pose = actor.pose === "kneel-left" ? "kneel-right" : actor.pose === "kneel-right" ? "kneel-left" : actor.pose;
    mirrored.leftHand = mirrorPart(actor.rightHand);
    mirrored.rightHand = mirrorPart(actor.leftHand);
    mirrored.leftFan = mirrorPart(actor.rightFan);
    mirrored.rightFan = mirrorPart(actor.leftFan);
    return mirrored;
  };
  const poseAngles = {
    open: [1.05, -1.05], raised: [.35, -.35], waist: [2.05, -2.05], sweep: [1.55, -.5],
    "kneel-left": [.8, -.55], "kneel-right": [.55, -.8]
  };
  const legPoses = {
    open: { bodyY: 0, legs: [[0, 0], [0, 0]] },
    raised: { bodyY: 0, legs: [[0, 0], [0, 0]] },
    waist: { bodyY: 0, legs: [[0, 0], [0, 0]] },
    sweep: { bodyY: 0, legs: [[0, 0], [0, 0]] },
    "kneel-left": { bodyY: -.24, legs: [[-.9, 1.7], [1, 0]] },
    "kneel-right": { bodyY: -.24, legs: [[1, 0], [-.9, 1.7]] }
  };
  const string = (v, max, required) => {
    if (typeof v !== "string" || v.length > max || (required && !v.trim())) throw Error("文字字段无效或过长");
    return v;
  };
  const number = (v, min, max) => {
    if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max) throw Error("数字字段超出允许范围");
    return v;
  };
  function validate(raw) {
    if (!raw || typeof raw !== "object" || raw.version !== 1 || !Array.isArray(raw.performers) || ![6, 9].includes(raw.performers.length) || !Array.isArray(raw.keyframes) || raw.keyframes.length < 1 || raw.keyframes.length > 200) throw Error("需要版本 1、六或九名成员和 1–200 个关键帧");
    const music = raw.music == null ? null : (
      raw.music && typeof raw.music === "object"
        ? { name: string(raw.music.name, 255, true), type: string(raw.music.type || "", 100, false), duration: number(raw.music.duration, 0, 36000) }
        : (() => { throw Error("音乐信息无效"); })()
    );
    const ids = ["01", "02", "03", "04", "05", "06", "07", "08", "09"];
    const sample = sampleProject();
    const samplePerformer = id => sample.performers.find(p => p.id === id);
    const performers = ids.map(id => {
      const found = raw.performers.filter(p => p && p.id === id);
      if (found.length > 1) throw Error("成员编号不能重复");
      if (!found.length && Number(id) <= 6) throw Error("成员编号必须为 01–09 且不重复");
      const p = found[0] || samplePerformer(id);
      return {
        id, name: string(p.name || "成员 " + id, 30, true), role: string(p.role, 100, true),
        start: string(p.start, 30, true), end: string(p.end, 30, true), movement: string(p.movement, 200, false)
      };
    });
    const offsets = (value, defaults, fields) => {
      if (value !== undefined && (!value || typeof value !== "object" || Array.isArray(value))) throw Error("手部或扇子参数无效");
      const source = value === undefined ? {} : value;
      return Object.fromEntries(fields.filter(field => Object.hasOwn(defaults, field.key)).map(field => [
        field.key, source[field.key] === undefined ? defaults[field.key] : number(source[field.key], field.min, field.max)
      ]));
    };
    const fan = f => {
      if (!f || typeof f !== "object") throw Error("缺少扇子数据");
      return { open: number(f.open, 0, 180), rotation: number(f.rotation, -180, 180), ...offsets(f, fanDefaults, [...legacyPositionFields, ...fanFields]) };
    };
    const stage = raw.stage || { width: 10, depth: 8 };
    if (!stage || typeof stage !== "object") throw Error("舞台尺寸无效");
    const stageSize = { width: number(stage.width, 4, 30), depth: number(stage.depth, 4, 24) };
    const xLimit = stageSize.width / 2 - .2, zLimit = stageSize.depth / 2 - .2;
    const keyframes = raw.keyframes.map(f => {
      if (!f || typeof f !== "object" || !Array.isArray(f.actors) || ![6, 9].includes(f.actors.length)) throw Error("每个关键帧必须有六或九名成员");
      return {
        time: number(f.time, 0, 3600), title: string(f.title, 100, true), action: string(f.action, 300, false), direction: string(f.direction, 300, false),
        actors: ids.map(id => {
          const found = f.actors.filter(a => a && a.id === id);
          if (found.length > 1 || (!found.length && Number(id) <= 6)) throw Error("关键帧成员编号无效");
          const a = found[0] || sample.keyframes[Math.min(raw.keyframes.indexOf(f), sample.keyframes.length - 1)].actors[Number(id) - 1];
          if (!Object.hasOwn(poseAngles, a.pose)) throw Error("姿势无效");
          const turn = a.turn === undefined ? "auto" : a.turn;
          if (!["auto", "left", "right"].includes(turn)) throw Error("转向方向无效");
          return { id, x: number(a.x, -xLimit, xLimit), z: number(a.z, -zLimit, zLimit), rotation: number(a.rotation, -360, 360), turn, pose: a.pose, leftHand: offsets(a.leftHand, handDefaults, [...legacyPositionFields, ...partFields]), rightHand: offsets(a.rightHand, handDefaults, [...legacyPositionFields, ...partFields]), leftFan: fan(a.leftFan), rightFan: fan(a.rightFan) };
        })
      };
    }).sort ( (a, b) => a.time - b.time);
    if (keyframes.some((f, i) => i && f.time - keyframes[i - 1].time < 0.01)) throw Error("关键帧时间不能重复");
    return { version: 1, title: string(raw.title, 100, true), stage: stageSize, performers, keyframes, music };
  }

  let project;
  try {
    const stored = readOnly ? window.REHEARSAL_PRESENTATION : JSON.parse(localStorage.getItem(storageKey) || "null");
    project = stored === null ? validate(sampleProject()) : validate(stored);
  } catch (error) {
    project = validate(sampleProject());
    notice("无法读取保存的节目，当前显示示例数据：" + (error instanceof Error ? error.message : "数据无效"));
  }
  let savedView = {};
  try { if (!readOnly) savedView = JSON.parse(localStorage.getItem(sessionKey) || "{}"); } catch (_) {}
  const query = new URLSearchParams(location.search);
  if (query.has("actor") && /^[0-8]$/.test(query.get("actor"))) savedView.selected = Number(query.get("actor"));
  if (query.get("view") === "first" || query.get("view") === "overview") savedView.mode = query.get("view");
  if (query.has("t") && query.get("t").trim() !== "" && Number.isFinite(Number(query.get("t")))) savedView.time = Number(query.get("t"));
  let selected = Number.isInteger(savedView.selected) && savedView.selected >= 0 && savedView.selected < 9 ? savedView.selected : 0;
  let mode = savedView.mode === "first" ? "first" : "overview";
  let time = typeof savedView.time === "number" && Number.isFinite(savedView.time) ? savedView.time : project.keyframes[0].time;
  time = Math.max(project.keyframes[0].time, Math.min(time, project.keyframes[project.keyframes.length - 1].time));
  let playing = false, lastTick = 0, sceneApi = null;
  let musicFile = null, musicUrl = "", waveformPeaks = [];
  let waveformZoom = 1, waveformOffset = 0;
  let preselectionEnabled = !readOnly && savedView.preselectionEnabled !== false;
  let candidateTime = null;
  let stageTool = "move", selectionLocked = false;
  let loopStart = null, loopEnd = null;
  let transferUndo = null;
  const globalHistory = [];
  let globalHistoryIndex = -1, mutationDepth = 0;
  const presetKey = "fan-dance-action-presets-v1";
  const audio = new Audio();
  audio.preload = "metadata";
  if (readOnly) { document.body.classList.add("presentation"); $("mode-label").textContent = "只读离线演示"; }
  function saveViewState() {
    localStorage.setItem(sessionKey, JSON.stringify({ selected, mode, time, preselectionEnabled }));
  }
  function persist() {
    if (readOnly) return;
    try { localStorage.setItem(storageKey, JSON.stringify(project)); saveViewState(); }
    catch (_) { notice("浏览器无法保存本地状态，请使用「保存 JSON」备份。"); }
  }
  function historySnapshot(label = "编辑") {
    return { label, project: clone(project), selected, mode, time };
  }
  function updateHistoryButtons() {
    if (readOnly) return;
    $("global-undo").disabled = globalHistoryIndex <= 0;
    $("global-redo").disabled = globalHistoryIndex >= globalHistory.length - 1;
    $("global-undo").title = globalHistoryIndex > 0 ? "撤销：" + globalHistory[globalHistoryIndex].label : "无可撤销操作";
    $("global-redo").title = globalHistoryIndex < globalHistory.length - 1 ? "重做：" + globalHistory[globalHistoryIndex + 1].label : "无可重做操作";
  }
  function pushHistory(label) {
    if (readOnly || mutationDepth) return;
    const snapshot = historySnapshot(label);
    const previous = globalHistory[globalHistoryIndex];
    if (previous && JSON.stringify(previous.project) === JSON.stringify(snapshot.project)) return;
    globalHistory.splice(globalHistoryIndex + 1);
    globalHistory.push(snapshot);
    if (globalHistory.length > 100) globalHistory.shift();
    globalHistoryIndex = globalHistory.length - 1;
    updateHistoryButtons();
  }
  function restoreHistory(index) {
    if (readOnly || index < 0 || index >= globalHistory.length) return;
    mutationDepth++;
    const snapshot = globalHistory[index];
    project = validate(snapshot.project); selected = snapshot.selected; mode = snapshot.mode; time = snapshot.time;
    globalHistoryIndex = index; playing = false; audio.pause();
    persist(); render(); pushHistory("键盘移动演员");
    mutationDepth--;
    updateHistoryButtons();
    notice(globalHistoryIndex === 0 ? "已回到本次打开时的状态。" :
      globalHistory[index].label ? "已" + (index < globalHistory.length - 1 ? "撤销" : "重做") + "操作：" + globalHistory[index].label : "已恢复状态");
  }
  const mutate = (label, operation) => {
    if (readOnly) return;
    const result = operation();
    pushHistory(label);
    return result;
  };
  if (!readOnly) {
    globalHistory.push(historySnapshot("初始状态"));
    globalHistoryIndex = 0;
  }
  function viewPersist() {
    if (readOnly) return;
    try { saveViewState(); }
    catch (_) { notice("浏览器无法保存本地视图设置。"); }
  }
  const frameIndex = () => {
    let i = 0;
    while (i + 1 < project.keyframes.length && project.keyframes[i + 1].time <= time + 0.000001) i++;
    return i;
  };
  const fmt = t => String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(Math.floor(t % 60)).padStart(2, "0");
  function interpolated() {
    const i = frameIndex(), a = project.keyframes[i], b = project.keyframes[Math.min(i + 1, project.keyframes.length - 1)];
    const progress = a === b ? 0 : Math.max(0, Math.min(1, (time - a.time) / (b.time - a.time)));
    const t = progress * progress * (3 - 2 * progress);
    const mix = (x, y) => x + (y - x) * t;
    const mixAngle = (from, to, direction = "auto") => {
      let difference = to - from;
      if (direction === "left") {
        if (difference >= 0) difference -= Math.max(1, Math.floor(difference / 360) + 1) * 360;
        else difference = ((difference % 360) + 360) % 360 - 360;
      } else if (direction === "right") {
        if (difference <= 0) difference += Math.max(1, Math.ceil(-difference / 360) + 1) * 360;
        else difference = ((difference % 360) + 360) % 360;
      }
      if (direction !== "auto") return from + difference * t;
      if (Math.abs(difference) >= 360) return from + difference * t;
      let delta = ((difference + 180) % 360 + 360) % 360 - 180;
      if (delta === -180 && difference > 0) delta = 180;
      return from + delta * t;
    };
    return a.actors.map((actor, n) => {
      const next = b.actors[n];
      const mixPart = (from, to) => Object.fromEntries(Object.keys(from).map(key => [key, key.startsWith("rotation") ? mixAngle(from[key], to[key]) : mix(from[key], to[key])]));
      const distance = Math.hypot(next.x - actor.x, next.z - actor.z);
      const fromLegPose = legPoses[actor.pose], toLegPose = legPoses[next.pose];
      return { ...actor, x: mix(actor.x, next.x), z: mix(actor.z, next.z), rotation: mixAngle(actor.rotation, next.rotation, actor.turn),
        armAngles: poseAngles[actor.pose].map((angle, side) => mix(angle, poseAngles[next.pose][side])),
        bodyY: mix(fromLegPose.bodyY, toLegPose.bodyY),
        legPose: fromLegPose.legs.map((leg, side) => leg.map((angle, joint) => mix(angle, toLegPose.legs[side][joint]))),
        legSwing: distance > .001 ? .4 * Math.sin(Math.PI * t) * Math.sin(distance * t * 6) : 0,
        leftHand: mixPart(actor.leftHand, next.leftHand), rightHand: mixPart(actor.rightHand, next.rightHand),
        leftFan: mixPart(actor.leftFan, next.leftFan), rightFan: mixPart(actor.rightFan, next.rightFan) };
    });
  }
  function element(tag, className, text) {
    const el = document.createElement(tag); if (className) el.className = className; if (text !== undefined) el.textContent = text; return el;
  }
  const timelineRows = [];
  let activeTimelineButton = null;
  function renderTimeline(index, revealCurrentFrame) {
    const list = $("timeline-list");
    project.keyframes.forEach((f, i) => {
      let row = timelineRows[i];
      if (!row) {
        const button = element("button", "timeline-item");
        button.type = "button"; button.setAttribute("aria-pressed", "false"); button.dataset.frame = i;
        const rail = element("span", "timeline-rail"); rail.append(element("span", "timeline-dot"));
        const timestamp = element("span", "timeline-time"), title = element("strong"), notes = element("small");
        const copy = element("span", "timeline-copy"); copy.append(title, notes);
        button.append(timestamp, rail, copy);
        button.addEventListener("click", () => seekTo(project.keyframes[i].time));
        row = { button, timestamp, title, notes };
        timelineRows.push(row);
        list.append(button);
      }
      const timestamp = fmt(f.time), notes = f.action + "；" + f.direction;
      if (row.timestamp.textContent !== timestamp) row.timestamp.textContent = timestamp;
      if (row.title.textContent !== f.title) row.title.textContent = f.title;
      if (row.notes.textContent !== notes) row.notes.textContent = notes;
    });
    while (timelineRows.length > project.keyframes.length) timelineRows.pop().button.remove();

    const current = timelineRows[index].button;
    if (current !== activeTimelineButton) {
      activeTimelineButton?.classList.remove("active");
      activeTimelineButton?.setAttribute("aria-pressed", "false");
      current.classList.add("active");
      current.setAttribute("aria-pressed", "true");
      activeTimelineButton = current;
      revealCurrentFrame = true;
    }
    if (!revealCurrentFrame || !list.clientHeight) return;

    const top = list.getBoundingClientRect().top + list.clientTop;
    const bottom = top + list.clientHeight;
    const row = current.getBoundingClientRect();
    if (row.top < top || row.height > list.clientHeight) list.scrollTop += row.top - top;
    else if (row.bottom > bottom) list.scrollTop += row.bottom - bottom;
  }
  document.querySelectorAll("[data-panel-toggle]").forEach(button => {
    const panel = $(button.getAttribute("aria-controls"));
    button.addEventListener("click", () => {
      const expanded = panel.hidden;
      panel.hidden = !expanded;
      button.setAttribute("aria-expanded", String(expanded));
      button.textContent = (expanded ? "收起" : "展开") + button.dataset.panelToggle;
      if (expanded && panel.id === "timeline-panel") renderTimeline(frameIndex(), true);
      drawWaveform();
    });
  });
  const performerRows = [];
  function renderPerformers(index) {
    const people = $("performer-list"), states = interpolated();
    const next = project.keyframes[Math.min(index + 1, project.keyframes.length - 1)];
    project.performers.forEach((p, i) => {
      let row = performerRows[i];
      if (!row) {
        const button = element("button", "performer");
        button.type = "button"; button.dataset.actor = p.id; button.setAttribute("aria-pressed", "false");
        const title = element("strong"), route = element("small"), coordinates = document.createTextNode("");
        const livePosition = element("small"); livePosition.append(coordinates);
        const info = element("span"); info.append(title, route, livePosition);
        const selection = element("span", "performer-state");
        button.append(element("span", "performer-number", p.id), info, selection);
        button.addEventListener("click", () => { selected = i; render(); viewPersist(); });
        row = { button, title, route, coordinates, selection };
        performerRows.push(row);
        people.append(button);
      }
      const state = states[i], dest = next.actors[i];
      const position = "当前位置 (" + state.x.toFixed(1) + ", " + state.z.toFixed(1) + ")";
      const movement = next === project.keyframes[index] ? "终点" : "下拍 → (" + dest.x.toFixed(1) + ", " + dest.z.toFixed(1) + ")";
      const title = p.name + " · " + p.role, route = p.start + " → " + p.end + " · " + p.movement;
      const coordinates = position + " · " + movement;
      if (row.title.textContent !== title) row.title.textContent = title;
      if (row.route.textContent !== route) row.route.textContent = route;
      if (row.coordinates.data !== coordinates) row.coordinates.data = coordinates;
      const active = i === selected;
      if (row.button.classList.contains("active") !== active) {
        row.button.classList.toggle("active", active);
        row.button.setAttribute("aria-pressed", String(active));
        row.selection.textContent = active ? "已选择" : "";
      }
    });
  }
  function renderForm() {
    const frame = project.keyframes[frameIndex()], actor = frame.actors[selected];
    $("frame-time").value = frame.time; $("frame-title").value = frame.title; $("frame-action").value = frame.action; $("frame-direction").value = frame.direction;
    $("editor-actor").textContent = actor.id;
    $("performer-name").value = project.performers[selected].name;
    $("actor-x").min = -project.stage.width / 2 + .2; $("actor-x").max = project.stage.width / 2 - .2;
    $("actor-z").min = -project.stage.depth / 2 + .2; $("actor-z").max = project.stage.depth / 2 - .2;
    $("actor-x").value = actor.x; $("actor-z").value = actor.z; $("actor-rotation").value = actor.rotation; $("actor-turn").value = actor.turn; $("actor-pose").value = actor.pose;
    $("delete-frame").disabled = project.keyframes.length <= 1;
  }
  function render({ updateForm = true, revealCurrentFrame = false } = {}) {
    $("export-project").hidden = readOnly || !features.pagesExport;
    const index = frameIndex(), frame = project.keyframes[index];
    $("current-title").textContent = frame.title;
    $("current-notes").textContent = frame.action + " · " + frame.direction;
    $("selected-badge").textContent = project.performers[selected].name + " · " + project.performers[selected].id;
    const projectEnd = project.keyframes[project.keyframes.length - 1].time;
    const duration = Math.max(projectEnd, project.music?.duration || 0);
    $("time-display").textContent = fmt(time);     $("duration-display").textContent = fmt(duration);
    const scrub = $("timeline-scrubber"); scrub.min = 0; scrub.max = duration || 1; scrub.value = time;
    ["play", "music-play"].forEach(id => {
      $(id).textContent = playing ? "❚❚ 暂停" : "▶ 播放";
      $(id).setAttribute("aria-label", playing ? "暂停时间轴" : "播放时间轴");
    });
    $("view-overview").classList.toggle("active", mode === "overview"); $("view-first-person").classList.toggle("active", mode === "first");
    $("view-overview").setAttribute("aria-pressed", String(mode === "overview")); $("view-first-person").setAttribute("aria-pressed", String(mode === "first"));
    const state = interpolated()[selected], next = project.keyframes[Math.min(index + 1, project.keyframes.length - 1)];
    const destination = next.actors[selected];
    $("canvas-hint").textContent = stageDraft ? "调整舞台：抓住四个橙色角点拖动" :
      mode === "first" ? project.performers[selected].name + " · 成员 " + project.performers[selected].id + " · 拖动环视，1–4 切换方位 · (" + state.x.toFixed(1) + ", " + state.z.toFixed(1) + ") → (" + destination.x.toFixed(1) + ", " + destination.z.toFixed(1) + ")" : readOnly ? "拖空白旋转视角，滚轮缩放" : "拖演员移动，拖扇子编辑";
    $("camera-zoom").hidden = mode !== "overview";
    $("stage-canvas").setAttribute("aria-label", mode === "first" ? "第一人称舞台，拖动或按方向键环视，按 1 到 4 切换方位，Home 复位" : "三维舞台，拖空白旋转视角，滚轮缩放，按 1 到 4 切换方位；编辑模式下拖动演员或扇子，按方向键移动演员");
    $("music-name").textContent = project.music ? project.music.name : "未选择音乐";
    $("music-zoom-label").textContent = waveformZoom.toFixed(1) + "×";
    $("music-zoom-in").disabled = waveformZoom >= 16;
    $("music-zoom-out").disabled = waveformZoom <= 1;
    $("music-pan").max = 1;
    $("music-pan").value = waveformZoom > 1 ? waveformOffset / (1 - 1 / waveformZoom) : 0;
    $("music-pan").disabled = waveformZoom <= 1;
    $("music-status").textContent = project.music && !musicFile && !readOnly ? "打开 JSON 后请重新选择对应音乐文件" : project.music ? "已就绪" : "仅支持浏览器可播放的音频";
    $("music-preselection").checked = preselectionEnabled;
    $("select-candidate").hidden = !preselectionEnabled;
    $("audition-candidate").hidden = !preselectionEnabled;
    $("audition-candidate").disabled = candidateTime === null;
    $("candidate-time").hidden = !preselectionEnabled;
    $("candidate-time").textContent = candidateTime === null ? "尚未预选" : "预选 " + candidateTime.toFixed(2) + " s";
    $("add-music-frame").textContent = preselectionEnabled ? "确认添加预选帧" : "在当前位置添加关键帧";
    $("add-music-frame").disabled = readOnly || !project.music || (preselectionEnabled && candidateTime === null);
    $("music-waveform").setAttribute("aria-label", preselectionEnabled ?
      "音乐波形，点击后预选音乐位置；Ctrl 加滚轮缩放" : "音乐波形，点击定位播放时间；Ctrl 加滚轮缩放");
    $("loop-range").textContent = loopStart === null || loopEnd === null ? "未设置循环" :
      loopStart.toFixed(2) + "–" + loopEnd.toFixed(2) + " s";
    $("loop-clear").disabled = loopStart === null;
    $("music-exact-time").textContent = time.toFixed(2) + " s";
    $("stage-selected").textContent = project.performers[selected].name + " · " + project.performers[selected].id;
    $("selection-lock").checked = selectionLocked;
    document.querySelectorAll(".stage-tool").forEach(button => {
      const active = button.dataset.tool === stageTool;
      button.classList.toggle("active", active); button.setAttribute("aria-pressed", String(active));
    });
    $("stage-canvas").dataset.tool = stageTool;
    const params = new URLSearchParams({ actor: String(selected), view: mode, t: time.toFixed(2) });
    document.querySelectorAll(".site-nav a").forEach(link => { link.href = (link.textContent.includes("3D") ? "stage-3d.html" : "index.html") + "?" + params.toString(); });
    renderTimeline(index, revealCurrentFrame);
    renderPerformers(index);
    if (updateForm) renderForm(); if (sceneApi) sceneApi.update();
    drawWaveform();
    updateHistoryButtons();
  }
  function seekTo(nextTime, { preselect = false } = {}) {
    const duration = Math.max(project.keyframes[project.keyframes.length - 1].time, project.music?.duration || 0);
    time = Math.max(0, Math.min(duration, nextTime));
    if (preselect && preselectionEnabled) candidateTime = time;
    if (audio.src) audio.currentTime = Math.min(time, Number.isFinite(audio.duration) ? audio.duration : time);
    playing = false; audio.pause();
    render({ revealCurrentFrame: true }); viewPersist();
  }
  const roundTime = seconds => Math.round(seconds * 100) / 100;
  const seekFromTimeline = seconds => seekTo(roundTime(seconds), { preselect: true });
  const playbackPosition = () => audio.src && !audio.paused ? audio.currentTime : time;
  function jump(i) { seekTo(project.keyframes[Math.max(0, Math.min(i, project.keyframes.length - 1))].time); }
  $("previous-frame").addEventListener("click", () => jump(frameIndex() - 1));
  $("next-frame").addEventListener("click", () => jump(frameIndex() + 1));
  $("music-preselection").addEventListener("change", e => {
    if (readOnly) return;
    preselectionEnabled = e.target.checked;
    if (!preselectionEnabled) candidateTime = null;
    render(); viewPersist();
  });
  ["music-nudge-back", "music-nudge-forward"].forEach(id => $(id).addEventListener("click", () => {
    seekFromTimeline(time + (id === "music-nudge-back" ? -.1 : .1));
  }));
  document.querySelectorAll(".stage-tool").forEach(button => button.addEventListener("click", () => {
    stageTool = button.dataset.tool; render();
  }));
  $("selection-lock").addEventListener("change", e => { selectionLocked = e.target.checked; render(); });
  $("mirror-performer").addEventListener("click", () => {
    if (readOnly) return;
    const index = frameIndex(), actorIndex = selected;
    const mirrored = mirrorActor(project.keyframes[index].actors[actorIndex]);
    mutate("镜像成员位置与动作", () => { project.keyframes[index].actors[actorIndex] = mirrored; });
    playing = false; time = project.keyframes[index].time; persist(); render();
    notice("已将成员 " + mirrored.id + " 的位置和动作整体镜像到舞台另一侧。");
  });
  function selectedTransferTargets() {
    return Array.from(document.querySelectorAll("#transfer-dialog input[name='transfer-target']:checked"), input => Number(input.value));
  }
  $("open-transfer").addEventListener("click", () => {
    if (readOnly) return;
    const targets = $("transfer-targets"); targets.replaceChildren();
    project.performers.forEach((performer, index) => {
      if (index === selected) return;
      const label = element("label", "transfer-target");
      const checkbox = element("input"); checkbox.type = "checkbox"; checkbox.name = "transfer-target"; checkbox.value = index;
      label.append(checkbox, element("span", "", performer.name + " · " + performer.id)); targets.append(label);
    });
    $("transfer-source").textContent = project.performers[selected].name + " · " + project.performers[selected].id;
    $("transfer-dialog").showModal();
  });
  $("transfer-cancel").addEventListener("click", () => $("transfer-dialog").close());
  $("transfer-apply").addEventListener("click", () => {
    const targets = selectedTransferTargets();
    if (!targets.length) { notice("请至少选择一个目标成员。"); return; }
    const index = frameIndex(), frame = project.keyframes[index], source = frame.actors[selected];
    const mode = $("transfer-mode").value;
    const mirrored = $("transfer-mirror").checked;
    const base = mirrored ? mirrorActor(source) : clone(source);
    transferUndo = { frameIndex: index, actors: clone(targets.map(target => frame.actors[target])) };
    mutate("复制或镜像成员状态", () => targets.forEach(target => {
      const destination = frame.actors[target];
      if (mode === "all" || mode === "position") {
        destination.x = base.x; destination.z = base.z; destination.rotation = base.rotation;
      }
      if (mode === "all" || mode === "action") {
        destination.turn = base.turn; destination.pose = base.pose;
        destination.leftHand = clone(base.leftHand); destination.rightHand = clone(base.rightHand);
        destination.leftFan = clone(base.leftFan); destination.rightFan = clone(base.rightFan);
      }
    }));
    playing = false; time = frame.time; persist(); render(); $("transfer-dialog").close();
    $("transfer-undo").disabled = false;
    notice("已" + (mirrored ? "镜像" : "复制") + "到 " + targets.length + " 名成员。");
  });
  $("transfer-undo").addEventListener("click", () => {
    if (!transferUndo) return;
    transferUndo.actors.forEach(actor => {
      project.keyframes[transferUndo.frameIndex].actors[Number(actor.id) - 1] = clone(actor);
    });
    time = project.keyframes[transferUndo.frameIndex].time; transferUndo = null; persist(); render();
    pushHistory("撤销成员传递");
    $("transfer-undo").disabled = true; notice("已撤销上一次成员复制。");
  });
  function togglePlayback() {
    const duration = Math.max(project.keyframes[project.keyframes.length - 1].time, project.music?.duration || 0);
    if (playing) {
      playing = false; audio.pause(); render(); viewPersist(); return;
    }
    if (time >= duration) seekTo(0);
    playing = true; lastTick = 0;
    if (audio.src) {
      audio.currentTime = Math.min(time, Number.isFinite(audio.duration) ? audio.duration : time);
      audio.play().catch(err => {
        playing = false; notice("音乐无法播放：" + (err instanceof Error ? err.message : "请检查音频文件"));
        render(); viewPersist();
      });
    }
    render(); viewPersist();
  }
  $("play").addEventListener("click", togglePlayback);
  $("music-play").addEventListener("click", togglePlayback);
  $("loop-start").addEventListener("click", () => {
    loopStart = Math.round(time * 100) / 100;
    if (loopEnd !== null && loopEnd <= loopStart) loopEnd = null;
    render(); notice("已设置循环起点 " + loopStart.toFixed(2) + " 秒。");
  });
  $("loop-end").addEventListener("click", () => {
    if (loopStart === null || time <= loopStart) { notice("请先设置起点，并将播放头移到起点之后。"); return; }
    loopEnd = Math.round(time * 100) / 100;
    render(); notice("已设置循环 " + loopStart.toFixed(2) + "–" + loopEnd.toFixed(2) + " 秒。");
  });
  $("loop-clear").addEventListener("click", () => { loopStart = null; loopEnd = null; render(); });
  $("timeline-scrubber").addEventListener("input", e => seekFromTimeline(Number(e.target.value)));
  $("view-overview").addEventListener("click", () => { mode = "overview"; render(); viewPersist(); });
  $("view-first-person").addEventListener("click", () => { mode = "first"; render(); viewPersist(); });
  $("global-undo").addEventListener("click", () => restoreHistory(globalHistoryIndex - 1));
  $("global-redo").addEventListener("click", () => restoreHistory(globalHistoryIndex + 1));
  let stageDraft = null, stageOriginal = null;
  function updateStageDraft(width, depth, scope) {
    const base = clone(stageOriginal || project);
    const scaleX = width / base.stage.width, scaleZ = depth / base.stage.depth;
    const draft = clone(base);
    draft.stage = { width, depth };
    const frames = scope === "all" ? draft.keyframes : [draft.keyframes[frameIndex()]];
    frames.forEach(frame => frame.actors.forEach(actor => {
      actor.x = Math.round(Math.max(-width / 2 + .2, Math.min(width / 2 - .2, actor.x * scaleX)) * 100) / 100;
      actor.z = Math.round(Math.max(-depth / 2 + .2, Math.min(depth / 2 - .2, actor.z * scaleZ)) * 100) / 100;
    }));
    stageDraft = draft;
    project = draft;
    sceneApi?.refreshStage?.();
    render({ updateForm: false });
  }
  $("open-stage-size").addEventListener("click", () => {
    stageOriginal = clone(project); stageDraft = clone(project);
    $("stage-width").value = project.stage.width; $("stage-depth").value = project.stage.depth;
    $("stage-size-dialog").hidden = false;
    document.body.classList.add("resizing-stage");
    $("stage-canvas").focus({ preventScroll: true });
    $("stage-canvas").scrollIntoView({ behavior: "smooth", block: "center" });
    sceneApi?.refreshStage?.();
    $("canvas-hint").textContent = "调整舞台：抓住四个橙色角点拖动";
    notice("已进入舞台大小模式：拖动四个橙色角点改变舞台，边框已高亮。");
  });
  ["stage-width", "stage-depth"].forEach(id => $(id).addEventListener("input", () => {
    const width = Number($("stage-width").value), depth = Number($("stage-depth").value);
    if (width >= 4 && width <= 30 && depth >= 4 && depth <= 24) updateStageDraft(width, depth, $("stage-size-scope").value);
  }));
  $("stage-size-scope").addEventListener("change", () => {
    project = clone(stageOriginal || project);
    updateStageDraft(Number($("stage-width").value), Number($("stage-depth").value), $("stage-size-scope").value);
  });
  $("stage-size-apply").addEventListener("click", () => {
    const before = globalHistory[globalHistoryIndex].project;
    stageDraft = null; stageOriginal = null; document.body.classList.remove("resizing-stage"); $("stage-size-dialog").hidden = true; sceneApi?.refreshStage?.(); persist(); render();
    pushHistory($("stage-size-scope").value === "all" ? "调整舞台大小并适配全部关键帧" : "调整舞台大小并适配当前关键帧");
    notice("舞台大小已应用，成员位置已按比例更新。");
  });
  $("stage-size-cancel").addEventListener("click", () => {
    if (stageOriginal) project = clone(stageOriginal);
    stageDraft = null; stageOriginal = null; document.body.classList.remove("resizing-stage"); sceneApi?.refreshStage?.(); render(); $("stage-size-dialog").hidden = true;
  });
  document.addEventListener("keydown", event => {
    if (readOnly || !(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === "z") {
      event.preventDefault();
      restoreHistory(globalHistoryIndex + (event.shiftKey ? 1 : -1));
    } else if (key === "y") {
      event.preventDefault(); restoreHistory(globalHistoryIndex + 1);
    }
  });

  function editFrame(field, value) {
    if (readOnly) return;
    const f = project.keyframes[frameIndex()];
    if (field === "time") {
      if (!Number.isFinite(value) || value < 0 || value > 3600 || project.keyframes.some(other => other !== f && Math.abs(other.time - value) < 0.01)) { notice("时间须在 0–3600 秒之间，且不能与其他关键帧重复。"); render(); return; }
      f.time = value; project.keyframes.sort((a, b) => a.time - b.time); time = value;
    } else {
      if (field === "title" && !value.trim()) { notice("段落名称不能为空。"); render(); return; }
      f[field] = value;
    }
    notice(""); persist(); render({ updateForm: false }); pushHistory("修改关键帧");
  }
  ["time", "title", "action", "direction"].forEach(field => $("frame-" + field).addEventListener("change", e => editFrame(field, field === "time" ? (e.target.value === "" ? NaN : Number(e.target.value)) : e.target.value)));
  const actorFields = [
    ["actor-x", "x", "width"], ["actor-z", "z", "depth"], ["actor-rotation", "rotation", null]
  ];
  actorFields.forEach(([id, path, stageField]) => $(id).addEventListener("change", e => {
    if (readOnly) return;
    const n = e.target.value === "" ? NaN : Number(e.target.value);
    const limit = stageField ? project.stage[stageField] / 2 - .2 : 360;
    if (!Number.isFinite(n) || n < -limit || n > limit) { notice("数值超出允许范围。"); render(); return; }
    playing = false; const f = project.keyframes[frameIndex()]; time = f.time; const a = f.actors[selected];
    const parts = path.split("."); if (parts.length === 2) a[parts[0]][parts[1]] = n; else a[path] = n;
    notice(""); persist(); render(); pushHistory("修改演员位置");
  }));
  $("performer-name").addEventListener("change", e => {
    if (readOnly) return;
    const name = e.target.value.trim();
    if (!name || name.length > 30) { notice("成员姓名不能为空且不能超过 30 个字符。"); render(); return; }
    project.performers[selected].name = name; notice(""); persist(); render(); pushHistory("修改成员姓名");
  });
  $("actor-pose").addEventListener("change", e => { if (readOnly) return; playing = false; const f = project.keyframes[frameIndex()]; time = f.time; f.actors[selected].pose = e.target.value; persist(); render(); pushHistory("修改成员姿势"); });
  $("actor-turn").addEventListener("change", e => {
    if (readOnly) return;
    playing = false;
    const f = project.keyframes[frameIndex()]; time = f.time;
    f.actors[selected].turn = e.target.value;
    persist(); render(); pushHistory("修改转向方向");
  });
  function addFrameAt(newTime) {
    if (readOnly || project.keyframes.length >= 200) { notice("最多支持 200 个关键帧。"); return; }
    const f = clone(project.keyframes[frameIndex()]);
    newTime = Math.max(0, Math.min(3600, newTime));
    if (project.keyframes.some(x => Math.abs(x.time - newTime) < 0.01)) { notice("当前音乐位置已经有关键帧，请移动一点后再添加。"); return; }
    f.time = newTime; f.title = "新动作"; project.keyframes.push(f); project.keyframes.sort((a, b) => a.time - b.time); seekTo(newTime); persist(); pushHistory("添加关键帧"); notice("已在 " + newTime.toFixed(2) + " 秒添加关键帧。");
  }
  $("add-frame").addEventListener("click", () => {
    const f = project.keyframes[frameIndex()];
    let newTime = Math.min(3600, f.time + 1);
    while (newTime <= 3600 && project.keyframes.some(x => Math.abs(x.time - newTime) < 0.01)) newTime = Math.round((newTime + 1) * 100) / 100;
    addFrameAt(newTime);
  });
  $("add-music-frame").addEventListener("click", () => {
    if (readOnly || !project.music) return;
    const frameTime = preselectionEnabled ? candidateTime : roundTime(playbackPosition());
    if (frameTime !== null) addFrameAt(frameTime);
  });
  $("select-candidate").addEventListener("click", () => {
    if (!preselectionEnabled) return;
    candidateTime = roundTime(playbackPosition());
    render(); notice("已预选 " + candidateTime.toFixed(2) + " 秒，可继续试听而不移动此位置。");
  });
  $("audition-candidate").addEventListener("click", () => {
    if (!preselectionEnabled || candidateTime === null) return;
    seekTo(candidateTime);
    togglePlayback();
  });
  $("delete-frame").addEventListener("click", () => {
    if (readOnly || project.keyframes.length <= 1 || !confirm("删除当前关键帧？此操作无法撤销。")) return;
    const i = frameIndex(); project.keyframes.splice(i, 1); time = project.keyframes[Math.max(0, i - 1)].time; playing = false; persist(); render(); pushHistory("删除关键帧");
  });
  function download(name, data, type) {
    const url = URL.createObjectURL(new Blob([data], { type })); const a = element("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  $("save-project").addEventListener("click", () => { if (!readOnly) download("rehearsal.json", JSON.stringify(project, null, 2), "application/json"); });
  function safeMusicName(name) {
    const clean = String(name).replace(/[\\/:*?"<>|]/g, "_").replace(/^\.+/, "");
    return clean || "audio";
  }
  function setAudioSource(source) {
    audio.pause();
    if (musicUrl.startsWith("blob:")) URL.revokeObjectURL(musicUrl);
    musicUrl = source;
    if (source) audio.src = source;
    else { audio.removeAttribute("src"); audio.load(); }
    waveformPeaks = [];
    drawWaveform();
  }
  function drawWaveform() {
    const canvas = $("music-waveform");
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect(), ratio = window.devicePixelRatio || 1;
    const width = Math.max(300, Math.round(rect.width)), height = 54;
    canvas.width = width * ratio; canvas.height = height * ratio;
    const ctx = canvas.getContext("2d"); ctx.scale(ratio, ratio);
    ctx.fillStyle = "#fffaf7"; ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#e8dfd8"; ctx.beginPath(); ctx.moveTo(0, height / 2); ctx.lineTo(width, height / 2); ctx.stroke();
    const peaks = waveformPeaks.length ? waveformPeaks : Array.from({ length: width }, (_, i) => .08 + .03 * Math.sin(i * .7));
    ctx.strokeStyle = "#9f1239"; ctx.lineWidth = 1;
    peaks.forEach((peak, i) => {
      const x = i * width / peaks.length, y = Math.max(1, peak * height * .42);
      ctx.beginPath(); ctx.moveTo(x, height / 2 - y); ctx.lineTo(x, height / 2 + y); ctx.stroke();
    });
    const duration = Math.max(project.keyframes[project.keyframes.length - 1].time, project.music?.duration || 0, .001);
    const visibleDuration = duration / waveformZoom;
    const maxOffset = duration - visibleDuration;
    waveformOffset = Math.max(0, Math.min(maxOffset, waveformOffset));
    const viewStart = waveformOffset / duration, viewEnd = viewStart + 1 / waveformZoom;
    const visiblePeaks = peaks.filter((_, i) => i / peaks.length >= viewStart && i / peaks.length <= viewEnd);
    if (visiblePeaks.length) {
      ctx.fillStyle = "#fffaf7"; ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "#e8dfd8"; ctx.beginPath(); ctx.moveTo(0, height / 2); ctx.lineTo(width, height / 2); ctx.stroke();
      ctx.strokeStyle = "#9f1239";
      visiblePeaks.forEach((peak, i) => {
        const x = i * width / visiblePeaks.length, y = Math.max(1, peak * height * .42);
        ctx.beginPath(); ctx.moveTo(x, height / 2 - y); ctx.lineTo(x, height / 2 + y); ctx.stroke();
      });
    }
    ctx.font = "11px Segoe UI, sans-serif"; ctx.fillStyle = "#756b67"; ctx.textBaseline = "top";
    const tickSeconds = visibleDuration <= 10 ? .5 : visibleDuration <= 30 ? 2 : visibleDuration <= 120 ? 5 : 10;
    for (let at = Math.ceil(waveformOffset / tickSeconds) * tickSeconds; at <= waveformOffset + visibleDuration; at += tickSeconds) {
      const x = (at - waveformOffset) / visibleDuration * width;
      ctx.strokeStyle = "#ded3cb"; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
      ctx.fillText(at.toFixed(tickSeconds < 1 ? 1 : 0) + "s", Math.min(width - 24, x + 3), 3);
    }
    project.keyframes.forEach(frame => {
      const x = (frame.time - waveformOffset) / visibleDuration * width;
      if (x >= 0 && x <= width) { ctx.fillStyle = "#d97706"; ctx.fillRect(x - 1, 5, 2, height - 10); }
    });
    if (preselectionEnabled && candidateTime !== null) {
      const candidateX = (candidateTime - waveformOffset) / visibleDuration * width;
      if (candidateX >= 0 && candidateX <= width) {
        ctx.fillStyle = "#147d64"; ctx.fillRect(candidateX - 2, 0, 4, height);
        ctx.fillStyle = "#147d64";
        ctx.fillText(candidateTime.toFixed(2) + "s 预选", Math.min(width - 72, Math.max(2, candidateX + 4)), height - 14);
      }
    }
    const x = (time - waveformOffset) / visibleDuration * width;
    if (x >= 0 && x <= width) { ctx.fillStyle = "#322a2a"; ctx.fillRect(x - 1, 0, 2, height); }
  }
  function setWaveformZoom(zoom, anchorTime = time) {
    const duration = Math.max(project.keyframes[project.keyframes.length - 1].time, project.music?.duration || 0, .001);
    const oldZoom = waveformZoom;
    const ratio = Math.max(0, Math.min(1, (anchorTime - waveformOffset) / (duration / oldZoom)));
    waveformZoom = Math.max(1, Math.min(16, zoom));
    waveformOffset = Math.max(0, Math.min(duration - duration / waveformZoom,
      anchorTime - ratio * duration / waveformZoom));
    if (waveformZoom === 1) waveformOffset = 0;
    render();
  }
  $("music-zoom-in").addEventListener("click", () => setWaveformZoom(waveformZoom * 2));
  $("music-zoom-out").addEventListener("click", () => setWaveformZoom(waveformZoom / 2));
  $("music-pan").addEventListener("input", e => {
    const duration = Math.max(project.keyframes[project.keyframes.length - 1].time, project.music?.duration || 0, .001);
    waveformOffset = Number(e.target.value) * (duration - duration / waveformZoom);
    drawWaveform();
  });
  $("choose-music").addEventListener("click", () => { if (!readOnly) $("music-file").click(); });
  $("music-file").addEventListener("change", async e => {
    const file = e.target.files[0]; e.target.value = ""; if (!file || readOnly) return;
    if (file.size > 100 * 1024 * 1024) { notice("音乐文件不能超过 100 MB。"); return; }
    try {
      const probe = new Audio();
      const url = URL.createObjectURL(file);
      const duration = await new Promise((resolve, reject) => {
        probe.addEventListener("loadedmetadata", () => resolve(probe.duration), { once: true });
        probe.addEventListener("error", () => reject(Error("浏览器无法读取该音频格式")), { once: true });
        probe.src = url;
      });
      if (!Number.isFinite(duration) || duration <= 0) { URL.revokeObjectURL(url); throw Error("音乐时长无效"); }
      musicFile = file; setAudioSource(url);
      project.music = { name: file.name, type: file.type, duration };
      time = Math.min(time, duration); persist();
      pushHistory("添加音乐");
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
          const decoded = await new AudioContext().decodeAudioData(await file.arrayBuffer());
          const channel = decoded.getChannelData(0), target = 900, step = Math.max(1, Math.floor(channel.length / target));
          waveformPeaks = Array.from({ length: target }, (_, i) => {
            let peak = 0;
            for (let j = i * step; j < Math.min(channel.length, (i + 1) * step); j++) peak = Math.max(peak, Math.abs(channel[j]));
            return peak;
          });
        }
      } catch (_) { waveformPeaks = []; notice("音乐已加入，但浏览器无法生成详细波形。"); }
      render(); notice("音乐已加入，点击波形可定位时间。");
    } catch (err) { notice("无法加入音乐：" + (err instanceof Error ? err.message : "音频无效")); }
  });
  $("music-waveform").addEventListener("pointerdown", e => {
    const rect = e.currentTarget.getBoundingClientRect();
    const duration = Math.max(project.keyframes[project.keyframes.length - 1].time, project.music?.duration || 0);
    seekFromTimeline(waveformOffset + (e.clientX - rect.left) / rect.width * duration / waveformZoom);
  });
  $("music-waveform").addEventListener("wheel", e => {
    e.preventDefault();
    if (e.ctrlKey || e.shiftKey) {
      const rect = e.currentTarget.getBoundingClientRect();
      const duration = Math.max(project.keyframes[project.keyframes.length - 1].time, project.music?.duration || 0, .001);
      const anchor = waveformOffset + (e.clientX - rect.left) / rect.width * duration / waveformZoom;
      setWaveformZoom(waveformZoom * (e.deltaY < 0 ? 2 : .5), anchor);
    } else {
      const duration = Math.max(project.keyframes[project.keyframes.length - 1].time, project.music?.duration || 0, .001);
      waveformOffset += e.deltaY * duration / waveformZoom / 100;
      drawWaveform();
    }
  }, { passive: false });
  $("music-waveform").addEventListener("keydown", e => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    seekFromTimeline(time + (e.key === "ArrowLeft" ? -.1 : .1));
  });
  $("open-project").addEventListener("click", () => { if (!readOnly) $("project-file").click(); });
  $("project-file").addEventListener("change", async e => {
    const file = e.target.files[0]; e.target.value = ""; if (!file || readOnly) return;
    try {
      if (file.size > 1024 * 1024) throw Error("文件超过 1 MB");
      const candidate = validate(JSON.parse(await file.text()));
      if (!confirm("打开此文件将替换当前排练资料。请先保存需要保留的修改。继续吗？")) return;
      const sameMusic = candidate.music && musicFile && project.music &&
        candidate.music.name === project.music.name && Math.abs(candidate.music.duration - project.music.duration) < .01;
      project = candidate; selected = 0; time = project.keyframes[0].time; playing = false;
      candidateTime = null;
      if (!sameMusic) { musicFile = null; setAudioSource(""); }
      persist(); render(); globalHistory.length = 0; globalHistory.push(historySnapshot("初始状态")); globalHistoryIndex = 0; updateHistoryButtons(); notice("已打开排练资料。" + (project.music && !sameMusic ? " 请重新选择对应音乐文件。" : ""));
    } catch (err) { notice("无法打开 JSON：" + (err instanceof Error ? err.message : "文件无效")); }
  });
  $("export-project").addEventListener("click", async () => {
    if (readOnly || !features.pagesExport) return;
    if (!window.fflate) { notice("缺少本地压缩库 vendor/fflate.min.js，无法导出。"); return; }
    if (!window.EXPORT_ASSETS) { notice("缺少导出模板 export-assets.js，无法生成演示包。"); return; }
    try {
      $("export-project").disabled = true;
      notice("正在直接生成 GitHub Pages 演示包…");
      const zip = {};
      const decodeAsset = value => Uint8Array.from(atob(value), char => char.charCodeAt(0));
      for (const [path, encoded] of Object.entries(window.EXPORT_ASSETS)) {
        if (path === "index.html" || path === "stage-3d.html") {
          const html = new TextDecoder().decode(decodeAsset(encoded));
          const presentationHtml = html
            .replace('<script src="export-assets.js"></script>\n  ', "")
            .replace('<script src="app.js"></script>', '<script src="project-data.js"></script>\n  <script src="app.js"></script>');
          zip[path] = fflate.strToU8(presentationHtml);
        } else zip[path] = decodeAsset(encoded);
      }
      if (musicFile && project.music) zip["music/" + safeMusicName(project.music.name)] = new Uint8Array(await musicFile.arrayBuffer());
      else if (project.music) throw Error("请先重新选择 " + project.music.name + "，才能将音乐放入发布包");
      const bytes = fflate.strToU8(JSON.stringify(project));
      let binary = ""; for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
      zip["project-data.js"] = fflate.strToU8('window.REHEARSAL_PRESENTATION = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob("' + btoa(binary) + '"), function(c){return c.charCodeAt(0)})));');
      zip["data/rehearsal.json"] = fflate.strToU8(JSON.stringify(project, null, 2));
      download("fan-dance-pages.zip", fflate.zipSync(zip, { level: 6 }), "application/zip");
      notice("GitHub Pages 演示包已导出。解压后将全部内容上传到仓库根目录。");
    } catch (err) {
      notice("导出失败：" + (err instanceof Error ? err.message : "无法生成演示包"));
    } finally {
      $("export-project").disabled = false;
    }
  });

  function createStage() {
    if (!window.THREE) throw Error("Three.js missing");
    const canvas = $("stage-canvas");
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf5ebe1);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc3aa98, 2));
    const light = new THREE.DirectionalLight(0xffffff, 1.2); light.position.set(-4, 10, 7); scene.add(light);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshStandardMaterial({ color: 0xfffaf5, roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; scene.add(floor);
    const grid = new THREE.GridHelper(10, 10, 0xd4c0b1, 0xe7d9ce); grid.position.y = .012; grid.scale.z = .8; scene.add(grid);
    const back = new THREE.Mesh(new THREE.BoxGeometry(10, .12, .12), new THREE.MeshStandardMaterial({ color: 0xc89b7b })); back.position.set(0, .08, -4); scene.add(back);
    const skin = new THREE.MeshStandardMaterial({ color: 0xf2c9ae });
    const dress = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: .8 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x493331 });
    const fanMat = new THREE.MeshStandardMaterial({ color: 0xeaa25c, side: THREE.DoubleSide, roughness: .8 });
    const fanLine = new THREE.LineBasicMaterial({ color: 0xa44242 });
    const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const actorMeshes = [], paths = [];
    const stageHandles = [];
    const stageOutline = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xd97706, depthTest: false }));
    stageOutline.renderOrder = 26;
    scene.add(stageOutline);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => {
      const handle = new THREE.Mesh(new THREE.SphereGeometry(.23, 18, 12), new THREE.MeshBasicMaterial({ color: 0xd97706, depthTest: false, transparent: true, opacity: .95 }));
      const halo = new THREE.Mesh(new THREE.SphereGeometry(.36, 18, 12), new THREE.MeshBasicMaterial({ color: 0xf3c267, depthTest: false, transparent: true, opacity: .24, side: THREE.DoubleSide }));
      handle.userData.stageCorner = { sx, sz }; halo.userData.stageCorner = { sx, sz };
      handle.visible = false; halo.visible = false; handle.renderOrder = 31; halo.renderOrder = 30;
      scene.add(handle, halo); stageHandles.push(handle, halo);
    });
    let lookYaw = 0, lookPitch = -Math.atan2(.13, 5), lastLookActor = selected, lastLookMode = mode;
    const defaultPitch = -Math.atan2(.13, 5);
    const overviewTarget = new THREE.Vector3(0, .3, 0);
    const overviewOrbit = new THREE.Spherical().setFromVector3(new THREE.Vector3(0, 8.3, 11.5));
    const defaultOrbit = overviewOrbit.clone();
    function refreshStage() {
      const width = project.stage.width, depth = project.stage.depth;
      floor.geometry.dispose(); floor.geometry = new THREE.PlaneGeometry(width, depth);
      grid.geometry.dispose();
      const newGrid = new THREE.GridHelper(width, Math.max(2, Math.round(width)), 0xd4c0b1, 0xe7d9ce);
      grid.geometry = newGrid.geometry; grid.material = newGrid.material; grid.scale.set(1, 1, depth / width);
      back.geometry.dispose(); back.geometry = new THREE.BoxGeometry(width, .12, .12); back.position.z = -depth / 2;
      stageOutline.geometry.setFromPoints([
        new THREE.Vector3(-width / 2, .035, -depth / 2), new THREE.Vector3(width / 2, .035, -depth / 2),
        new THREE.Vector3(width / 2, .035, depth / 2), new THREE.Vector3(-width / 2, .035, depth / 2)
      ]);
      stageHandles.forEach(handle => {
        const { sx, sz } = handle.userData.stageCorner;
        handle.position.set(sx * width / 2, .08, sz * depth / 2);
        handle.visible = Boolean(stageDraft);
      });
      stageOutline.visible = Boolean(stageDraft);
      stageOutline.material.color.set(stageDraft ? 0xf59e0b : 0xd97706);
      const fitRadius = Math.hypot(width, depth) * .95;
      overviewOrbit.radius = Math.max(overviewOrbit.radius, fitRadius);
    }
    function mesh(geometry, material, parent, x, y, z) {
      const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); parent.add(m); return m;
    }
    function label(id) {
      const c = document.createElement("canvas"); c.width = 128; c.height = 64;
      const ctx = c.getContext("2d"); ctx.fillStyle = "#9f1239"; ctx.beginPath(); ctx.roundRect(16, 5, 96, 54, 25); ctx.fill();
      ctx.fillStyle = "white"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "bold 30px sans-serif"; ctx.fillText(id, 64, 32);
      const texture = new THREE.CanvasTexture(c);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false })); sprite.scale.set(.65, .33, 1); sprite.position.y = 2.25; return sprite;
    }
    function createActor(id) {
      const root = new THREE.Group(); root.userData.actorId = id; scene.add(root);
      const body = new THREE.Group(); root.add(body);
      const figure = new THREE.Group(); body.add(figure);
      mesh(new THREE.CylinderGeometry(.24, .38, .68, 16), dress, figure, 0, .94, 0);
      mesh(new THREE.SphereGeometry(.19, 16, 12), skin, figure, 0, 1.52, 0);
      mesh(new THREE.SphereGeometry(.20, 16, 12, 0, Math.PI * 2, 0, Math.PI * .48), dark, figure, 0, 1.57, 0);
      const legs = [-.13, .13].map(x => {
        const leg = new THREE.Group(); leg.position.set(x, .565, 0); figure.add(leg);
        mesh(new THREE.CylinderGeometry(.085, .075, .28, 10), dark, leg, 0, -.14, 0);
        const lower = new THREE.Group(); lower.position.y = -.28; leg.add(lower);
        mesh(new THREE.CylinderGeometry(.075, .07, .27, 10), dark, lower, 0, -.135, 0);
        const foot = mesh(new THREE.SphereGeometry(.085, 10, 8), dark, lower, 0, -.255, .07);
        foot.scale.set(1, .65, 1.7);
        return { upper: leg, lower, foot };
      });
      const arms = [-1, 1].map((side, index) => {
        const arm = new THREE.Group(); arm.position.set(side * .27, 1.2, 0); body.add(arm);
        mesh(new THREE.CylinderGeometry(.065, .055, .6, 10), skin, arm, 0, .3, 0);
        const fan = new THREE.Group(); fan.position.y = .62; fan.userData.fanSide = index === 0 ? "leftFan" : "rightFan"; arm.add(fan);
        return { arm, fan, angle: -1 };
      });
      const marker = label(id); root.add(marker);
      const ring = new THREE.Mesh(new THREE.RingGeometry(.42, .48, 32), new THREE.MeshBasicMaterial({ color: 0xd97706, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = .03; root.add(ring);
      const arrow = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, .04, 0), .9, 0xd97706, .23, .14); root.add(arrow);
      return { root, body, figure, arms, legs, marker, ring, arrow };
    }
    for (let i = 0; i < 9; i++) {
      actorMeshes.push(createActor(project.performers[i].id));
      const path = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0xd97706, dashSize: .18, gapSize: .12 }));
      scene.add(path); paths.push(path);
    }
    function drawFan(target, open) {
      const degrees = Math.max(2, open);
      if (target.angle === degrees) return;
      target.angle = degrees;
      const angle = degrees * Math.PI / 180, radius = .72, segments = 20;
      if (!target.fan.children.length) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(segments * 9), 3));
        target.fan.add(new THREE.Mesh(geometry, fanMat));
        const ribGeometry = new THREE.BufferGeometry();
        ribGeometry.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(9 * 6), 3));
        target.fan.add(new THREE.LineSegments(ribGeometry, fanLine));
      }
      const geometry = target.fan.children[0].geometry, positions = geometry.getAttribute("position");
      for (let i = 0; i < segments; i++) {
        const a = -angle / 2 + angle * i / segments, b = -angle / 2 + angle * (i + 1) / segments;
        positions.setXYZ(i * 3, 0, 0, 0);
        positions.setXYZ(i * 3 + 1, Math.sin(a) * radius, Math.cos(a) * radius, 0);
        positions.setXYZ(i * 3 + 2, Math.sin(b) * radius, Math.cos(b) * radius, 0);
      }
      positions.needsUpdate = true;
      geometry.computeVertexNormals(); geometry.computeBoundingBox(); geometry.computeBoundingSphere();
      const ribGeometry = target.fan.children[1].geometry, ribs = ribGeometry.getAttribute("position");
      for (let i = 0; i <= 8; i++) {
        const a = -angle / 2 + angle * i / 8;
        ribs.setXYZ(i * 2, 0, 0, .005);
        ribs.setXYZ(i * 2 + 1, Math.sin(a) * radius, Math.cos(a) * radius, .005);
      }
      ribs.needsUpdate = true;
      ribGeometry.computeBoundingBox(); ribGeometry.computeBoundingSphere();
    }
    function update() {
      if (mode === "first" && (lastLookMode !== "first" || lastLookActor !== selected)) {
        lookYaw = 0;
        lookPitch = defaultPitch;
      }
      lastLookMode = mode;
      lastLookActor = selected;
      const states = interpolated(), index = frameIndex(), next = project.keyframes[Math.min(index + 1, project.keyframes.length - 1)];
      states.forEach((state, i) => {
        const model = actorMeshes[i]; model.root.position.set(state.x, 0, state.z); model.body.rotation.y = state.rotation * Math.PI / 180;
        model.body.position.y = state.bodyY;
        model.arrow.rotation.y = state.rotation * Math.PI / 180; model.ring.visible = i === selected;
        const firstPersonActor = mode === "first" && i === selected;
        model.figure.visible = !firstPersonActor; model.marker.visible = !firstPersonActor; model.arrow.visible = mode === "overview"; model.ring.visible = mode === "overview" && i === selected;
        model.legs.forEach((leg, side) => {
          const upperAngle = state.legPose[side][0] + (side === 0 ? state.legSwing : -state.legSwing);
          leg.upper.rotation.x = upperAngle;
          leg.lower.rotation.x = state.legPose[side][1];
          leg.foot.rotation.x = -(upperAngle + state.legPose[side][1]);
        });
        model.arms.forEach((arm, side) => {
          const fan = side === 0 ? state.leftFan : state.rightFan;
          const hand = side === 0 ? state.leftHand : state.rightHand;
          arm.arm.position.set(firstPersonActor ? (side === 0 ? .2 : -.2) : (side === 0 ? -.27 : .27), firstPersonActor ? 1.02 : 1.2, firstPersonActor ? 1.15 : 0);
          arm.arm.scale.setScalar(firstPersonActor ? .38 : 1);
          const mirror = firstPersonActor ? -1 : 1, radians = Math.PI / 180;
          arm.arm.rotation.set(hand.rotationX * radians, hand.rotationY * radians * mirror, (state.armAngles[side] + hand.rotationZ * radians) * mirror);
          arm.fan.position.set(0, .62, 0);
          arm.fan.rotation.set(fan.rotationX * radians, fan.rotation * radians, fan.rotationZ * radians);
          drawFan(arm, fan.open);
        });
        const destination = next.actors[i]; const path = paths[i];
        path.visible = mode === "overview" && next !== project.keyframes[index];
        if (path.visible) { path.geometry.setFromPoints([new THREE.Vector3(state.x, .035, state.z), new THREE.Vector3(destination.x, .035, destination.z)]); path.computeLineDistances(); }
      });
      if (mode === "overview") { camera.position.copy(overviewTarget).add(new THREE.Vector3().setFromSpherical(overviewOrbit)); camera.lookAt(overviewTarget); }
      else {
        const a = states[selected], facing = a.rotation * Math.PI / 180, yaw = facing + lookYaw;
        camera.position.set(a.x + Math.sin(facing) * .15, 1.58 + a.bodyY, a.z + Math.cos(facing) * .15);
        const horizontal = Math.cos(lookPitch);
        camera.lookAt(camera.position.x + Math.sin(yaw) * horizontal, camera.position.y + Math.sin(lookPitch), camera.position.z + Math.cos(yaw) * horizontal);
      }
    }
    let lastWidth = 0, lastHeight = 0;
    function size() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (w && h && (w !== lastWidth || h !== lastHeight)) {
        lastWidth = w; lastHeight = h; renderer.setSize(w, h, false); camera.aspect = w / h;
        camera.fov = Math.max(42, 90 - camera.aspect * 18);
        camera.updateProjectionMatrix();
      }
    }
    window.addEventListener("resize", size); size();
    let gesture = null;
    function adjustLook(yaw, pitch) {
      lookYaw += yaw;
      lookPitch = Math.max(-Math.PI / 2 + .01, Math.min(Math.PI / 2 - .01, lookPitch + pitch));
      update();
    }
    function point(event) {
      const rect = canvas.getBoundingClientRect(); pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1); raycaster.setFromCamera(pointer, camera);
    }
    function zoom(factor) {
      if (mode !== "overview") return;
      overviewOrbit.radius = Math.max(2, Math.min(40, overviewOrbit.radius * factor));
      update();
    }
    $("zoom-in").addEventListener("click", () => zoom(.8));
    $("zoom-out").addEventListener("click", () => zoom(1.25));
    canvas.addEventListener("wheel", event => {
      if (mode !== "overview") return;
      event.preventDefault();
      zoom(Math.exp(Math.max(-2, Math.min(2, event.deltaY * .001))));
    }, { passive: false });
    canvas.addEventListener("contextmenu", event => { if (mode === "overview") event.preventDefault(); });
    canvas.addEventListener("pointerdown", event => {
      if (gesture || !event.isPrimary || (event.pointerType === "mouse" && event.button !== 0 && event.button !== 2)) return;
      canvas.focus({ preventScroll: true });
      if (mode === "first") {
        if (event.button !== 0) return;
        gesture = { type: "look", pointerId: event.pointerId, x: event.clientX, y: event.clientY };
        canvas.setPointerCapture(event.pointerId);
        return;
      }
      if (event.shiftKey || event.button === 2) {
        gesture = { type: "pan", pointerId: event.pointerId, x: event.clientX, y: event.clientY };
        canvas.setPointerCapture(event.pointerId);
        return;
      }
      point(event);
      if (stageDraft) {
        const cornerHit = raycaster.intersectObjects(stageHandles, false)[0];
        if (cornerHit) {
          gesture = { type: "stage-size", pointerId: event.pointerId, corner: cornerHit.object.userData.stageCorner };
          stageHandles.forEach(handle => handle.material.color.set(0xef4444));
          canvas.style.cursor = "nwse-resize";
          canvas.setPointerCapture(event.pointerId); return;
        }
      }
      const hits = raycaster.intersectObjects(actorMeshes.map(a => a.root), true);
      if (!hits.length) {
        gesture = { type: "orbit", pointerId: event.pointerId, x: event.clientX, y: event.clientY };
      } else {
        let obj = hits[0].object, fanSide = null;
        while (obj && !obj.userData.actorId) { if (obj.userData.fanSide) fanSide = obj.userData.fanSide; obj = obj.parent; }
        if (!obj) return;
        const hitIndex = project.performers.findIndex(p => p.id === obj.userData.actorId);
        if (!selectionLocked || hitIndex === selected || stageTool === "select") {
          if (selectionLocked && hitIndex !== selected && stageTool !== "select") return;
          selected = hitIndex;
        }
        if (!readOnly) {
          playing = false; time = project.keyframes[frameIndex()].time;
          const fan = project.keyframes[frameIndex()].actors[selected][fanSide];
          const canDragActor = stageTool === "move" && !fanSide;
          gesture = { type: canDragActor ? "actor" : null, pointerId: event.pointerId, x: event.clientX, y: event.clientY, fanSide, initialFan: null, changed: false };
        }
        render(); viewPersist();
      }
      if (gesture) canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", event => {
      if (!gesture && stageDraft) {
        point(event);
        const hover = raycaster.intersectObjects(stageHandles, false)[0];
        stageHandles.forEach(handle => handle.scale.setScalar(handle === hover?.object ? 1.3 : 1));
        canvas.style.cursor = hover ? "nwse-resize" : "default";
      }
      if (!gesture || gesture.pointerId !== event.pointerId) return;
      if (gesture.type === "look") {
        const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
        gesture.x = event.clientX; gesture.y = event.clientY;
        adjustLook(-dx * .005, -dy * .005);
        return;
      }
      if (gesture.type === "orbit" || gesture.type === "pan") {
        const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
        gesture.x = event.clientX; gesture.y = event.clientY;
        if (gesture.type === "orbit") {
          overviewOrbit.theta -= dx * .005;
          overviewOrbit.phi = Math.max(.05, Math.min(Math.PI / 2 - .02, overviewOrbit.phi - dy * .005));
        } else {
          const distancePerPixel = 2 * overviewOrbit.radius * Math.tan(camera.fov * Math.PI / 360) / canvas.clientHeight;
          const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
          const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
          overviewTarget.addScaledVector(right, -dx * distancePerPixel).addScaledVector(up, dy * distancePerPixel);
        }
        update();
        return;
      }
      if (gesture.type === "stage-size") {
        point(event); const hit = new THREE.Vector3();
        if (!raycaster.ray.intersectPlane(ground, hit)) return;
        const width = Math.round(Math.max(4, Math.min(30, Math.abs(hit.x) * 2)) * 10) / 10;
        const depth = Math.round(Math.max(4, Math.min(24, Math.abs(hit.z) * 2)) * 10) / 10;
        $("stage-width").value = width; $("stage-depth").value = depth;
        updateStageDraft(width, depth, $("stage-size-scope").value);
        return;
      }
      if (gesture.type === "actor") {
        point(event); const hit = new THREE.Vector3();
        if (!raycaster.ray.intersectPlane(ground, hit)) return;
        const a = project.keyframes[frameIndex()].actors[selected];
        a.x = Math.round(Math.max(-project.stage.width / 2 + .2, Math.min(project.stage.width / 2 - .2, hit.x)) * 10) / 10;
        a.z = Math.round(Math.max(-project.stage.depth / 2 + .2, Math.min(project.stage.depth / 2 - .2, hit.z)) * 10) / 10; render();
        gesture.changed = true;
      }
    });
    canvas.addEventListener("keydown", event => {
      const directions = { "1": 0, "2": Math.PI, "3": -Math.PI / 2, "4": Math.PI / 2 };
      if (Object.hasOwn(directions, event.key)) {
        if (mode === "first") {
          lookYaw = directions[event.key] - interpolated()[selected].rotation * Math.PI / 180;
          lookPitch = defaultPitch;
        } else {
          overviewOrbit.theta = directions[event.key];
          overviewOrbit.phi = defaultOrbit.phi;
        }
        update(); event.preventDefault(); return;
      }
      if (event.key === "Home") {
        if (mode === "first") { lookYaw = 0; lookPitch = defaultPitch; }
        else { overviewTarget.set(0, .3, 0); overviewOrbit.copy(defaultOrbit); }
        update(); event.preventDefault(); return;
      }
      const steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (!Object.hasOwn(steps, event.key)) return;
      event.preventDefault();
      const [x, z] = steps[event.key];
      if (mode === "first") { adjustLook(x * .08, -z * .08); return; }
      if (readOnly) return;
      playing = false; time = project.keyframes[frameIndex()].time;
      const actor = project.keyframes[frameIndex()].actors[selected];
      actor.x = Math.round(Math.max(-project.stage.width / 2 + .2, Math.min(project.stage.width / 2 - .2, actor.x + x * .1)) * 10) / 10;
      actor.z = Math.round(Math.max(-project.stage.depth / 2 + .2, Math.min(project.stage.depth / 2 - .2, actor.z + z * .1)) * 10) / 10;
      persist(); render();
    });
    const finishDrag = event => {
      if (!gesture || gesture.pointerId !== event.pointerId) return;
      if (gesture.changed) { persist(); pushHistory("拖动演员位置"); }
      if (gesture.type === "stage-size") {
        stageHandles.forEach(handle => handle.material.color.set(handle.geometry.parameters.radius > .3 ? 0xf3c267 : 0xd97706));
        canvas.style.cursor = "default";
      }
      gesture = null;
    };
    canvas.addEventListener("pointerup", finishDrag); canvas.addEventListener("pointercancel", finishDrag); canvas.addEventListener("lostpointercapture", finishDrag);
    refreshStage();
    update();
    return {
      update,
      draw: () => { size(); renderer.render(scene, camera); },
      cloneActor: index => actorMeshes[index].root.clone(true),
      refreshStage
    };
  }
  try { sceneApi = createStage(); } catch (_) { $("stage-error").hidden = false; }

  function createActionEditor() {
    if (!window.THREE || !sceneApi) return null;
    const canvas = $("action-canvas"), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    const dialog = $("action-dialog"), presetForm = $("action-preset-form"), presetName = $("action-preset-name");
    const presetButton = $("action-preset-add"), presetSelect = $("action-preset");
    const presetFields = ["pose", "turn", "leftHand", "rightHand", "leftFan", "rightFan"];
    const presetNotice = message => { $("action-preset-status").textContent = message; };
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf5ebe1);
    const camera = new THREE.PerspectiveCamera(42, 1, .1, 30);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc3aa98, 2));
    const light = new THREE.DirectionalLight(0xffffff, 1.3); light.position.set(-3, 6, 5); scene.add(light);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ color: 0xfffaf5 }));
    floor.rotation.x = -Math.PI / 2; scene.add(floor);
    scene.add(new THREE.GridHelper(6, 12, 0xd4c0b1, 0xe7d9ce));
    const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
    let model = null, draft = null, selectedPart = "leftHand", history = [], historyIndex = -1, gesture = null;
    const orbit = new THREE.Spherical(4.4, Math.PI / 2 - .08, 0);
    const orbitTarget = new THREE.Vector3(0, 1, 0);
    let showRotationRings = true;
    const gizmos = [];
    const ikTarget = new THREE.Group();
    const ikTargetCore = new THREE.Mesh(
      new THREE.SphereGeometry(.13, 20, 14),
      new THREE.MeshBasicMaterial({ color: 0x147d64, depthTest: false, transparent: true, opacity: .92 })
    );
    const ikTargetHalo = new THREE.Mesh(
      new THREE.SphereGeometry(.21, 20, 14),
      new THREE.MeshBasicMaterial({ color: 0x52c6a3, depthTest: false, transparent: true, opacity: .22, side: THREE.DoubleSide })
    );
    ikTarget.add(ikTargetCore, ikTargetHalo);
    ikTarget.userData.actionIkTarget = true;
    ikTargetCore.userData.actionIkTarget = true;
    ikTargetHalo.userData.actionIkTarget = true;
    ikTargetCore.renderOrder = 30; ikTargetHalo.renderOrder = 29;
    const ikGuide = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x147d64, depthTest: false }));
    ikGuide.renderOrder = 28; scene.add(ikGuide); ikGuide.visible = false;
    let ikPlaneDepth = 0;
    scene.add(ikTarget); ikTarget.visible = false;
    const fanHandles = [
      ["direction", 0x3f72e4],
      ["roll", 0xe88825],
      ["open", 0xe2c229]
    ].map(([control, color]) => {
      const handle = new THREE.Mesh(
        new THREE.SphereGeometry(.11, 18, 12),
        new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity: .95 })
      );
      handle.userData.fanControl = control; handle.renderOrder = 31; scene.add(handle); handle.visible = false;
      return handle;
    });
    const fanArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), .8, 0x3f72e4, .16, .08);
    fanArrow.line.material.depthTest = false; fanArrow.cone.material.depthTest = false;
    fanArrow.visible = false; scene.add(fanArrow);
    fanArrow.userData.fanDirectionArrow = true;
    const fieldsFor = part => part.endsWith("Hand") ? ["rotationX", "rotationY", "rotationZ"] : ["rotationX", "rotation", "rotationZ"];
    const fieldLabel = { rotationX: "X 轴前后转动", rotationY: "Y 轴左右转动", rotation: "Y 轴左右转动", rotationZ: "Z 轴侧向转动" };
    const fanFieldLabel = { rotationX: "蓝色指向 · 前后", rotation: "蓝色指向 · 左右", rotationZ: "橙色翻面" };
    function addHistory() {
      const snapshot = clone(draft);
      if (historyIndex >= 0 && JSON.stringify(history[historyIndex]) === JSON.stringify(snapshot)) {
        $("action-undo").disabled = historyIndex === 0; $("action-redo").disabled = historyIndex === history.length - 1;
        $("action-undo-global").disabled = historyIndex === 0; $("action-redo-global").disabled = historyIndex === history.length - 1;
        return;
      }
      history = history.slice(0, historyIndex + 1);
      history.push(snapshot); historyIndex = history.length - 1;
      $("action-undo").disabled = historyIndex === 0; $("action-redo").disabled = true;
      $("action-undo-global").disabled = historyIndex === 0; $("action-redo-global").disabled = true;
    }
    function targetNode(part = selectedPart) {
      const body = model.children[0], arms = body.children.slice(1);
      const side = part === "leftHand" || part === "leftFan" ? 0 : 1;
      return part.endsWith("Fan") ? arms[side].children.find(child => child.userData.fanSide) : arms[side];
    }
    function rebuildRings() {
      gizmos.forEach(gizmo => gizmo.removeFromParent());
      gizmos.length = 0;
      const target = targetNode();
      const rotations = [Math.PI / 2, Math.PI / 2, 0];
      (selectedPart.endsWith("Fan") ? [] : ["rotationX", "rotationY", "rotationZ"]).forEach((axis, i) => {
        const material = new THREE.MeshBasicMaterial({ color: [0xe44b4b, 0x2f9d62, 0x3f72e4][i], depthTest: false, transparent: true, opacity: .92 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(.25, .012, 6, 40), material);
        if (axis === "rotationX") ring.rotation.y = rotations[i];
        if (axis === "rotationY") ring.rotation.x = rotations[i];
        ring.userData.actionAxis = axis; ring.renderOrder = 20;
        target.add(ring); gizmos.push(ring);
      });
      gizmos.forEach(gizmo => gizmo.visible = showRotationRings);
    }
    function updateGizmos() {
      model.updateMatrixWorld(true);
      const side = selectedPart === "leftHand" || selectedPart === "leftFan" ? 0 : 1;
      const arm = model.children[0].children[side + 1];
      if (selectedPart.endsWith("Fan")) {
        const fanNode = arm.children.find(child => child.userData.fanSide);
        const openHalf = draft[selectedPart].open * Math.PI / 360;
        const positions = {
          direction: new THREE.Vector3(0, .72, 0),
          roll: new THREE.Vector3(-.38, .34, .03),
          open: new THREE.Vector3(Math.sin(openHalf) * .66, Math.cos(openHalf) * .66, .01)
        };
        fanHandles.forEach(handle => {
          handle.position.copy(fanNode.localToWorld(positions[handle.userData.fanControl].clone()));
          handle.visible = true;
        });
        const direction = fanNode.localToWorld(new THREE.Vector3(0, 1, 0));
        const origin = fanNode.getWorldPosition(new THREE.Vector3());
        direction.sub(origin).normalize();
        fanArrow.position.copy(origin); fanArrow.setDirection(direction); fanArrow.setLength(.95, .18, .1);
        fanArrow.visible = true;
        ikTarget.visible = false;
      } else {
        ikTarget.position.copy(arm.localToWorld(new THREE.Vector3(0, .62, 0)));
        fanHandles.forEach(handle => handle.visible = false);
        fanArrow.visible = false;
        ikTarget.visible = true;
      }
    }
    function refreshFan(group, open) {
      const mesh = group.children.find(child => child.isMesh);
      const line = group.children.find(child => child.isLineSegments);
      if (!mesh || !line) return;
      const angle = Math.max(2, open) * Math.PI / 180, radius = .72, segments = 20;
      const positions = mesh.geometry.getAttribute("position");
      for (let i = 0; i < segments; i++) {
        const a = -angle / 2 + angle * i / segments, b = -angle / 2 + angle * (i + 1) / segments;
        positions.setXYZ(i * 3, 0, 0, 0); positions.setXYZ(i * 3 + 1, Math.sin(a) * radius, Math.cos(a) * radius, 0);
        positions.setXYZ(i * 3 + 2, Math.sin(b) * radius, Math.cos(b) * radius, 0);
      }
      positions.needsUpdate = true; mesh.geometry.computeVertexNormals();
      const ribs = line.geometry.getAttribute("position");
      for (let i = 0; i <= 8; i++) {
        const a = -angle / 2 + angle * i / 8;
        ribs.setXYZ(i * 2, 0, 0, .005); ribs.setXYZ(i * 2 + 1, Math.sin(a) * radius, Math.cos(a) * radius, .005);
      }
      ribs.needsUpdate = true;
    }
    function applyDraft() {
      if (!model || !draft) return;
      const body = model.children[0], figure = body.children[0], arms = body.children.slice(1);
      const pose = legPoses[draft.pose];
      body.position.y = pose.bodyY; body.rotation.y = 0;
      figure.children.filter(child => child.isGroup).forEach((leg, side) => {
        leg.rotation.x = pose.legs[side][0];
        const lower = leg.children.find(child => child.isGroup);
        lower.rotation.x = pose.legs[side][1];
        const foot = lower.children.find(child => child.isMesh && child.geometry.type === "SphereGeometry");
        if (foot) foot.rotation.x = -(pose.legs[side][0] + pose.legs[side][1]);
      });
      arms.forEach((arm, side) => {
        const hand = side === 0 ? draft.leftHand : draft.rightHand;
        const fan = side === 0 ? draft.leftFan : draft.rightFan;
        arm.rotation.set(hand.rotationX * Math.PI / 180, hand.rotationY * Math.PI / 180,
          poseAngles[draft.pose][side] + hand.rotationZ * Math.PI / 180);
        const fanNode = arm.children.find(child => child.userData.fanSide);
        fanNode.rotation.set(fan.rotationX * Math.PI / 180, fan.rotation * Math.PI / 180, fan.rotationZ * Math.PI / 180);
        refreshFan(fanNode, fan.open);
      });
      $("action-pose").value = draft.pose;
      updateGizmos();
      syncAngleValues();
    }
    function syncAngleValues() {
      document.querySelectorAll("#action-angle-values input[data-action-field]").forEach(input => {
        const value = draft[selectedPart][input.dataset.actionField];
        if (input !== document.activeElement) input.value = value;
      });
    }
    function renderAngleValues() {
      const values = $("action-angle-values"); values.replaceChildren();
      fieldsFor(selectedPart).forEach(field => {
        const label = element("label", "angle-control", selectedPart.endsWith("Fan") ? fanFieldLabel[field] : fieldLabel[field]);
        const slider = element("input"); slider.type = "range"; slider.min = -180; slider.max = 180; slider.step = 1; slider.value = draft[selectedPart][field];
        const input = element("input"); input.type = "number"; input.min = -180; input.max = 180; input.step = 1; input.value = draft[selectedPart][field];
        slider.dataset.actionField = field; input.dataset.actionField = field;
        const set = raw => {
          const value = Number(raw);
          if (!Number.isFinite(value) || value < -180 || value > 180) { applyDraft(); return; }
          draft[selectedPart][field] = value; slider.value = value; input.value = value; applyDraft();
        };
        slider.addEventListener("input", () => set(slider.value));
        slider.addEventListener("change", addHistory);
        input.addEventListener("change", () => { set(input.value); addHistory(); });
        label.append(slider, input); values.append(label);
      });
      if (selectedPart.endsWith("Fan")) {
        const label = element("label", "angle-control", "扇面开合");
        const slider = element("input"); slider.type = "range"; slider.min = 0; slider.max = 180; slider.step = 1; slider.value = draft[selectedPart].open;
        const input = element("input"); input.type = "number"; input.min = 0; input.max = 180; input.step = 1; input.value = draft[selectedPart].open;
        slider.dataset.actionField = "open"; input.dataset.actionField = "open";
        const set = raw => {
          const value = Number(raw);
          if (!Number.isFinite(value) || value < 0 || value > 180) { applyDraft(); return; }
          draft[selectedPart].open = value; slider.value = value; input.value = value; applyDraft();
        };
        slider.addEventListener("input", () => set(slider.value));
        slider.addEventListener("change", addHistory);
        input.addEventListener("change", () => { set(input.value); addHistory(); });
        label.append(slider, input); values.append(label);
      }
    }
    function setPart(part) {
      selectedPart = part;
      document.querySelectorAll("#action-part-tabs button").forEach(button => {
        const active = button.dataset.part === part;
        button.classList.toggle("active", active); button.setAttribute("aria-pressed", String(active));
      });
      $("action-part-help").textContent = "当前部位：" + partNames[part] +
        (part.endsWith("Fan") ? "；蓝色指向、橙色翻面、黄色开合，均不改变手臂" : "；拖绿色手柄移动手臂，拖红/绿/蓝环精修");
      applyDraft();
      rebuildRings();
      renderAngleValues();
    }
    function open() {
      if (readOnly) return;
      draft = clone(project.keyframes[frameIndex()].actors[selected]);
      const actorSelect = $("action-copy-actor");
      actorSelect.replaceChildren(new Option("选择成员", ""));
      project.performers.forEach((performer, index) => {
        if (index !== selected) actorSelect.append(new Option(performer.name + " · " + performer.id, index));
      });
      model?.removeFromParent();
      model = sceneApi.cloneActor(selected);
      model.position.set(0, 0, 0);
      model.children.slice(1).forEach(child => child.visible = false);
      scene.add(model);
      history = [clone(draft)]; historyIndex = 0;
      $("action-undo").disabled = true; $("action-redo").disabled = true;
      $("action-undo-global").disabled = true; $("action-redo-global").disabled = true;
      $("action-editor-title").textContent = project.performers[selected].name + " · " + project.performers[selected].id;
      setPresetFormOpen(false);
      presetNotice("");
      refreshPresets(readPresets());
      dialog.showModal();
      setPart(selectedPart);
      setView("front");
    }
    function setView(view) {
      const angles = { front: 0, side: Math.PI / 2, back: Math.PI };
      orbit.theta = angles[view] ?? 0;
      orbit.phi = Math.PI / 2 - .08;
      camera.position.copy(orbitTarget).add(new THREE.Vector3().setFromSpherical(orbit));
      camera.lookAt(orbitTarget);
    }
    function mirror() {
      const transform = value => ({ ...value, rotationY: value.rotationY === undefined ? undefined : -value.rotationY,
        rotationZ: value.rotationZ === undefined ? undefined : -value.rotationZ,
        rotation: value.rotation === undefined ? undefined : -value.rotation });
      [draft.leftHand, draft.rightHand] = [transform(draft.rightHand), transform(draft.leftHand)];
      [draft.leftFan, draft.rightFan] = [transform(draft.rightFan), transform(draft.leftFan)];
      addHistory(); applyDraft();
    }
    function mirrorPositionAndAction() {
      draft = mirrorActor(draft);
      addHistory(); applyDraft();
    }
    function copyPrevious() {
      const index = frameIndex(); if (!index) { notice("当前已经是第一个关键帧。"); return; }
      const source = project.keyframes[index - 1].actors[selected];
      for (const key of ["pose", "turn", "leftHand", "rightHand", "leftFan", "rightFan"]) draft[key] = clone(source[key]);
      addHistory(); applyDraft();
    }
    function setPresetFormOpen(open) {
      presetForm.hidden = !open;
      presetButton.setAttribute("aria-expanded", String(open));
    }
    function refreshPresets(presets) {
      presetSelect.replaceChildren(new Option("选择预设动作", ""));
      Object.keys(presets ?? {}).sort().forEach(name => presetSelect.append(new Option(name, name)));
      presetSelect.disabled = presets === null;
      $("action-preset-delete").disabled = true;
    }
    function readPresets() {
      try {
        const stored = localStorage.getItem(presetKey);
        const presets = stored === null ? {} : JSON.parse(stored);
        if (presets && typeof presets === "object" && !Array.isArray(presets)) return presets;
      } catch (error) {
        presetNotice("无法读取动作预设：" + (error instanceof Error ? error.message : "浏览器存储不可用"));
        return null;
      }
      presetNotice("已保存的预设格式无效，原有预设未被覆盖。");
      return null;
    }
    function writePresets(presets) {
      try {
        localStorage.setItem(presetKey, JSON.stringify(presets));
        return true;
      } catch (error) {
        presetNotice("无法保存动作预设：" + (error instanceof Error ? error.message : "浏览器存储不可用"));
        return false;
      }
    }
    function copyToOtherHand() {
      const isLeft = selectedPart === "leftHand" || selectedPart === "leftFan";
      const handSource = isLeft ? "leftHand" : "rightHand";
      const handTarget = isLeft ? "rightHand" : "leftHand";
      const fanSource = isLeft ? "leftFan" : "rightFan";
      const fanTarget = isLeft ? "rightFan" : "leftFan";
      const mirrorAngles = value => ({
        ...clone(value),
        rotationY: value.rotationY === undefined ? undefined : -value.rotationY,
        rotationZ: value.rotationZ === undefined ? undefined : -value.rotationZ,
        rotation: value.rotation === undefined ? undefined : -value.rotation
      });
      draft[handTarget] = mirrorAngles(draft[handSource]);
      draft[fanTarget] = mirrorAngles(draft[fanSource]);
      addHistory(); applyDraft();
    }
    function restore(index) {
      historyIndex = index; draft = clone(history[index]);
      $("action-undo").disabled = historyIndex === 0; $("action-redo").disabled = historyIndex === history.length - 1;
      applyDraft();
    }
    Object.entries(partNames).forEach(([part, label]) => {
      const button = element("button", "", label); button.type = "button"; button.dataset.part = part;
      button.addEventListener("click", () => setPart(part)); $("action-part-tabs").append(button);
    });
    $("open-action-editor").addEventListener("click", open);
    $("action-close").addEventListener("click", () => $("action-dialog").close());
    $("action-cancel").addEventListener("click", () => $("action-dialog").close());
    $("action-apply").addEventListener("click", () => {
      const actor = project.keyframes[frameIndex()].actors[selected];
      for (const key of ["x", "z", "rotation", "pose", "turn", "leftHand", "rightHand", "leftFan", "rightFan"]) actor[key] = clone(draft[key]);
      persist(); render(); pushHistory("应用单人动作编辑"); $("action-dialog").close(); notice("已应用成员 " + actor.id + " 的动作。");
    });
    $("action-pose").addEventListener("change", e => { draft.pose = e.target.value; addHistory(); applyDraft(); });
    $("action-mirror").addEventListener("click", mirror);
    $("action-mirror-performer").addEventListener("click", mirrorPositionAndAction);
    $("action-copy-other-hand").addEventListener("click", copyToOtherHand);
    $("action-copy-previous").addEventListener("click", copyPrevious);
    $("action-copy-actor").addEventListener("change", e => {
      if (e.target.value === "") return;
      const source = project.keyframes[frameIndex()].actors[Number(e.target.value)];
      for (const key of ["pose", "turn", "leftHand", "rightHand", "leftFan", "rightFan"]) draft[key] = clone(source[key]);
      e.target.value = ""; addHistory(); applyDraft();
    });
    presetButton.addEventListener("click", () => {
      if (readOnly || !dialog.open) return;
      if (presetForm.hidden) {
        const presets = readPresets();
        if (!presets) return;
        let index = 1;
        while (Object.hasOwn(presets, "新动作 " + index)) index++;
        presetName.value = "新动作 " + index;
        presetNotice("");
        setPresetFormOpen(true);
      }
      presetName.focus();
      presetName.select();
    });
    $("action-preset-cancel").addEventListener("click", () => {
      setPresetFormOpen(false);
      presetNotice("");
      presetButton.focus();
    });
    presetForm.addEventListener("submit", event => {
      event.preventDefault();
      if (readOnly || !dialog.open || presetForm.hidden) return;
      const name = presetName.value.trim();
      if (!name || name.length > presetName.maxLength) {
        presetNotice("预设名称不能为空且不能超过 " + presetName.maxLength + " 个字符。");
        presetName.focus();
        return;
      }
      const presets = readPresets();
      if (!presets) return;
      if (Object.hasOwn(presets, name)) {
        presetNotice("已有同名预设，请换个名称。");
        presetName.focus();
        presetName.select();
        return;
      }
      const snapshot = clone(Object.fromEntries(presetFields.map(key => [key, draft[key]])));
      const next = { ...presets, [name]: snapshot };
      if (!writePresets(next)) return;
      refreshPresets(next);
      setPresetFormOpen(false);
      presetNotice("已保存预设「" + name + "」。");
      presetButton.focus();
    });
    presetSelect.addEventListener("change", () => {
      if (readOnly || !dialog.open) return;
      const name = presetSelect.value;
      $("action-preset-delete").disabled = !name;
      if (!name) return;
      const presets = readPresets();
      if (!presets) return;
      const preset = Object.hasOwn(presets, name) ? presets[name] : null;
      if (!preset || !Object.hasOwn(poseAngles, preset.pose)) {
        presetNotice("此动作预设不可用。");
        return;
      }
      for (const key of presetFields) {
        if (Object.hasOwn(preset, key)) draft[key] = clone(preset[key]);
      }
      addHistory(); applyDraft();
      presetNotice("正在预览预设「" + name + "」，应用后才会写入关键帧。");
    });
    $("action-preset-delete").addEventListener("click", () => {
      if (readOnly || !dialog.open || !presetSelect.value) return;
      const name = presetSelect.value, presets = readPresets();
      if (!presets) return;
      if (!Object.hasOwn(presets, name)) {
        refreshPresets(presets);
        presetNotice("此动作预设已不存在。");
        return;
      }
      delete presets[name];
      if (!writePresets(presets)) return;
      refreshPresets(presets);
      presetNotice("已删除预设「" + name + "」。");
    });
    $("action-reset-part").addEventListener("click", () => {
      draft[selectedPart] = clone((selectedPart.endsWith("Hand") ? handDefaults : { ...fanDefaults, open: 180, rotation: 0 }));
      addHistory(); applyDraft();
    });
    $("action-undo").addEventListener("click", () => { if (historyIndex > 0) restore(historyIndex - 1); });
    $("action-redo").addEventListener("click", () => { if (historyIndex < history.length - 1) restore(historyIndex + 1); });
    $("action-undo-global").addEventListener("click", () => { if (historyIndex > 0) restore(historyIndex - 1); });
    $("action-redo-global").addEventListener("click", () => { if (historyIndex < history.length - 1) restore(historyIndex + 1); });
    document.querySelectorAll("[data-action-view]").forEach(button => button.addEventListener("click", () => setView(button.dataset.actionView)));
    $("action-show-rings").addEventListener("change", event => {
      showRotationRings = event.target.checked;
      gizmos.forEach(gizmo => gizmo.visible = showRotationRings);
    });
    canvas.addEventListener("pointerdown", event => {
      const rect = canvas.getBoundingClientRect();
      pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const fanHit = raycaster.intersectObjects(fanHandles, false)[0];
      if (fanHit && selectedPart.endsWith("Fan")) {
        const side = selectedPart === "leftFan" ? 0 : 1;
        const arm = model.children[0].children[side + 1];
        const fanNode = arm.children.find(child => child.userData.fanSide);
        const plane = new THREE.Plane();
        plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), fanHit.object.position);
        gesture = {
          type: "fan-handle", control: fanHit.object.userData.fanControl, side,
          fanKey: side === 0 ? "leftFan" : "rightFan", plane,
          shoulder: fanNode.getWorldPosition(new THREE.Vector3()),
          initial: clone(draft[selectedPart]), x: event.clientX, y: event.clientY,
          startAngle: Math.atan2(event.clientY - (canvas.getBoundingClientRect().top + canvas.clientHeight / 2),
            event.clientX - (canvas.getBoundingClientRect().left + canvas.clientWidth / 2))
        };
        canvas.style.cursor = "grabbing"; ikGuide.visible = true;
        canvas.setPointerCapture(event.pointerId);
        return;
      }
      const ikHit = raycaster.intersectObjects(ikTarget.children, false)[0];
      if (ikHit) {
        const plane = new THREE.Plane();
        const planePoint = ikTarget.position.clone().addScaledVector(camera.getWorldDirection(new THREE.Vector3()), -ikPlaneDepth);
        plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), planePoint);
        const side = selectedPart === "leftHand" || selectedPart === "leftFan" ? 0 : 1;
        const arm = model.children[0].children[side + 1];
        const fanKey = side === 0 ? "leftFan" : "rightFan";
        const fanNode = arm.children.find(child => child.userData.fanSide);
        const fanWorld = fanNode.getWorldQuaternion(new THREE.Quaternion());
        const fanMode = selectedPart.endsWith("Fan");
        gesture = {
          type: "ik", plane, side, fanMode, handKey: side === 0 ? "leftHand" : "rightHand", fanKey, fanWorld,
          shoulder: fanMode ? fanNode.getWorldPosition(new THREE.Vector3()) : arm.localToWorld(new THREE.Vector3()),
          start: ikTarget.position.clone(), fanLocalDirection: new THREE.Vector3(0, 1, 0)
        };
        gizmos.forEach(gizmo => gizmo.visible = false);
        canvas.style.cursor = "grabbing";
        ikGuide.visible = true;
        canvas.setPointerCapture(event.pointerId);
        return;
      }
      const hit = raycaster.intersectObjects(gizmos, false)[0];
      if (!hit) {
        gesture = { type: "orbit", x: event.clientX, y: event.clientY };
        canvas.style.cursor = "grabbing";
        canvas.setPointerCapture(event.pointerId);
        return;
      }
      const axis = hit.object.userData.actionAxis;
      const field = selectedPart.endsWith("Fan") && axis === "rotationY" ? "rotation" : axis;
      gesture = { type: "ring", field, x: event.clientX, y: event.clientY, initial: draft[selectedPart][field] || 0 };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", event => {
      if (!gesture) return;
      if (gesture.type === "orbit") {
        orbit.theta -= (event.clientX - gesture.x) * .007;
        orbit.phi = Math.max(.15, Math.min(Math.PI - .15, orbit.phi - (event.clientY - gesture.y) * .007));
        gesture.x = event.clientX; gesture.y = event.clientY;
        camera.position.copy(orbitTarget).add(new THREE.Vector3().setFromSpherical(orbit));
        camera.lookAt(orbitTarget);
        return;
      }
      if (gesture.type === "fan-handle") {
        const fan = draft[gesture.fanKey];
        if (gesture.control === "open") {
          fan.open = Math.max(0, Math.min(180, gesture.initial.open - (event.clientY - gesture.y) * .65));
        } else if (gesture.control === "roll") {
          const rect = canvas.getBoundingClientRect();
          const angle = Math.atan2(event.clientY - (rect.top + rect.height / 2),
            event.clientX - (rect.left + rect.width / 2));
          let delta = angle - gesture.startAngle;
          delta = Math.atan2(Math.sin(delta), Math.cos(delta));
          fan.rotationZ = Math.max(-180, Math.min(180, gesture.initial.rotationZ + delta * 180 / Math.PI));
        } else {
          const rect = canvas.getBoundingClientRect();
          pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
          raycaster.setFromCamera(pointer, camera);
          const end = new THREE.Vector3();
          if (!raycaster.ray.intersectPlane(gesture.plane, end)) return;
          const direction = end.sub(gesture.shoulder).normalize();
          const arm = model.children[0].children[gesture.side + 1];
          const localDirection = direction.clone().applyQuaternion(arm.getWorldQuaternion(new THREE.Quaternion()).invert());
          const localRotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), localDirection);
          const angles = new THREE.Euler().setFromQuaternion(localRotation, "XYZ");
          fan.rotationX = angles.x * 180 / Math.PI;
          fan.rotation = angles.y * 180 / Math.PI;
          fanArrow.position.copy(gesture.shoulder);
          fanArrow.setDirection(direction); fanArrow.setLength(.95, .18, .1);
        }
        fan.rotationX = Math.max(-180, Math.min(180, fan.rotationX));
        fan.rotation = Math.max(-180, Math.min(180, fan.rotation));
        fan.rotationZ = Math.max(-180, Math.min(180, fan.rotationZ));
        fan.open = Math.max(0, Math.min(180, fan.open));
        applyDraft();
        const fanNode = model.children[0].children[gesture.side + 1].children.find(child => child.userData.fanSide);
        ikGuide.geometry.setFromPoints([gesture.shoulder, fanNode.getWorldPosition(new THREE.Vector3()).add(
          new THREE.Vector3(0, .72, 0).applyQuaternion(fanNode.getWorldQuaternion(new THREE.Quaternion()))
        )]);
        return;
      }
      if (gesture.type === "ik") {
        const rect = canvas.getBoundingClientRect();
        pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
        raycaster.setFromCamera(pointer, camera);
        const end = new THREE.Vector3();
        if (!raycaster.ray.intersectPlane(gesture.plane, end)) return;
        const direction = end.sub(gesture.shoulder);
        direction.normalize();
        if (gesture.fanMode) {
          model.updateMatrixWorld(true);
          const arm = model.children[0].children[gesture.side + 1];
          const fanNode = arm.children.find(child => child.userData.fanSide);
          const parentWorld = arm.getWorldQuaternion(new THREE.Quaternion());
          const localDirection = direction.clone().applyQuaternion(parentWorld.invert());
          const localRotation = new THREE.Quaternion().setFromUnitVectors(gesture.fanLocalDirection, localDirection);
          const fanEuler = new THREE.Euler().setFromQuaternion(localRotation, "XYZ");
          const fan = draft[gesture.fanKey];
          const toDegrees = value => Math.round(value * 180 / Math.PI * 100) / 100;
          fan.rotationX = toDegrees(fanEuler.x);
          fan.rotation = toDegrees(fanEuler.y);
          fan.rotationZ = toDegrees(fanEuler.z);
          ikTarget.position.copy(gesture.shoulder).addScaledVector(direction, .72);
          ikGuide.geometry.setFromPoints([gesture.shoulder, ikTarget.position]);
          applyDraft();
          return;
        }
        const rotation = new THREE.Euler().setFromQuaternion(
          new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()),
          "XYZ"
        );
        const handKey = gesture.handKey;
        const toDegrees = value => Math.round((value * 180 / Math.PI) * 100) / 100;
        draft[handKey].rotationX = Math.max(-180, Math.min(180, toDegrees(rotation.x)));
        draft[handKey].rotationY = Math.max(-180, Math.min(180, toDegrees(rotation.y)));
        draft[handKey].rotationZ = Math.max(-180, Math.min(180,
          toDegrees(rotation.z) - poseAngles[draft.pose][gesture.side] * 180 / Math.PI));
        const body = model.children[0], arm = body.children[gesture.side + 1];
        arm.rotation.set(draft[handKey].rotationX * Math.PI / 180, draft[handKey].rotationY * Math.PI / 180,
          poseAngles[draft.pose][gesture.side] + draft[handKey].rotationZ * Math.PI / 180);
        arm.updateWorldMatrix(true, false);
        const localFan = arm.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(gesture.fanWorld);
        const fanEuler = new THREE.Euler().setFromQuaternion(localFan, "XYZ");
        const fan = draft[gesture.fanKey];
        fan.rotationX = toDegrees(fanEuler.x);
        fan.rotation = toDegrees(fanEuler.y);
        fan.rotationZ = toDegrees(fanEuler.z);
        ikTarget.position.copy(gesture.shoulder).addScaledVector(direction, .62);
        ikGuide.geometry.setFromPoints([gesture.shoulder, ikTarget.position]);
        applyDraft();
        return;
      }
      const delta = (event.clientX - gesture.x - (event.clientY - gesture.y)) * (event.shiftKey ? 5 : 1);
      draft[selectedPart][gesture.field] = Math.max(-180, Math.min(180, Math.round(gesture.initial + delta)));
      applyDraft();
    });
    canvas.addEventListener("wheel", event => {
      if (gesture?.type !== "ik") {
        event.preventDefault();
        orbit.radius = Math.max(2.2, Math.min(8, orbit.radius * Math.exp(event.deltaY * .001)));
        camera.position.copy(orbitTarget).add(new THREE.Vector3().setFromSpherical(orbit));
        camera.lookAt(orbitTarget);
        return;
      }
      event.preventDefault();
      ikPlaneDepth = Math.max(-.45, Math.min(.45, ikPlaneDepth + event.deltaY * .001));
      const planePoint = ikTarget.position.clone().addScaledVector(camera.getWorldDirection(new THREE.Vector3()), -ikPlaneDepth);
      gesture.plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), planePoint);
    }, { passive: false });
    canvas.addEventListener("pointermove", event => {
      if (gesture) return;
      const rect = canvas.getBoundingClientRect();
      pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      canvas.style.cursor = raycaster.intersectObjects([...ikTarget.children, ...fanHandles], false).length ? "grab" : "default";
    });
    canvas.addEventListener("pointerup", () => {
      if (!gesture) return;
      const wasEdit = gesture.type === "ik" || gesture.type === "ring" || gesture.type === "fan-handle";
      gesture = null; ikGuide.visible = false; canvas.style.cursor = "default";
      gizmos.forEach(gizmo => gizmo.visible = true);
      if (wasEdit) addHistory();
      render();
    });
    const draw = () => {
      if (!$("action-dialog").open || !model) return;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (w && h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
      renderer.render(scene, camera);
    };
    return { draw };
  }
  const actionEditor = createActionEditor();

  if (readOnly && project.music) setAudioSource("music/" + encodeURIComponent(safeMusicName(project.music.name)));
  audio.addEventListener("ended", () => { playing = false; time = Math.max(project.music?.duration || 0, 0); render(); viewPersist(); });
  render();
  let lastUi = 0;
  function tick(now) {
    if (playing) {
      if (audio.src && !audio.paused) time = audio.currentTime;
      else if (lastTick) time += Math.min((now - lastTick) / 1000, .25);
      lastTick = now;
      const duration = Math.max(project.keyframes[project.keyframes.length - 1].time, project.music?.duration || 0);
      if (loopStart !== null && loopEnd !== null && time >= loopEnd) {
        time = loopStart;
        if (audio.src) audio.currentTime = loopStart;
      } else if (time >= duration) { time = duration; playing = false; audio.pause(); viewPersist(); }
      if (now - lastUi > 100 || !playing) { render(); lastUi = now; } else if (sceneApi) sceneApi.update();
    } else lastTick = 0;
    if (sceneApi) sceneApi.draw();
    if (actionEditor) actionEditor.draw();
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
