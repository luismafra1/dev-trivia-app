import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createPrismaClient } from "../src/index";

type Item = {
  categoria: string;
  pergunta: string;
  correta: string;
  erradas: string[];
};

// Lê o DATABASE_URL do .env do servidor
process.loadEnvFile(
  fileURLToPath(new URL("../../../apps/server/.env", import.meta.url)),
);
const prisma = createPrismaClient({ DATABASE_URL: process.env.DATABASE_URL! });

// Sem argumento, usa as perguntas de teste
const arquivo = process.argv[2] ?? "perguntas-teste.json";
const itens: Item[] = JSON.parse(
  readFileSync(new URL(arquivo, import.meta.url), "utf-8"),
);

function embaralhar<T>(lista: T[]): T[] {
  return lista
    .map((valor) => ({ valor, ordem: Math.random() }))
    .sort((a, b) => a.ordem - b.ordem)
    .map(({ valor }) => valor);
}

// Apaga os dados antigos (filhos antes dos pais)
await prisma.option.deleteMany();
await prisma.question.deleteMany();
await prisma.category.deleteMany();

for (const item of itens) {
  const alternativas = [
    { text: item.correta, isCorrect: true },
    ...item.erradas.map((text) => ({ text, isCorrect: false })),
  ];

  await prisma.question.create({
    data: {
      text: item.pergunta,
      category: {
        connectOrCreate: {
          where: { name: item.categoria },
          create: { name: item.categoria },
        },
      },
      options: { create: embaralhar(alternativas) },
    },
  });
}

console.log(`${itens.length} perguntas gravadas de ${arquivo}`);
await prisma.$disconnect();
