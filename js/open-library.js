const SEARCH_ENDPOINT = "https://openlibrary.org/search.json";
const COVER_ENDPOINT = "https://covers.openlibrary.org/b/id";
const RESULT_LIMIT = 10;

const elements = {
  form: document.querySelector("#book-search-form"),
  input: document.querySelector("#book-search"),
  status: document.querySelector("#book-search-status"),
  list: document.querySelector("#book-list"),
  empty: document.querySelector("#book-empty")
};

let activeRequest;

function createElement(tag, className, text = "") {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  return element;
}

function clearResults() {
  elements.list.replaceChildren();
}

function showMessage(message, className = "empty-state") {
  clearResults();
  elements.list.append(createElement("li", className, message));
}

function getAuthorNames(authors) {
  if (!Array.isArray(authors)) return "Author information unavailable";
  const names = authors.filter((author) => typeof author === "string" && author.trim());
  return names.length ? names.join(", ") : "Author information unavailable";
}

function createCover(coverId, title) {
  const cover = createElement("div", "book-cover-placeholder", "Cover unavailable");
  cover.setAttribute("aria-label", `No cover available for ${title}`);

  if (!Number.isInteger(coverId) || coverId <= 0) return cover;

  const image = document.createElement("img");
  image.className = "book-cover";
  image.src = `${COVER_ENDPOINT}/${encodeURIComponent(coverId)}-M.jpg`;
  image.alt = `Cover of ${title}`;
  image.loading = "lazy";
  image.addEventListener("error", () => image.replaceWith(cover), { once: true });
  return image;
}

function createBookCard(book) {
  const title = typeof book.title === "string" && book.title.trim()
    ? book.title.trim()
    : "Untitled book";
  const item = createElement("li", "book-result");
  const details = createElement("div", "book-result-details");
  const heading = createElement("h3", "book-result-title", title);
  const author = createElement("p", "book-result-author", `Author: ${getAuthorNames(book.author_name)}`);
  const year = Number.isInteger(book.first_publish_year)
    ? String(book.first_publish_year)
    : "Publication year unavailable";
  const publication = createElement("p", "book-result-year", `First published: ${year}`);

  details.append(heading, author, publication);
  item.append(createCover(book.cover_i, title), details);
  return item;
}

async function searchBooks(event) {
  event.preventDefault();
  const query = elements.input.value.trim();

  if (!query) {
    elements.input.focus();
    elements.status.textContent = "Enter a book title or author to search.";
    return;
  }

  activeRequest?.abort();
  activeRequest = new AbortController();
  const { signal } = activeRequest;
  elements.status.textContent = "Searching Open Library…";
  showMessage("Loading book results…", "empty-state book-loading");

  const url = new URL(SEARCH_ENDPOINT);
  url.search = new URLSearchParams({
    q: query,
    fields: "title,author_name,first_publish_year,cover_i",
    limit: String(RESULT_LIMIT)
  });

  try {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Open Library returned HTTP ${response.status}.`);

    const data = await response.json();
    const books = Array.isArray(data.docs) ? data.docs : [];

    if (!books.length) {
      elements.status.textContent = `No books found for “${query}”. Try another title or author.`;
      showMessage("No matching books were found.");
      return;
    }

    clearResults();
    books.forEach((book) => elements.list.append(createBookCard(book)));
    const count = Number.isInteger(data.num_found) ? data.num_found : books.length;
    elements.status.textContent = `Showing ${books.length} result${books.length === 1 ? "" : "s"} for “${query}” (${count.toLocaleString()} total matches).`;
  } catch (error) {
    if (error.name === "AbortError") return;
    console.error("Open Library search failed:", error);
    elements.status.textContent = "Book search failed. Check your connection and try again.";
    showMessage("We could not load book results. Please try again.");
  }
}

export function initBookSearch() {
  if (!elements.form || !elements.input || !elements.status || !elements.list || !elements.empty) {
    console.error("Open Library search could not initialize: required HTML elements are missing.");
    return;
  }

  elements.form.addEventListener("submit", searchBooks);
}
