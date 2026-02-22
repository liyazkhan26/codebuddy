import google.generativeai as genai
from google.api_core.exceptions import ResourceExhausted
# Configure API key
genai.configure(api_key="AIzaSyDBqQ7N3FIhx8DTFOrLPYenU3lKDzcY2Ew")

# Use correct model from your list
model = genai.GenerativeModel("models/gemini-2.5-flash")

def ask_llm(prompt):
    try:
        response = model.generate_content(prompt)
        return response.text
    except ResourceExhausted:
        return "⚠️ Daily CodeBuddy limit reached. Try again tomorrow."