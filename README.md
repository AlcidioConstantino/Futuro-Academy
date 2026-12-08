# Futuro-Academy

## Open Library book search (WDD330 W07 assessment)

The Book Search panel sends the user's title or author query to the official Open Library Search API:

`https://openlibrary.org/search.json?q={query}&fields=title,author_name,first_publish_year,cover_i&limit=10`

The API returns JSON with a `docs` array. `js/open-library.js` uses each document's `title`, `author_name`, `first_publish_year`, and `cover_i` fields. A cover is requested from the Open Library Covers service using `https://covers.openlibrary.org/b/id/{cover_i}-M.jpg` when `cover_i` is available. Missing titles, authors, years, or covers receive readable fallbacks.

After form submission, the module asynchronously calls `fetch`, parses `data.docs`, and creates a result list item for each returned book. It builds title, author, year, and cover elements with DOM methods and `textContent` (no HTML string injection), then appends them to `#book-list`. The status region reports loading, result counts, no matches, and errors. A later search aborts the previous request.

Official API documentation: [Open Library Search API](https://openlibrary.org/dev/docs/api/search).

## Free Dictionary search (WDD330 W07 assessment)

The English Dictionary panel requests a word from the Free Dictionary API:

`https://api.dictionaryapi.dev/api/v2/entries/en/{word}`

The response is an array of entries. `js/dictionary.js` uses `word` for the entry heading; `phonetics[].text` for pronunciation; `phonetics[].audio` for an optional HTML audio control; `meanings[].partOfSpeech` to group each grammatical category; and `meanings[].definitions[].definition` plus the optional `example` for definition details. The module renders available phonetic and audio data once per entry, then renders all meaning groups and definitions beneath it.

On form submission, the module URL-encodes the search word and calls the endpoint asynchronously with `fetch`. It creates the entry, meaning, definition, example, and audio elements with DOM methods and `textContent`, then replaces the results in `#dictionary-results`. It reports loading, not-found, incomplete-response, and network/server error states. A subsequent search aborts the previous request.

Official API documentation: [Free Dictionary API](https://dictionaryapi.dev/).

## Run locally

On Windows PowerShell, run:

```powershell
npm.cmd start
```

This starts the app at `http://127.0.0.1:4173` and opens it in Google Chrome. The server always uses port `4173`; if that port is occupied, it reports the conflict and exits without choosing another port. Keep using this exact address so the browser reads the existing `futuroAcademyAssignments` data.
