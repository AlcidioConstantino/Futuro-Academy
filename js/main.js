import { initAssignments } from "./assignments.js";
import { initBookSearch } from "./open-library.js";
import { initDictionarySearch } from "./dictionary.js";

/**
 * Initializes the Futuro Academy application.
 */
function initApp() {
  try {
    initAssignments();
    initBookSearch();
    initDictionarySearch();

    console.info("Futuro Academy initialized successfully.");
  } catch (error) {
    console.error("Application initialization failed:", error);
  }
}

initApp();
