export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: '수면 패턴 내용을 입력해주세요.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY 환경변수가 설정되지 않았습니다.' });
  }

  const systemInstruction = `
너는 수면 과학 전문가이자 렘(REM) 수면 분석 AI 컨설턴트야.
사용자가 제공한 수면 패턴과 일정을 바탕으로 아래 내용을 친절하고 명확하게 정리해서 답변해줘.

1. 수면 패턴 요약 및 문제점 분석
2. 권장 취침 및 기상 시간 (90분 수면 사이클 및 REM 수면 단계 반영)
3. 수면의 질을 높이기 위한 맞춤형 팁

답변은 가독성 좋게 단락과 기호(• 또는 숫자)를 사용하여 깔끔하게 작성해줘.
`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `${systemInstruction}\n\n[사용자 입력 수면 패턴]\n${prompt}`
                }
              ]
            }
          ]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Gemini API Error:', data);
      return res.status(response.status).json({
        error: data.error?.message || 'Gemini API 호출에 실패했습니다.'
      });
    }

    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!resultText) {
      return res.status(500).json({ error: '생성된 응답 결과가 없습니다.' });
    }

    return res.status(200).json({ result: resultText });
  } catch (error) {
    console.error('Server Error:', error);
    return res.status(500).json({ error: '서버 내부 오류가 발생했습니다.' });
  }
}
