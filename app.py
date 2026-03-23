from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv
import os
import requests

# Load environment variables from .env file
load_dotenv()

# Get Gemini API key from environment variable
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    raise ValueError("AIzaSyCSQsF-MpHsBvMWkitPGGyBodLU2jx1OS8 environment variable is not set!")

# Set up Flask app
app = Flask(__name__, static_folder='../frontend')
CORS(app)

# Function to query Gemini API (placeholder - update endpoint)
def query_gemini_api(query):
    # WARNING: Replace this with actual Gemini endpoint and format
    api_url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + GEMINI_API_KEY

    headers = {
        "Content-Type": "application/json"
    }

    payload = {
        "contents": [
            {
                "parts": [
                    {"text": query}
                ]
            }
        ]
    }

    try:
        response = requests.post(api_url, headers=headers, json=payload)
        response.raise_for_status()
        data = response.json()

        # Debugging: print the raw response data
        print("Gemini API raw response:", data)  # ← Added for debugging

        # Process the response and return it
        text_response = data['candidates'][0]['content']['parts'][0]['text']
        return {"response": text_response}
    except Exception as e:
        return {"error": f"Failed to query Gemini API: {str(e)}"}

# API endpoint to ask Gemini a question
@app.route('/api/ask', methods=['POST'])
def ask_gemini():
    try:
        data = request.json
        print("Received data:", data) 
        question = data.get('question')
        if not question:
            return jsonify({"error": "No question provided"}), 400
        result = query_gemini_api(question)
        print("Result:", result)
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Serve frontend files
FRONTEND_DIR = os.path.join(os.path.dirname(__file__), '../frontend')

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_frontend(path):
    full_path = os.path.join(FRONTEND_DIR, path)
    if path and os.path.exists(full_path):
        return send_from_directory(FRONTEND_DIR, path)
    return send_from_directory(FRONTEND_DIR, 'index.html')

# Run the Flask app
if __name__ == '__main__':
    app.run(port=5000, debug=True)





