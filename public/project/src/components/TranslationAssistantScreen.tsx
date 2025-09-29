// @ts-nocheck

import React, { useState } from "react";

const TranslationAssistant: React.FC = () => {
  const [text, setText] = useState("");
  const [translated, setTranslated] = useState("");
  const [sourceLang, setSourceLang] = useState("en");
  const [targetLang, setTargetLang] = useState("hi");

  // ⚡ Replace this with your MyMemory registered email
  const myEmail = "anujkpandey90@gmail.com";

  const handleTranslate = async () => {
    if (!text) return;

    try {
      const res = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
          text
        )}&langpair=${sourceLang}|${targetLang}&de=${myEmail}`
      );
      const data = await res.json();
      setTranslated(data.responseData.translatedText);
    } catch (err) {
      console.error("Translation Error:", err);
      setTranslated("❌ Failed to fetch translation");
    }
  };

  return (
    <div style={{ padding: "20px", fontFamily: "Arial, sans-serif" }}>
      <h2>🌍 Translation Assistant</h2>

      <div style={{ marginBottom: "10px" }}>
        <label>From: </label>
        <select
          value={sourceLang}
          onChange={(e) => setSourceLang(e.target.value)}
        >
          <option value="en">English</option>
          <option value="hi">Hindi</option>
          <option value="mr">Marathi</option>
          <option value="kok">Konkani</option>
          <option value="kn">Kannada</option>
          <option value="ru">Russian</option>
          <option value="fr">French</option>
          <option value="es">Spanish</option>
        </select>

        <label style={{ marginLeft: "10px" }}>To: </label>
        <select
          value={targetLang}
          onChange={(e) => setTargetLang(e.target.value)}
        >
          <option value="en">English</option>
          <option value="hi">Hindi</option>
          <option value="mr">Marathi</option>
          <option value="kok">Konkani</option>
          <option value="kn">Kannada</option>
          <option value="ru">Russian</option>
          <option value="fr">French</option>
          <option value="es">Spanish</option>
        </select>
      </div>

      <textarea
        rows={4}
        cols={50}
        placeholder="Enter text..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        style={{ display: "block", marginBottom: "10px" }}
      />

      <button onClick={handleTranslate}>Translate</button>

      <h3>Translated Text</h3>
      <textarea
        rows={4}
        cols={50}
        readOnly
        value={translated}
        style={{ display: "block", marginTop: "10px" }}
      />
    </div>
  );
};

export default TranslationAssistant;
