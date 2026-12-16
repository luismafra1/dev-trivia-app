import cors from "cors";
import express from "express";
import { db } from "./services";

import { ENV } from "./env.server";

const app = express();

app.use(
  cors({
    origin: ENV.CORS_ORIGIN,
    methods: ["GET", "POST", "OPTIONS"],
  }),
);

app.use(express.json());

app.get("/", (_req, res) => {
  res.status(200).send("OK");
});

app.get("/api/categories", async (_req, res) => {
  const categories = await db.category.findMany();
  res.json(categories);
});

app.get("/api/questions", async (req, res) => {
  const ids =
    req.query.categories?.toString().split(",").filter(Boolean).map(Number) ??
    [];
  if (ids.some((id) => !Number.isInteger(id))) {
    return res.status(400).json({ error: "Invalid category IDs" });
  }
  if (ids.length === 0) {
    return res.status(400).json({ error: "No category IDs provided" });
  }
  const questions = await db.question.findMany({
    where: { categoryId: { in: ids } },
    include: {
      category: { select: { name: true } },
      options: { select: { id: true, text: true } },
    },
  });
  res.json(questions);
});

app.post("/api/answers", async (req, res) => {
  const { optionId } = req.body ?? {};

  if (!Number.isInteger(optionId)) {
    return res.status(400).json({ error: "optionId must be an integer" });
  }

  const option = await db.option.findUnique({
    where: { id: optionId },
  });

  if (!option) {
    return res.status(404).json({ error: "Option not found" });
  }

  const correctOption = await db.option.findFirst({
    where: { questionId: option.questionId, isCorrect: true },
  });

  if (!correctOption) {
    return res.status(500).json({ error: "Correct option not found" });
  }

  return res.json({
    correct: option.isCorrect,
    correctOptionId: correctOption.id,
  });
});

app.listen(3000, () => {
  console.log("Server is running on http://localhost:3000");
});
