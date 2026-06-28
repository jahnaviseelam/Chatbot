const chatBox = document.getElementById("chat-box");
const input = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const newChatBtn = document.getElementById("new-chat");

sendBtn.addEventListener("click", sendMessage);

input.addEventListener("keypress", function (e) {
    if (e.key === "Enter") {
        sendMessage();
    }
});

async function sendMessage() {

    const text = input.value.trim();

    if (text === "") return;

    // User Message
    const userDiv = document.createElement("div");
    userDiv.className = "user-message";
    userDiv.textContent = text;

    chatBox.appendChild(userDiv);

    input.value = "";

    // Thinking...
    const loading = document.createElement("div");
    loading.className = "bot-message";
    loading.id = "loading";
    loading.innerHTML = "Thinking...";

    chatBox.appendChild(loading);

    chatBox.scrollTop = chatBox.scrollHeight;

    try {

        const response = await fetch("/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: text
            })
        });

        const data = await response.json();

        loading.remove();

        const botDiv = document.createElement("div");
        botDiv.className = "bot-message";

        botDiv.innerHTML = marked.parse(data.reply);

        chatBox.appendChild(botDiv);

        hljs.highlightAll();

        addCopyButtons();

        chatBox.scrollTop = chatBox.scrollHeight;

    }
    catch (err) {

        loading.remove();

        const errorDiv = document.createElement("div");

        errorDiv.className = "bot-message";

        errorDiv.innerHTML = "❌ " + err.message;

        chatBox.appendChild(errorDiv);

    }

    input.focus();

}

newChatBtn.addEventListener("click", async () => {

    await fetch("/clear", {
        method: "POST"
    });

    chatBox.innerHTML = "";

    loadHistory();

});

async function loadHistory() {

    try {

        const response = await fetch("/history");

        const chats = await response.json();

        chatBox.innerHTML = "";

        chats.forEach(chat => {

            const userDiv = document.createElement("div");

            userDiv.className = "user-message";

            userDiv.textContent = chat.message;

            chatBox.appendChild(userDiv);

            const botDiv = document.createElement("div");

            botDiv.className = "bot-message";

            botDiv.innerHTML = marked.parse(chat.reply);

            chatBox.appendChild(botDiv);

        });

        hljs.highlightAll();

        addCopyButtons();

        chatBox.scrollTop = chatBox.scrollHeight;

    }
    catch (err) {

        console.error(err);

    }

}

function addCopyButtons() {

    document.querySelectorAll("pre").forEach(pre => {

        if (pre.querySelector(".copy-btn")) return;

        const button = document.createElement("button");

        button.className = "copy-btn";

        button.innerText = "Copy";

        button.onclick = () => {

            const code = pre.querySelector("code").innerText;

            navigator.clipboard.writeText(code);

            button.innerText = "Copied ✓";

            setTimeout(() => {

                button.innerText = "Copy";

            }, 2000);

        };

        pre.style.position = "relative";

        pre.appendChild(button);

    });

}

loadHistory();

input.focus();