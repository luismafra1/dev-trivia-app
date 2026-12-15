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
        <h1 className="mb-2 font-medium">Home</h1>
        {questions.length > 0 ? (
          <div>
            <p className="font-semibold">{questions[0].text}</p>
            <ul>
              {questions[0].options.map((option) => (
                <li key={option.id} className={`p-2 `}>
                  <button
                    type="button"
                    className={`cursor-pointer rounded px-2 py-1 text-white ${getButtonClassName(option.id, selectedOptionId, answerResult)}`}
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
                        setAnswerResult(await answerData.json());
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
          </div>
        ) : (
          <p>No questions available.</p>
        )}
      </section>
    </div>
  );
}
