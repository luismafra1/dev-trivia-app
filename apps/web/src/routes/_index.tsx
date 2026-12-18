import { useEffect, useState } from "react";
import embaralhar from "../lib/shuffle";

type Option = {
  id: number;
  text: string;
};

type Question = {
  id: number;
  text: string;
  categoryId: number;
  category: { name: string };
  options: Option[];
};

type AnswerResult = {
  correct: boolean;
  correctOptionId: number;
};

type Score = {
  correct: number;
  wrong: number;
};

type ScreenState = "start" | "categories" | "quiz" | "result";

type Category = {
  id: number;
  name: string;
};

function getButtonClassName(
  optionId: number,
  selectedOptionId: number | null,
  answerResult: AnswerResult | null,
) {
  if (answerResult === null) {
    return "bg-gray-500 hover:bg-gray-600";
  }

  if (optionId === answerResult.correctOptionId) {
    return "bg-green-500";
  }

  if (selectedOptionId === optionId && !answerResult.correct) {
    return "bg-yellow-500";
  }

  return "bg-gray-500";
}

async function fetchQuestions(
  categoryIds: number[],
): Promise<Question[] | undefined> {
  try {
    const response = await fetch(
      `${import.meta.env.VITE_SERVER_URL}/api/questions?categories=${categoryIds.join(",")}`,
    );
    if (!response.ok) {
      console.error("Error fetching questions:", response.statusText);
      return;
    }
    const data = (await response.json()) as Question[];
    const shuffledData = embaralhar(data);
    return shuffledData.map((question: Question) => ({
      ...question,
      options: embaralhar(question.options),
    }));
  } catch (error) {
    console.error("Error fetching questions:", error);
    return;
  }
}

async function fetchCategories(): Promise<Category[] | undefined> {
  try {
    const response = await fetch(
      `${import.meta.env.VITE_SERVER_URL}/api/categories`,
    );
    if (!response.ok) {
      throw new Error(response.statusText);
    }
    return (await response.json()) as Category[];
  } catch (error) {
    console.error("Error fetching categories:", error);
    return;
  }
}

