// Espera a que el DOM esté completamente cargado
document.addEventListener("DOMContentLoaded", () => {
  // Elementos principales de la interfaz
  const chatBox = document.getElementById("chatBox");
  const userInput = document.getElementById("userInput");
  const sendButton = document.getElementById("sendButton");
  const apiKeyInput = document.getElementById("apiKeyInput");
  const saveApiKeyBtn = document.getElementById("saveApiKey");
  const themeToggle = document.getElementById("themeToggle");
  const quickButtons = document.getElementById("quickButtons");
  const historyButton = document.getElementById("historyButton");
  const historyPanel = document.getElementById("historyPanel");
  const searchTopics = document.getElementById("searchTopics");

  // Carga la API Key y el historial de chat desde localStorage
  let DEEPSEEK_API_KEY = localStorage.getItem("DEEPSEEK_API_KEY") || "";
  if (DEEPSEEK_API_KEY) apiKeyInput.value = DEEPSEEK_API_KEY;
  let chatHistory = JSON.parse(localStorage.getItem("legalChatHistory")) || [];

  // Aplica el tema guardado o el preferido por el sistema
  const applySavedTheme = () => {
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme) {
      document.body.className = savedTheme;
      themeToggle.checked = savedTheme === "dark";
    } else {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const theme = prefersDark ? "dark" : "light";
      document.body.className = theme;
      themeToggle.checked = prefersDark;
      localStorage.setItem("theme", theme);
    }
  };
  applySavedTheme();

  // Cambia el tema cuando el usuario activa el switch
  themeToggle.addEventListener("change", () => {
    const theme = themeToggle.checked ? "dark" : "light";
    document.body.className = theme;
    localStorage.setItem("theme", theme);
  });

  // Temas rápidos para consultas frecuentes
  const quickTopics = {
    "Recursos de apelación": "¿Cuáles son los recursos de apelación disponibles en el Poder Judicial de Uruguay?",
    "Leyes laborales": "¿Dónde puedo consultar las leyes laborales vigentes en Uruguay?",
    "Guía telefónica": "¿Cómo consulto la guía telefónica en Uruguay?",
    "Actos personales": "¿Dónde puedo consultar información sobre actos personales en Uruguay?",
    "Información impositiva": "¿Dónde encuentro información sobre impuestos en Uruguay?",
  };

  // Crea los botones de temas rápidos
  Object.entries(quickTopics).forEach(([title, query]) => {
    const button = document.createElement("button");
    button.textContent = title;
    button.className = "quick-btn";
    button.addEventListener("click", () => {
      userInput.value = query;
      sendButton.click();
    });
    quickButtons.appendChild(button);
  });

  // Muestra/oculta el panel de historial
  historyButton.addEventListener("click", (e) => {
    e.stopPropagation();
    historyPanel.style.display = historyPanel.style.display === "block" ? "none" : "block";
    if (historyPanel.style.display === "block") renderHistory();
  });

  // Oculta el historial si se hace clic fuera de él
  document.addEventListener("click", (e) => {
    if (!historyPanel.contains(e.target) && e.target !== historyButton) {
      historyPanel.style.display = "none";
    }
  });

  // Renderiza el historial de consultas
  function renderHistory() {
    historyPanel.innerHTML = "<h3>Historial de Consultas</h3>";
    if (chatHistory.length === 0) {
      historyPanel.innerHTML += "<p>No hay consultas recientes</p>";
      return;
    }

    chatHistory.slice().reverse().forEach((item, index) => {
      const historyItem = document.createElement("div");
      historyItem.className = "history-item";

      const queryText = document.createElement("p");
      queryText.textContent = item.query;
      queryText.addEventListener("click", () => {
        userInput.value = item.query;
        historyPanel.style.display = "none";
      });

      const deleteBtn = document.createElement("span");
      deleteBtn.textContent = "🗑️";
      deleteBtn.className = "delete-history";
      deleteBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        chatHistory = chatHistory.filter((_, i) => i !== chatHistory.length - 1 - index);
        localStorage.setItem("legalChatHistory", JSON.stringify(chatHistory));
        renderHistory();
      });

      historyItem.appendChild(queryText);
      historyItem.appendChild(deleteBtn);
      historyPanel.appendChild(historyItem);
    });
  }

  // Permite seleccionar temas desde un select
  if (searchTopics) {
    searchTopics.addEventListener("change", (e) => {
      if (e.target.value) {
        userInput.value = e.target.value;
        sendButton.click();
        e.target.value = "";
      }
    });
  }

  // Guarda la API Key ingresada por el usuario
  saveApiKeyBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const key = apiKeyInput.value.trim();
    if (key) {
      DEEPSEEK_API_KEY = key;
      localStorage.setItem("DEEPSEEK_API_KEY", key);
      addMessage("bot", "🔑 API Key guardada correctamente");
    } else {
      addMessage("bot", "⚠️ Ingresa una API Key válida");
    }
  });

  // Agrega un mensaje al chat (usuario o bot)
  function addMessage(sender, message) {
    const messageDiv = document.createElement("div");
    messageDiv.classList.add("message", `${sender}-message`);

    // Encabezado del mensaje
    const messageHeader = document.createElement("div");
    messageHeader.classList.add("message-header");
    const senderSpan = document.createElement("span");
    senderSpan.classList.add("sender-name");
    senderSpan.textContent = sender === "user" ? "Tú" : "Asistente Legal";
    messageHeader.appendChild(senderSpan);
    messageDiv.appendChild(messageHeader);

    // Contenido del mensaje (soporta listas y saltos de línea)
    const messageContent = document.createElement("div");
    messageContent.classList.add("message-content");
    let lines = message.split("\n");
    let ul = null;

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
        if (!ul) {
          ul = document.createElement("ul");
          messageContent.appendChild(ul);
        }
        const li = document.createElement("li");
        li.textContent = trimmed.substring(2);
        ul.appendChild(li);
      } else {
        ul = null; // Finaliza la lista si no hay más ítems
        if (trimmed === "") {
          messageContent.appendChild(document.createElement("br"));
        } else {
          const p = document.createElement("p");
          p.textContent = trimmed;
          messageContent.appendChild(p);
        }
      }
    });

    messageDiv.appendChild(messageContent);

    // Botón para copiar el mensaje (solo para respuestas del bot)
    if (sender === "bot") {
      const copyBtn = document.createElement("button");
      copyBtn.classList.add("copy-btn");
      copyBtn.textContent = "Copiar";
      copyBtn.addEventListener("click", () => copyToClipboard(messageContent));
      messageDiv.appendChild(copyBtn);
    }

    chatBox.appendChild(messageDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  // Configura el menú contextual solo para Electron
  function setupContextMenu() {
    // Solo activar si estamos en Electron
    if (window.electronAPI) {
      document.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const selectedText = window.getSelection().toString().trim();
        const hasSelection = !!selectedText;

        window.electronAPI.showContextMenu(
          e.x,
          e.y,
          hasSelection,
          selectedText
        );
      });
    }
    // En navegador se mantiene el menú contextual nativo
  }

  // Activa el menú contextual (solo en Electron)
  setupContextMenu();

  // Copia el contenido del mensaje al portapapeles
  function copyToClipboard(contentElement) {
    const textToCopy = contentElement.textContent;
    navigator.clipboard.writeText(textToCopy).then(() => {
      const btn = contentElement.parentElement.querySelector(".copy-btn");
      if (btn) {
        btn.textContent = "¡Copiado!";
        setTimeout(() => (btn.textContent = "Copiar"), 2000);
      }
    }).catch(() => {
      const btn = contentElement.parentElement.querySelector(".copy-btn");
      if (btn) {
        btn.textContent = "Error";
        setTimeout(() => (btn.textContent = "Copiar"), 2000);
      }
    });
  }

  // Consulta a la API de DeepSeek con la pregunta legal
  async function queryLegalSources(question) {
    if (!DEEPSEEK_API_KEY) return "🔐 Configura tu API Key primero";

    addMessage("bot", "⚖️ Consultando fuentes uruguayas...");

    // Prompt estricto para el modelo
    const strictPrompt = `Eres un asistente legal especializado EXCLUSIVAMENTE en: ... [misma lista de fuentes]. Consulta: "${question}"`;

    try {
      const response = await fetch("https://api.deepseek.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
        },
        body: JSON.stringify({
          model: "deepseek-chat",
          messages: [
            {
              role: "system",
              content: "Eres un asistente legal especializado en legislación uruguaya...Debes responder ajustado a esta sin inventar fuentes y con el cuidado de mencionar, si es necesario, la ley correcta",
            },
            {
              role: "user",
              content: strictPrompt,
            },
          ],
          temperature: 0.1,
          max_tokens: 1000,
          top_p: 0.3,
        }),
      });

      if (!response.ok) throw new Error(`Error ${response.status}`);
      const data = await response.json();

      const content = data?.choices?.[0]?.message?.content;
      if (!content) return "No obtuve respuesta válida de las fuentes";

      // Guarda la consulta en el historial
      chatHistory.push({ query: question, response: content, timestamp: new Date().toISOString() });
      if (chatHistory.length > 50) chatHistory.shift();
      localStorage.setItem("legalChatHistory", JSON.stringify(chatHistory));

      return content;
    } catch (error) {
      console.error("Error:", error);
      return `❌ Error técnico: ${error.message}`;
    }
  }

  // Envía la consulta al hacer clic en el botón
  sendButton.addEventListener("click", async () => {
    const question = userInput.value.trim();
    if (!question) return;
    addMessage("user", question);
    userInput.value = "";
    const response = await queryLegalSources(question);
    addMessage("bot", response);
  });

  // Permite enviar la consulta con Enter
  userInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") sendButton.click();
  });
});