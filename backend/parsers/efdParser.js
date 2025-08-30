import fs from "fs";
import path from "path";
import readline from "readline";
import iconv from "iconv-lite";

/** 레지스트로별 필드명 힌트(필요시 확장) */
export const fieldHints = {
  "0000": ["REG","COD_VER","COD_FIN","DT_INI","DT_FIN","NOME","CNPJ","UF","IE","COD_MUN","IM","SUFRAMA","IND_PERFIL","IND_ATIV"],
  "0001": ["REG","IND_MOV"],
  "0005": ["REG","FANTASIA","CEP","END","NUM","COMPL","BAIRRO","FONE","FAX","EMAIL"],
  "C001": ["REG","IND_MOV"],
  "C100": ["REG","IND_OPER","IND_EMIT","COD_PART","COD_MOD","COD_SIT","SER","NUM_DOC","CHV_NFE","DT_DOC","DT_E_S","VL_DOC","IND_PGTO","VL_DESC","VL_ABAT_NT","VL_MERC","IND_FRT","VL_FRT","VL_SEG","VL_OUT_DA","VL_BC_ICMS","VL_ICMS","VL_BC_ICMS_ST","VL_ICMS_ST","VL_IPI","VL_PIS","VL_COFINS","VL_PIS_ST","VL_COFINS_ST"],
  "C170": ["REG","NUM_ITEM","COD_ITEM","DESCR_COMPL","QTD","UNID","VL_ITEM","VL_DESC","IND_MOV","CST_ICMS","CFOP","COD_NAT","VL_BC_ICMS","ALIQ_ICMS","VL_ICMS","VL_BC_ICMS_ST","ALIQ_ST","VL_ICMS_ST","IND_APUR","CST_IPI","COD_ENQ","VL_BC_IPI","ALIQ_IPI","VL_IPI","CST_PIS","VL_BC_PIS","ALIQ_PIS","VL_PIS","CST_COFINS","VL_BC_COFINS","ALIQ_COFINS","VL_COFINS","COD_CTA"],
  "C990": ["REG","QTD_LIN_C"],
  "9900": ["REG","REG_BLC","QTD_REG_BLC"],
  "9990": ["REG","QTD_LIN"],
  "9999": ["REG","QTD_LIN"]
};

/** 한 줄을 객체로 변환 */
export function parseLine(line) {
  if (!line || line[0] !== "|") return null;
  // '|C100|...|' -> ["", "C100", "...", ""]
  const parts = line.split("|");
  const fields = parts.slice(1, parts.length - 1); // 마지막 공백 제거
  const reg = (fields[0] || "").toUpperCase();
  const hint = fieldHints[reg] || [];
  const named = {};
  for (let i = 0; i < fields.length; i++) {
    const k = hint[i] || `F${i}`;
    named[k] = fields[i];
  }
  return { reg, fields, named, raw: line };
}

/** 파일 스트리밍 파서 – 대용량 안전 */
export async function parseEFDFile(filePath, encoding = "utf8") {
  const readable = fs.createReadStream(filePath);
  let decoder = encoding;
  let rl;

  try {
    rl = readline.createInterface({ input: readable });
  } catch {
    // 인코딩 이슈 시 ISO-8859-1 재시도
    const buf = fs.readFileSync(filePath);
    const text = iconv.decode(buf, "latin1");
    fs.writeFileSync(filePath + ".utf8", iconv.encode(text, "utf8"));
    rl = readline.createInterface({ input: fs.createReadStream(filePath + ".utf8") });
    decoder = "latin1->utf8";
  }

  const byReg = {};
  const order = [];
  let total = 0;

  for await (const raw of rl) {
    const line = raw.trim();
    if (!line || line[0] !== "|") continue;
    const obj = parseLine(line);
    if (!obj) continue;
    total++;
    if (!byReg[obj.reg]) {
      byReg[obj.reg] = [];
      order.push(obj.reg);
    }
    byReg[obj.reg].push(obj);
  }

  return {
    meta: {
      totalLines: total,
      fileName: path.basename(filePath),
      encoding: decoder
    },
    order,
    byReg
  };
}
