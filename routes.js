const express = require("express");
const app = express();
const db = require("./db");

// Получение количества задач
app.get("/tasks/count", (req, res) => {
  const filter = req.query.filter || "all";

  let sql = "SELECT COUNT(*) as count FROM tasks";

  if (filter === "active") {
    sql = sql + " WHERE completed = 0";
  } else if (filter === "completed") {
    sql = sql + " WHERE completed = 1";
  }

  db.get(sql, (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ count: row.count });
  });
});

// Получение задач
app.get("/tasks", (req, res) => {
  const filter = req.query.filter || "all";
  const page = req.query.page || 1;
  const limit = req.query.limit || 5;

  let sql = "SELECT * FROM tasks";

  if (filter === "active") {
    sql = sql + " WHERE completed = 0";
  } else if (filter === "completed") {
    sql = sql + " WHERE completed = 1";
  }

  const offset = (parseInt(page) - 1) * parseInt(limit);
  sql = sql + " ORDER BY id DESC LIMIT " + limit + " OFFSET " + offset;

  db.all(sql, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

// Создание задачи
app.post("/tasks", (req, res) => {
  const text = req.body.text;
  const completed = req.body.completed ? 1 : 0;

  const sql = "INSERT INTO tasks (text, completed) VALUES ('" + text + "', " + completed + ")";

  db.run(sql, function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({
      status: "ok",
      message: "Задача добавлена",
      id: this.lastID
    });
  });
});

// Обновление задачи
app.patch("/tasks/:id", (req, res) => {
  const id = Number(req.params.id);
  const text = req.body.text;
  const completed = req.body.completed;

  const selectSql = "SELECT * FROM tasks WHERE id = " + id;

  db.get(selectSql, (err, task) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!task) {
      return res.status(404).json({ error: "Задача не найдена" });
    }

    let updateSql = "UPDATE tasks SET ";

    if (text !== undefined && completed !== undefined) {
      const completedInt = completed ? 1 : 0;
      updateSql = updateSql + "text = '" + text + "', completed = " + completedInt;
    } else if (text !== undefined) {
      updateSql = updateSql + "text = '" + text + "'";
    } else if (completed !== undefined) {
      const completedInt = completed ? 1 : 0;
      updateSql = updateSql + "completed = " + completedInt;
    } else {
      return res.status(400).json({ error: "Нет данных для обновления" });
    }

    updateSql = updateSql + " WHERE id = " + id;

    db.run(updateSql, function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ status: "ok" });
    });
  });
});

// Отметить все задачи выполненными
app.post("/tasks/select-all", (req, res) => {
  isCompleted = req.body.completed;

  const selectSql = "SELECT COUNT(*) as count FROM tasks";

  db.get(selectSql, (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    if (row.count === 0) {
      return res.status(404).json({ error: "Задачи не найдены" });
    }

    const updateSql = "UPDATE tasks SET completed = " + isCompleted;

    db.run(updateSql, function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.json({
        status: "ok",
        updated: this.changes   // сколько задач обновилось
      });
    });
  });
});

// Удаление задачи
app.delete("/tasks/selected/:id", (req, res) => {
  const id = Number(req.params.id);
  const sql = "DELETE FROM tasks WHERE id = " + id;

  db.run(sql, function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ status: "ok" });
  });
});

// Удаление выбранных задач
app.delete("/tasks/completed", (req, res) => {
  const sql = "DELETE FROM tasks WHERE completed = 1";

    db.run(sql, function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ 
      status: "ok",
      deleted: this.changes
    });
  });
});

module.exports = app;