
const STORAGE_KEY = "futuroAcademyAssignments";

const VALID_STATUSES = ["pending", "in-progress", "completed"];
const VALID_PRIORITIES = ["low", "medium", "high"];

/**
 * Validates the structure of an assignment.
 */
function isValidAssignment(assignment) {
  return (
    assignment &&
    typeof assignment === "object" &&
    typeof assignment.id === "string" &&
    typeof assignment.title === "string" &&
    typeof assignment.course === "string" &&
    typeof assignment.dueDate === "string" &&
    VALID_PRIORITIES.includes(assignment.priority) &&
    typeof assignment.description === "string" &&
    VALID_STATUSES.includes(assignment.status) &&
    typeof assignment.createdAt === "string"
  );
}

/**
 * Retrieves valid assignments from LocalStorage.
 */
export function getAssignments() {
  try {
    const storedAssignments = localStorage.getItem(STORAGE_KEY);

    if (!storedAssignments) {
      return [];
    }

    const assignments = JSON.parse(storedAssignments);

    if (!Array.isArray(assignments)) {
      console.warn("Stored assignments data is not an array.");
      return [];
    }

    const validAssignments = assignments.filter(isValidAssignment);

    if (validAssignments.length !== assignments.length) {
      console.warn("Some invalid assignments were ignored.");
    }

    return validAssignments;
  } catch (error) {
    console.error("Error retrieving assignments:", error);
    return [];
  }
}

/**
 * Saves valid assignments to LocalStorage.
 */
export function saveAssignments(assignments) {
  if (
    !Array.isArray(assignments) ||
    !assignments.every(isValidAssignment)
  ) {
    console.error("Cannot save invalid assignments.");
    return false;
  }

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(assignments)
    );

    return true;
  } catch (error) {
    console.error("Error saving assignments:", error);
    return false;
  }
}
