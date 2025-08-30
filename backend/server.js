import express from "express";
import cors from "cors";
import path from "path";
import efdRoutes from "./routes/efdRoutes.js";

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/efd", efdRoutes);
app.use("/", express.static("frontend"));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`EFD DEMO rodando em http://localhost:${PORT}`);
});
