import { Router } from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import ExcelJS from "exceljs";
import { parseEFDFile } from "../parsers/efdParser.js";

const router = Router();
const upload = multer({ dest: "uploads/", limits: { fileSize: 200 * 1024 * 1024 } });

router.post("/parse", upload.single("file"), async (req, res) => {
  try {
    const tmp = req.file.path;
    const result = await parseEFDFile(tmp);
    fs.unlink(tmp, () => {});
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/export/csv", upload.single("file"), async (req, res) => {
  try {
    const reg = (req.body.reg || "").toUpperCase();
    const tmp = req.file.path;
    const data = await parseEFDFile(tmp);
    fs.unlink(tmp, () => {});

    if (!reg || !data.byReg[reg]) {
      return res.status(400).json({ error: "REG inválido ou ausente" });
    }

    const rows = data.byReg[reg];
    const header = Object.keys(rows[0].named);
    const out = [header.join(",")].concat(
      rows.map(r => header.map(h => csvEscape(r.named[h] ?? "")).join(","))
    ).join("\n");

    const fname = `efd_${reg}.csv`;
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="${fname}"`);
    res.send(out);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/export/xlsx", upload.single("file"), async (req, res) => {
  try {
    const tmp = req.file.path;
    const data = await parseEFDFile(tmp);
    fs.unlink(tmp, () => {});
    const wb = new ExcelJS.Workbook();
    for (const reg of data.order) {
      const rows = data.byReg[reg];
      if (!rows || rows.length === 0) continue;
      const ws = wb.addWorksheet(reg);
      const header = Object.keys(rows[0].named);
      ws.addRow(header);
      rows.forEach(r => ws.addRow(header.map(h => r.named[h] ?? "")));
      ws.getRow(1).font = { bold: true };
      ws.columns.forEach(c => c.width = Math.min(40, Math.max(10, (c.header || "").length + 2)));
    }
    const fname = `efd_consolidado.xlsx`;
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${fname}"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/** (선택) MySQL 적재 */
router.post("/ingest/mysql", upload.single("file"), async (req, res) => {
  // 구현 포인트만 제시 – 프로젝트에서 실제 스키마에 맞게 확장
  res.status(501).json({ error: "Implementar conforme a sua modelagem. Forneço stub e guia." });
});

function csvEscape(v) {
  const s = String(v ?? "");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export default router;
