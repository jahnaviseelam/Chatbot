from flask import Flask, render_template, request, jsonify
import google.generativeai as genai
from dotenv import load_dotenv
import sqlite3
import os

# -------------------------------
# Load Environment Variables
# -------------------------------
load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise Exception("GEMINI_API_KEY not found in .env file")

genai.configure(api_key=api_key)

model = genai.GenerativeModel("gemini-2.5-flash")
chat = model.start_chat(history=[])

app = Flask(__name__)

# -------------------------------
# Database
# -------------------------------
def init_db():
    conn = sqlite3.connect("database.db")

    conn.execute("""
        CREATE TABLE IF NOT EXISTS chats(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            message TEXT NOT NULL,
            reply TEXT NOT NULL
        )
    """)

    conn.commit()
    conn.close()

init_db()

# -------------------------------
# Home Page
# -------------------------------
@app.route("/")
def home():
    return render_template("index.html")

# -------------------------------
# Chat API
# -------------------------------
@app.route("/chat", methods=["POST"])
def chat_api():
    try:
        data = request.get_json()

        if not data or "message" not in data:
            return jsonify({"reply": "No message received."}), 400

        user_message = data["message"]

        response = chat.send_message(user_message)

        bot_reply = response.text

        conn = sqlite3.connect("database.db")

        conn.execute(
            "INSERT INTO chats(message, reply) VALUES(?, ?)",
            (user_message, bot_reply)
        )

        conn.commit()
        conn.close()

        return jsonify({
            "reply": bot_reply
        })

    except Exception as e:
        print(e)
        return jsonify({
            "reply": str(e)
        }), 500

# -------------------------------
# Chat History
# -------------------------------
@app.route("/history")
def history():

    conn = sqlite3.connect("database.db")

    chats = conn.execute(
        "SELECT message, reply FROM chats ORDER BY id ASC"
    ).fetchall()

    conn.close()

    history = []

    for message, reply in chats:
        history.append({
            "message": message,
            "reply": reply
        })

    return jsonify(history)

# -------------------------------
# Clear Chat
# -------------------------------
@app.route("/clear", methods=["POST"])
def clear():

    global chat

    conn = sqlite3.connect("database.db")
    conn.execute("DELETE FROM chats")
    conn.commit()
    conn.close()

    # Reset Gemini conversation memory
    chat = model.start_chat(history=[])

    return jsonify({"status": "success"})

# -------------------------------
# Run App
# -------------------------------
if __name__ == "__main__":
    app.run(debug=True)