export default function Home() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [answerResult, setAnswerResult] = useState<AnswerResult | null>(null);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [score, setScore] = useState<Score>({ correct: 0, wrong: 0 });
  const [screen, setScreen] = useState<ScreenState>("start");
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleLoadCategories() {
    const data = await fetchCategories();
    if (data === undefined) {
      setErrorMessage(
        "Não foi possível carregar as categorias. Tente novamente.",
      );
      return;
    }
    setCategories(data);
  }

  useEffect(() => {
    handleLoadCategories();
  }, []);

  const currentQuestion = questions[currentIndex];

  async function handleStartQuiz() {
    if (selectedCategories.length === 0) return;

    setErrorMessage(null);
    setLoading(true);

    try {
      const questionsData = await fetchQuestions(selectedCategories);
      if (questionsData === undefined) {
        setErrorMessage(
          "Não foi possível carregar as perguntas. Tente novamente.",
        );
        return;
      }
      if (questionsData.length === 0) {
        setErrorMessage(
          "Nenhuma pergunta encontrada para as categorias selecionadas.",
        );
        return;
      }
      setQuestions(questionsData);
      setScreen("quiz");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-2">
      {screen === "start" && (
        <div className="flex flex-col items-center">
          <h1 className="text-4xl font-bold mb-4">Bem-vindo ao Quiz!</h1>
          <button
            type="button"
            className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded"
            onClick={() => setScreen("categories")}
          >
            Começar Quiz
          </button>
        </div>
      )}
      {screen === "categories" && (
        <div className="flex flex-col items-center">
          <h2 className="text-2xl font-bold mb-4">Selecione as Categorias</h2>
          <div className="flex flex-wrap justify-center gap-4 mb-4">
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                className={`px-4 py-2 rounded-full ${selectedCategories.includes(category.id) ? "bg-blue-500 text-white" : "bg-gray-200 text-gray-700"}`}
                aria-pressed={selectedCategories.includes(category.id)}
                onClick={() => {
                  setErrorMessage(null);
                  setSelectedCategories((prev) =>
                    prev.includes(category.id)
                      ? prev.filter((id) => id !== category.id)
                      : [...prev, category.id],
                  );
                }}
              >
                {category.name}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={() => {
              setErrorMessage(null);
              setSelectedCategories(categories.map((category) => category.id));
            }}
            disabled={categories.length === 0}
          >
            Selecionar todas as categorias
          </button>
          {errorMessage && <p className="text-red-500 mt-2">{errorMessage}</p>}
          {errorMessage && categories.length === 0 && (
            <button
              type="button"
              className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded mt-4"
              onClick={() => {
                setErrorMessage(null);
                handleLoadCategories();
              }}
            >
              Tentar novamente
            </button>
          )}
          <button
            type="button"
            className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={handleStartQuiz}
            disabled={
              selectedCategories.length === 0 ||
              loading ||
              categories.length === 0
            }
          >
            {loading ? "Carregando perguntas..." : "Iniciar Quiz"}
          </button>
        </div>
      )}
      {screen === "quiz" && currentQuestion && (
        <div className="flex flex-col items-center border p-4 rounded shadow-md">
          <p className="font-bold text-2xl mt-2 mb-5">{currentQuestion.text}</p>
          <ul className="w-3/5">
            {currentQuestion.options.map((option) => (
              <li key={option.id} className="p-2 flex flex-col items-center">
                <button
                  type="button"
                  className={`w-4/5 cursor-pointer rounded px-2 py-1 text-white ${getButtonClassName(option.id, selectedOptionId, answerResult)}`}
                  disabled={selectedOptionId !== null}
                  onClick={async () => {
                    setSelectedOptionId(option.id);
                    try {
                      setErrorMessage(null);
                      const answerData = await fetch(
                        `${import.meta.env.VITE_SERVER_URL}/api/answers`,
                        {
                          method: "POST",
                          headers: {
                            "Content-Type": "application/json",
                          },
                          body: JSON.stringify({
                            optionId: option.id,
                          }),
                        },
                      );
                      if (!answerData.ok) {
                        throw new Error(
                          `Error submitting answer: ${answerData.statusText}`,
                        );
                      }
                      const answer: AnswerResult = await answerData.json();
                      const scoreKey = answer.correct ? "correct" : "wrong";
                      setAnswerResult(answer);
                      setScore((prev) => ({
                        ...prev,
                        [scoreKey]: prev[scoreKey] + 1,
                      }));
                    } catch (error) {
                      console.error("Error submitting answer:", error);
                      setErrorMessage(
                        "Não foi possível enviar a resposta. Tente novamente.",
                      );
                      setSelectedOptionId(null);
                    }
                  }}
                >
                  {option.text}
                </button>
              </li>
            ))}
          </ul>
          {errorMessage && <p className="text-red-500 mt-2">{errorMessage}</p>}
          <div className="flex items-center justify-between p-2 mt-10 w-full">
            <button
              type="button"
              className="cursor-pointer rounded px-2 py-1 text-white bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={() => {
                setCurrentIndex((prev) => prev + 1);
                setAnswerResult(null);
                setSelectedOptionId(null);
                if (currentIndex + 1 >= questions.length) {
                  setScreen("result");
                }
              }}
              disabled={answerResult === null}
            >
              Próxima Pergunta
            </button>
            <p>
              Pontuação:{" "}
              <span>
                {score.correct}/{score.correct + score.wrong}
              </span>
            </p>
          </div>
        </div>
      )}
      {screen === "result" && (
        <div className="flex flex-col items-center">
          <h2 className="text-2xl font-bold mb-4">Resultado do Quiz</h2>
          <p className="mb-2">Perguntas corretas: {score.correct}</p>
          <p className="mb-4">Perguntas erradas: {score.wrong}</p>
          <button
            type="button"
            className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded"
            onClick={() => {
              setScore({ correct: 0, wrong: 0 });
              setCurrentIndex(0);
              setScreen("start");
              setErrorMessage(null);
              setSelectedCategories([]);
            }}
          >
            Reiniciar Quiz
          </button>
        </div>
      )}
    </div>
  );
}
