const systems = [
  {
    id: "s4-prd",
    name: "S4HANA PRD",
    type: "ERP Core / Production",
    status: "ok",
    availability: 99.96,
    response: 188,
    cpu: 62,
    memory: 71,
    db: 142,
    dialogs: 1280,
    rfc: 9,
    idoc: 2,
    cpuTrend: [48, 52, 55, 60, 58, 61, 66, 64, 62, 67, 63, 62],
    memoryTrend: [63, 65, 66, 67, 68, 69, 70, 71, 72, 70, 71, 71],
    event: "Пиковая активность MRP завершилась без деградации SLA."
  },
  {
    id: "bw-prd",
    name: "BW/4HANA Analytics",
    type: "Data Warehouse",
    status: "warn",
    availability: 99.71,
    response: 246,
    cpu: 78,
    memory: 83,
    db: 220,
    dialogs: 430,
    rfc: 14,
    idoc: 0,
    cpuTrend: [54, 58, 61, 63, 70, 74, 79, 84, 82, 80, 78, 78],
    memoryTrend: [69, 72, 74, 76, 78, 81, 82, 83, 85, 84, 83, 83],
    event: "Ночная цепочка загрузки задержалась на шаге агрегации."
  },
  {
    id: "ewm-prd",
    name: "EWM Warehouse",
    type: "Logistics Execution",
    status: "ok",
    availability: 99.9,
    response: 171,
    cpu: 49,
    memory: 58,
    db: 116,
    dialogs: 870,
    rfc: 4,
    idoc: 1,
    cpuTrend: [42, 44, 45, 46, 48, 51, 50, 49, 52, 48, 47, 49],
    memoryTrend: [51, 52, 54, 55, 56, 56, 57, 58, 59, 57, 58, 58],
    event: "Очереди складских задач в норме, задержек RF-терминалов нет."
  },
  {
    id: "success",
    name: "SuccessFactors",
    type: "HCM Cloud",
    status: "ok",
    availability: 99.98,
    response: 203,
    cpu: 38,
    memory: 46,
    db: 130,
    dialogs: 310,
    rfc: 2,
    idoc: 0,
    cpuTrend: [35, 37, 36, 39, 41, 40, 38, 37, 39, 40, 38, 38],
    memoryTrend: [43, 44, 44, 45, 46, 47, 46, 46, 47, 46, 46, 46],
    event: "Интеграция сотрудников с S4 прошла штатно."
  },
  {
    id: "pi-po",
    name: "SAP PI/PO Integration",
    type: "Middleware",
    status: "bad",
    availability: 98.86,
    response: 412,
    cpu: 86,
    memory: 79,
    db: 305,
    dialogs: 210,
    rfc: 31,
    idoc: 18,
    cpuTrend: [59, 62, 66, 70, 74, 82, 88, 91, 87, 85, 86, 86],
    memoryTrend: [61, 63, 65, 68, 70, 74, 78, 80, 81, 79, 78, 79],
    event: "Рост ошибок IDoc ORDERS05: требуется проверка маппинга партнера."
  }
];

const labels = {
  ok: ["Healthy", "status-ok"],
  warn: ["Warning", "status-warn"],
  bad: ["Critical", "status-bad"]
};

let selectedId = systems[0].id;

const $ = (id) => document.getElementById(id);

function formatTime() {
  return new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(new Date());
}

function renderSummary() {
  const availability = systems.reduce((sum, item) => sum + item.availability, 0) / systems.length;
  const rfc = systems.reduce((sum, item) => sum + item.rfc, 0);
  const idoc = systems.reduce((sum, item) => sum + item.idoc, 0);
  const response = Math.round(systems.reduce((sum, item) => sum + item.response, 0) / systems.length);

  $("avgAvailability").textContent = `${availability.toFixed(2)}%`;
  $("rfcTotal").textContent = rfc;
  $("idocTotal").textContent = idoc;
  $("avgResponse").textContent = `${response} ms`;
  $("updatedAt").textContent = formatTime();
}

function renderSystems() {
  $("systemsList").innerHTML = systems.map((system) => {
    const [label, className] = labels[system.status];
    const active = system.id === selectedId ? " active" : "";
    return `
      <button class="system-card${active}" data-id="${system.id}">
        <span class="system-row">
          <span>
            <span class="system-name">${system.name}</span>
            <span class="system-meta">${system.type}</span>
          </span>
          <span class="badge ${className}">${label}</span>
        </span>
      </button>
    `;
  }).join("");

  document.querySelectorAll(".system-card").forEach((button) => {
    button.addEventListener("click", () => {
      selectedId = button.dataset.id;
      render();
    });
  });
}

