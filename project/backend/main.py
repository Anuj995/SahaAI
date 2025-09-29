from fastapi import FastAPI, File, UploadFile
from sentence_transformers import SentenceTransformer, util
import torch
import pandas as pd
from datetime import datetime
import whisper
from gtts import gTTS
import os
import tempfile

app = FastAPI()

# Load models
stt_model = whisper.load_model("small")  # multilingual speech-to-text
embedding_model = SentenceTransformer('all-MiniLM-L6-v2')

# Example dataset: replace with your full dataset
dataset_texts = [
    "Mobile phone loss/theft SOP...",
    "Cyber fraud SOP...",
    "House break-in SOP..."
    # Add all SOP entries
]
dataset_embeddings = embedding_model.encode(dataset_texts, convert_to_tensor=True)
dataset_responses = dataset_texts  # For now, response same as dataset

# Excel log
EXCEL_FILE = "investigation_log.xlsx"
try:
    pd.read_excel(EXCEL_FILE)
except FileNotFoundError:
    df = pd.DataFrame(columns=[
        "Timestamp", "User Query", "Language",
        "Step 1: Collected Info", "Step 2: Legal References",
        "Step 3: Recommended Actions", "Step 4: Conclusion", "Notes"
    ])
    df.to_excel(EXCEL_FILE, index=False)


def transcribe_audio(file_path):
    """STT: Convert audio to text and detect language"""
    result = stt_model.transcribe(file_path)
    return result['text'], result['language']  # language codes like 'en', 'hi', 'mr'


def generate_response(user_text):
    """Semantic search to find best SOP / dataset response"""
    query_embedding = embedding_model.encode(user_text, convert_to_tensor=True)
    cos_scores = util.cos_sim(query_embedding, dataset_embeddings)
    top_idx = torch.argmax(cos_scores)
    return dataset_responses[top_idx]


def speak_text(text, lang_code):
    """TTS: Convert text response to speech"""
    tts = gTTS(text=text, lang=lang_code)
    temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=".mp3")
    tts.save(temp_file.name)
    os.system(f"start {temp_file.name}")  # Windows; use 'afplay' on Mac, 'mpg123' on Linux
    return temp_file.name


@app.post("/ask")
async def ask(file: UploadFile = File(...)):
    # Save uploaded file temporarily
    with tempfile.NamedTemporaryFile(delete=False, suffix=".mp3") as temp_audio:
        content = await file.read()
        temp_audio.write(content)
        temp_audio_path = temp_audio.name

    # 1️⃣ Transcribe audio
    user_text, lang = transcribe_audio(temp_audio_path)

    # 2️⃣ Generate chatbot response (stepwise)
    response_text = generate_response(user_text)
    steps = {
        "Step 1: Collected Info": "Collected info from user query.",
        "Step 2: Legal References": "Applied relevant BNSS/sections.",
        "Step 3: Recommended Actions": "File FIR, contact appropriate cell, etc.",
        "Step 4: Conclusion": response_text,
        "Notes": "Automated investigation record"
    }

    # 3️⃣ Log inquiry to Excel
    log_df = pd.read_excel(EXCEL_FILE)
    log_df = pd.concat([log_df, pd.DataFrame([{
        "Timestamp": datetime.now(),
        "User Query": user_text,
        "Language": lang,
        **steps
    }])], ignore_index=True)
    log_df.to_excel(EXCEL_FILE, index=False)

    # 4️⃣ Convert response to speech
    tts_file_path = speak_text(
        f"Step 1: {steps['Step 1: Collected Info']}. "
        f"Step 2: {steps['Step 2: Legal References']}. "
        f"Step 3: {steps['Step 3: Recommended Actions']}. "
        f"Step 4: {steps['Step 4: Conclusion']}.", 
        lang_code=lang
    )

    return {
        "text_response": response_text,
        "language_detected": lang,
        "tts_file": tts_file_path
    }


@app.get("/")
def root():
    return {"message": "SahAI backend with voice support is running!"}
