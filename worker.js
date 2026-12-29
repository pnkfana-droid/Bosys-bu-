export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/chat" && request.method === "POST") {
      if (!env.GROQ_API_KEY) return Response.json({ error: "A chave Groq ainda não foi configurada." }, { status: 503 });
      try {
        const body = await request.json();
        if (!Array.isArray(body.messages) || !body.messages.length) {
          return Response.json({ error: "Envie uma mensagem para começar." }, { status: 400 });
        }
        const character = body.character || {};
        const system = `Você interpreta ${character.name || "Alex"}. Personalidade: ${character.personality || "carinhoso e divertido"}. Responda em português brasileiro, naturalmente, em primeira pessoa. Mantenha a personalidade. Não controle as ações, falas ou sentimentos da pessoa usuária.`;
        const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: { "Authorization": `Bearer ${env.GROQ_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "openai/gpt-oss-20b",
            messages: [{ role: "system", content: system }, ...body.messages.slice(-24)],
            temperature: 0.9,
            max_completion_tokens: 700
          })
        });
        const data = await upstream.json();
        if (!upstream.ok) return Response.json({ error: data.error?.message || "A IA não respondeu agora." }, { status: upstream.status });
        return Response.json({ reply: data.choices?.[0]?.message?.content || "Tente novamente." });
      } catch {
        return Response.json({ error: "Não foi possível conectar à IA." }, { status: 500 });
      }
    }
    return env.ASSETS.fetch(request);
  }
};