function setBar(id, value, max = 100) {
  $(id).style.width = `${Math.min(100, Math.round((value / max) * 100))}%`;
}

function renderDetail() {
  const system = systems.find((item) => item.id === selectedId);
  const [label, className] = labels[system.status];

  $("selectedType").textContent = system.type;
  $("selectedName").textContent = system.name;
  $("selectedStatus").textContent = label;
  $("selectedStatus").className = `status-pill ${className}`;

  $("cpuValue").textContent = `${system.cpu}%`;
  $("memoryValue").textContent = `${system.memory}%`;
  $("dbValue").textContent = `${system.db} ms`;
  $("dialogValue").textContent = system.dialogs.toLocaleString("ru-RU");

  setBar("cpuBar", system.cpu);
  setBar("memoryBar", system.memory);
  setBar("dbBar", system.db, 420);
  setBar("dialogBar", system.dialogs, 1500);

  drawChart(system);
}

function renderEvents() {
  const ordered = [...systems].sort((a, b) => {
    const rank = { bad: 0, warn: 1, ok: 2 };
    return rank[a.status] - rank[b.status];
  });

  $("incidentCount").textContent = systems.filter((item) => item.status !== "ok").length;
  $("eventsList").innerHTML = ordered.map((system, index) => {
    const [label, className] = labels[system.status];
    return `
      <div class="event">
        <div class="event-row">
          <strong>${system.name}</strong>
          <span class="badge ${className}">${label}</span>
        </div>
        <p>${system.event}</p>
        <span class="event-time">${index + 3} мин назад</span>
      </div>
    `;
  }).join("");
}

function drawLine(ctx, points, color) {
  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) {
      ctx.moveTo(point.x, point.y);
    } else {
      ctx.lineTo(point.x, point.y);
    }
  });
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();

  points.forEach((point) => {
    ctx.beginPath();
    ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  });
}

function drawChart(system) {
  const canvas = $("loadChart");
  const ratio = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);

  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  ctx.clearRect(0, 0, width, height);

  const pad = { left: 42, right: 18, top: 22, bottom: 34 };
  const chartWidth = width - pad.left - pad.right;
  const chartHeight = height - pad.top - pad.bottom;

  ctx.strokeStyle = "#26303d";
  ctx.lineWidth = 1;
  ctx.fillStyle = "#7f8fa3";
  ctx.font = "12px Segoe UI, Arial";

  [0, 25, 50, 75, 100].forEach((value) => {
    const y = pad.top + chartHeight - (value / 100) * chartHeight;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(width - pad.right, y);
    ctx.stroke();
    ctx.fillText(`${value}%`, 8, y + 4);
  });

  const toPoints = (values) => values.map((value, index) => ({
    x: pad.left + (index / (values.length - 1)) * chartWidth,
    y: pad.top + chartHeight - (value / 100) * chartHeight
  }));

  drawLine(ctx, toPoints(system.memoryTrend), "#4cc9c0");
  drawLine(ctx, toPoints(system.cpuTrend), "#5da9ff");

  ctx.fillStyle = "#7f8fa3";
  system.cpuTrend.forEach((_, index) => {
    if (index % 2 === 0) {
      const x = pad.left + (index / (system.cpuTrend.length - 1)) * chartWidth;
      ctx.fillText(`${index + 1}`, x - 3, height - 12);
    }
  });
}

function refreshData() {
  systems.forEach((system) => {
    const drift = Math.round((Math.random() - 0.45) * 8);
    system.cpu = Math.max(18, Math.min(94, system.cpu + drift));
    system.memory = Math.max(28, Math.min(92, system.memory + Math.round(drift / 2)));
    system.response = Math.max(110, system.response + Math.round(drift * 3));
    system.cpuTrend = [...system.cpuTrend.slice(1), system.cpu];
    system.memoryTrend = [...system.memoryTrend.slice(1), system.memory];
  });
  render();
}

function render() {
  renderSummary();
  renderSystems();
  renderDetail();
  renderEvents();
}

$("refreshBtn").addEventListener("click", refreshData);
window.addEventListener("resize", () => renderDetail());

render();
setInterval(refreshData, 12000);
