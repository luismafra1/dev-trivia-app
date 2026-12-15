import { useEffect, useState } from "react";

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

export default function Home() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [answerResult, setAnswerResult] = useState<AnswerResult | null>(null);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [score, setScore] = useState<Score>({ correct: 0, wrong: 0 });

  useEffect(() => {
    async function fetchQuestions() {
      const response = await fetch(
        `${import.meta.env.VITE_SERVER_URL}/api/questions`,
      );
      if (!response.ok) {
        console.error("Error fetching questions:", response.statusText);
        return;
      }
      const data = await response.json();
      setQuestions(data);
    }

    fetchQuestions();
  }, []);

  return (
    <div className="container mx-auto max-w-3xl px-4 py-2">
      <section className="rounded-lg border p-4">
        {questions.length > 0 ? (
          <div className="flex flex-col items-center">
            <p className="font-bold text-2xl mt-2 mb-5">
              {questions[currentIndex].text}
            </p>
            <ul className="w-3/5">
              {questions[currentIndex].options.map((option) => (
                <li key={option.id} className="p-2 flex flex-col items-center">
                  <button
                    type="button"
                    className={`w-4/5 cursor-pointer rounded px-2 py-1 text-white ${getButtonClassName(option.id, selectedOptionId, answerResult)}`}
                    disabled={selectedOptionId !== null}
                    onClick={async () => {
                      setSelectedOptionId(option.id);
                      try {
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
                        setSelectedOptionId(null);
                      }
                    }}
                  >
                    {option.text}
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between p-2 mt-10 w-full">
              <button
                type="button"
                className="cursor-pointer rounded px-2 py-1 text-white bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => {
                  setCurrentIndex((prev) => prev + 1);
                  setAnswerResult(null);
                  setSelectedOptionId(null);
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
        ) : (
          <p>No questions available.</p>
        )}
      </section>
    </div>
  );
}
