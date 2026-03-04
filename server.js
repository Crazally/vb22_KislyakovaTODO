const express = require("express");
const app = express();
const PORT = 3000;
const router = require("./routes");
const db = require("./db");
const path = require("path");

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Логирование всех входящих запросов
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// CORS - разрешить запросы с любого origin
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  next();
});

app.use(express.static(__dirname));

app.use("/", router);

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Обработка ошибок с выводом stack trace
app.use((err, req, res, next) => {
  console.error(err); 
  res.status(500).json({ error: err.message }); 
});

app.listen(PORT, () => {
  console.log("Server running on http://localhost:" + PORT);
});