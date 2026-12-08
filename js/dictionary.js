const API_ENDPOINT = "https://api.dictionaryapi.dev/api/v2/entries/en";

const elements = {
  form: document.querySelector("#dictionary-search-form"),
  input: document.querySelector("#dictionary-search"),
  status: document.querySelector("#dictionary-search-status"),
  results: document.querySelector("#dictionary-results"),
  empty: document.querySelector("#dictionary-empty")
};

let activeRequest;

function createElement(tag, className, text = "") {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  return element;
}

function getAudioUrl(phonetics) {
  if (!Array.isArray(phonetics)) return "";
  const phoneticWithAudio = phonetics.find(
    (phonetic) => typeof phonetic?.audio === "string" && phonetic.audio.trim()
  );
  return phoneticWithAudio?.audio || "";
}

function renderMeaning(meaning) {
  const section = createElement("section", "dictionary-meaning");
  const partOfSpeech = typeof meaning.partOfSpeech === "string" && meaning.partOfSpeech.trim()
    ? meaning.partOfSpeech.trim()
    : "Part of speech unavailable";
  section.append(createElement("h3", "dictionary-part-of-speech", partOfSpeech));

  const definitions = Array.isArray(meaning.definitions)
    ? meaning.definitions.filter((definition) => typeof definition?.definition === "string" && definition.definition.trim())
    : [];

  if (!definitions.length) {
    section.append(createElement("p", "dictionary-missing", "No definition is available for this meaning."));
    return section;
  }

  const list = document.createElement("ol");
  list.className = "dictionary-definition-list";
  definitions.forEach((definition) => {
    const item = document.createElement("li");
    item.append(createElement("p", "dictionary-definition", definition.definition.trim()));
    if (typeof definition.example === "string" && definition.example.trim()) {
      item.append(createElement("p", "dictionary-example", `Example: “${definition.example.trim()}”`));
    }
    list.append(item);
  });
  section.append(list);
  return section;
}

function renderEntry(entry) {
  const article = createElement("article", "dictionary-entry");
  const word = typeof entry.word === "string" && entry.word.trim()
    ? entry.word.trim()
    : elements.input.value.trim();
  const headingRow = createElement("div", "dictionary-entry-heading");
  headingRow.append(createElement("h3", "dictionary-word", word));

  const phoneticText = Array.isArray(entry.phonetics)
    ? entry.phonetics.find((phonetic) => typeof phonetic?.text === "string" && phonetic.text.trim())?.text.trim()
    : "";
  if (phoneticText) headingRow.append(createElement("p", "dictionary-phonetic", phoneticText));

  const audioUrl = getAudioUrl(entry.phonetics);
  if (audioUrl) {
    const audio = document.createElement("audio");
    audio.className = "dictionary-audio";
    audio.controls = true;
    audio.preload = "none";
    audio.src = audioUrl;
    audio.setAttribute("aria-label", `Pronunciation of ${word}`);
    headingRow.append(audio);
  }
  article.append(headingRow);

  const meanings = Array.isArray(entry.meanings)
    ? entry.meanings.filter((meaning) => meaning && typeof meaning === "object")
    : [];
  if (meanings.length) {
    meanings.forEach((meaning) => article.append(renderMeaning(meaning)));
  } else {
    article.append(createElement("p", "dictionary-missing", "Definitions are unavailable for this entry."));
  }

  return article;
}

function showState(message, className = "empty-state") {
  elements.results.replaceChildren(createElement("p", className, message));
}

async function searchWord(event) {
  event.preventDefault();
  const word = elements.input.value.trim();
  if (!word) {
    elements.status.textContent = "Enter an English word to search.";
    elements.input.focus();
    return;
  }

  activeRequest?.abort();
  activeRequest = new AbortController();
  elements.status.textContent = `Searching for “${word}”…`;
  showState("Loading dictionary entry…", "empty-state dictionary-loading");

  try {
    const url = `${API_ENDPOINT}/${encodeURIComponent(word)}`;
    const response = await fetch(url, { signal: activeRequest.signal });

    if (response.status === 404) {
      elements.status.textContent = `No dictionary entry found for “${word}”.`;
      showState("No matching English word was found.");
      return;
    }
    if (!response.ok) throw new Error(`Dictionary API returned HTTP ${response.status}.`);

    const entries = await response.json();
    if (!Array.isArray(entries) || entries.length === 0) {
      elements.status.textContent = `No dictionary data found for “${word}”.`;
      showState("No dictionary entry was returned.");
      return;
    }

    const validEntries = entries.filter((entry) => entry && typeof entry === "object");
    if (!validEntries.length) {
      elements.status.textContent = `Dictionary data for “${word}” was incomplete.`;
      showState("The API returned no usable dictionary entry.");
      return;
    }

    elements.results.replaceChildren(...validEntries.map(renderEntry));
    const meaningCount = validEntries.reduce(
      (count, entry) => count + (Array.isArray(entry.meanings) ? entry.meanings.length : 0),
      0
    );
    elements.status.textContent = `Showing ${meaningCount} meaning${meaningCount === 1 ? "" : "s"} for “${word}”.`;
  } catch (error) {
    if (error.name === "AbortError") return;
    console.error("Dictionary search failed:", error);
    elements.status.textContent = "Dictionary search failed. Check your connection and try again.";
    showState("We could not load this dictionary entry. Please try again.");
  }
}

export function initDictionarySearch() {
  if (!elements.form || !elements.input || !elements.status || !elements.results || !elements.empty) {
    console.error("Dictionary search could not initialize: required HTML elements are missing.");
    return;
  }
  elements.form.addEventListener("submit", searchWord);
}
