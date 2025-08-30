const $ = s => document.querySelector(s);
const api = p => `/api/efd${p}`;

const state = { result: null, currentReg: null, filtered: [] };

$("#uploadForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const file = $("#efdFile").files[0];
  if (!file) return;

  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(api("/parse"), { method: "POST", body: fd });
  const json = await res.json();
  state.result = json;
  fillMeta(json.meta);
  fillRegs(json.order);
  $("#controls").classList.remove("hidden");
  renderTable(json.order[0]);
});

$("#btnCsv").addEventListener("click", async () => {
  const file = $("#efdFile").files[0];
  const reg = $("#regSelect").value;
  const fd = new FormData();
  fd.append("file", file);
  fd.append("reg", reg);
  const res = await fetch(api("/export/csv"), { method: "POST", body: fd });
  const blob = await res.blob();
  downloadBlob(blob, `efd_${reg}.csv`);
});

$("#btnXlsx").addEventListener("click", async () => {
  const file = $("#efdFile").files[0];
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(api("/export/xlsx"), { method: "POST", body: fd });
  const blob = await res.blob();
  downloadBlob(blob, `efd_consolidado.xlsx`);
});

$("#regSelect").addEventListener("change", (e) => renderTable(e.target.value));
$("#search").addEventListener("input", () => renderTable($("#regSelect").value));

function fillMeta(meta) {
  $("#meta").innerHTML = `
    <strong>Arquivo:</strong> ${meta.fileName} |
    <strong>Linhas:</strong> ${meta.totalLines} |
    <strong>Encoding:</strong> ${meta.encoding}
  `;
}

function fillRegs(order) {
  const sel = $("#regSelect");
  sel.innerHTML = "";
  order.forEach(r => {
    const o = document.createElement("option");
    o.value = r; o.textContent = r;
    sel.appendChild(o);
  });
}

function renderTable(reg) {
  state.currentReg = reg;
  const rows = (state.result?.byReg?.[reg]) || [];
  const q = $("#search").value?.toLowerCase() ?? "";
  const filtered = q ? rows.filter(r => r.raw.toLowerCase().includes(q)) : rows;
  const header = Object.keys(rows[0]?.named || {});

  const html = `
    <table>
      <thead><tr>${header.map(h => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
      <tbody>
        ${filtered.map(r => `<tr>${
          header.map(h => `<td>${escapeHtml(r.named[h] ?? "")}</td>`).join("")
        }</tr>`).join("")}
      </tbody>
    </table>
  `;
  $("#tableWrap").innerHTML = html;
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
}
