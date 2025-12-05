require('dotenv').config();

const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
    console.error("❌ ERROR: Falta GEMINI_API_KEY en .env");
} else {
    console.log("✅ Servicio Gemini (REST) listo. Iniciando escaneo de modelos...");
    listModels();
}

// Diagnóstico: Imprime qué modelos ve tu API Key realmente
async function listModels() {
    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`);
        const data = await response.json();
        if (data.models) {
            console.log("🔍 MODELOS DISPONIBLES:", data.models.map(m => m.name.replace('models/', '')).join(', '));
        } else {
            console.warn("⚠️ No pude listar modelos. Posible error de permisos.", data);
        }
    } catch (e) {
        console.error("Error diagnóstico:", e.message);
    }
}

const getAIResponse = async (history, userMessage) => {
    if (!API_KEY) return "Error configuración: Falta API Key.";

    // Preparamos los mensajes
    const contents = history.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
    }));
    contents.push({ role: 'user', parts: [{ text: userMessage }] });

    // --- ESTRATEGIA DE CONEXIÓN ROBUSTA ---
    // Actualizado basado en tu lista de modelos disponibles
    const combinations = [
        { model: "gemini-2.5-flash", version: "v1beta" },      // Prioridad 1
        { model: "gemini-2.0-flash", version: "v1beta" },      // Prioridad 2
        { model: "gemini-1.5-flash", version: "v1beta" },      
        { model: "gemini-pro", version: "v1beta" },            
    ];

    for (const combo of combinations) {
        try {
            // Construimos la URL dinámica
            const url = `https://generativelanguage.googleapis.com/${combo.version}/models/${combo.model}:generateContent?key=${API_KEY}`;
            
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: contents,
                    generationConfig: { 
                        // CORRECCIÓN CRÍTICA: Aumentamos de 500 a 8192.
                        // Los modelos nuevos "piensan" antes de escribir y consumen muchos tokens.
                        maxOutputTokens: 8192,
                        temperature: 0.7 
                    },
                    // Configuración de Seguridad para evitar bloqueos
                    safetySettings: [
                        { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
                        { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
                        { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
                        { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
                    ]
                })
            });

            if (response.ok) {
                const data = await response.json();
                
                // Verificamos si realmente hay texto
                if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
                    return data.candidates[0].content.parts[0].text;
                } else {
                    // Si responde OK pero sin texto, imprimimos la razón (finishReason)
                    console.warn(`⚠️ ${combo.model} respondió sin texto. Razón:`, JSON.stringify(data));
                }
            } else {
                // Si falla HTTP
                const err = await response.json().catch(() => ({}));
                console.warn(`⚠️ ${combo.model} (${combo.version}) falló: ${err.error?.message || response.statusText}`);
            }

        } catch (error) {
            console.warn(`Error de red con ${combo.model}:`, error.message);
        }
    }

    return "Lo siento, no pude conectar con ningún modelo de IA disponible. Es posible que tu mensaje haya sido filtrado por seguridad o que los servidores estén saturados.";
};

module.exports = { getAIResponse };