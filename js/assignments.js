
import { getAssignments, saveAssignments } from "./storage.js";

const STATUS_LABELS = {
  pending: "Pending",
  "in-progress": "In Progress",
  completed: "Completed"
};

const PRIORITY_LABELS = {
  low: "Low",
  medium: "Medium",
  high: "High"
};

let assignments = [];

const elements = {
  form: document.querySelector("#assignment-form"),
  id: document.querySelector("#assignment-id"),
  title: document.querySelector("#assignment-title"),
  course: document.querySelector("#assignment-course"),
  dueDate: document.querySelector("#assignment-due-date"),
  priority: document.querySelector("#assignment-priority"),
  description: document.querySelector("#assignment-description"),
  saveButton: document.querySelector("#save-assignment"),
  cancelButton: document.querySelector("#cancel-edit"),
  formStatus: document.querySelector("#assignment-form-status"),
  list: document.querySelector("#assignment-list"),
  empty: document.querySelector("#assignment-empty"),
  filter: document.querySelector("#assignment-filter"),
  search: document.querySelector("#assignment-search"),
  total: document.querySelector("#total-assignments"),
  pending: document.querySelector("#pending-assignments"),
  inProgress: document.querySelector("#progress-assignments"),
  completed: document.querySelector("#completed-assignments"),
  recent: document.querySelector("#recent-assignments"),
  recentEmpty: document.querySelector("#recent-empty"),
  completionPercentage: document.querySelector("#completion-percentage"),
  completionTrack: document.querySelector("#completion-track"),
  completionBar: document.querySelector("#completion-bar")
};

/**
 * Creates a DOM element and safely assigns its text.
 */
function createElement(tag, className, text = "") {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  element.textContent = text;

  return element;
}

/**
 * Formats a date for display.
 */
function formatDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return dateString;
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(date);
}

/**
 * Saves the current assignment list.
 */
function persistAssignments() {
  const saved = saveAssignments(assignments);

  if (!saved) {
    elements.formStatus.textContent =
      "Unable to save assignments. Please check browser storage.";
  }

  return saved;
}

/**
 * Creates a new assignment identifier.
 */
function createAssignmentId() {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Creates a badge for assignment status or priority.
 */
function createBadge(label, className) {
  return createElement("span", className, label);
}

/**
 * Creates an assignment card.
 */
function createAssignmentCard(assignment) {
  const card = createElement("article", "assignment-card");
  const main = createElement("div", "assignment-main");
  const heading = createElement("h3", "", assignment.title);
  const description = createElement(
    "p",
    "",
    assignment.description || "No description provided."
  );

  const badges = createElement("div", "assignment-badges");

  badges.append(
    createBadge(
      STATUS_LABELS[assignment.status],
      `status-badge status-${assignment.status}`
    ),
    createBadge(
      PRIORITY_LABELS[assignment.priority],
      `priority-badge priority-${assignment.priority}`
    )
  );

  const meta = createElement("div", "assignment-meta");

  meta.append(
    createElement("span", "", `Course: ${assignment.course}`),
    createElement("span", "", `Due: ${formatDate(assignment.dueDate)}`)
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dueDate = new Date(`${assignment.dueDate}T00:00:00`);

  if (
    assignment.status !== "completed" &&
    dueDate < today
  ) {
    card.classList.add("overdue");
    meta.append(createElement("span", "overdue-label", "Overdue"));
  }

  main.append(heading, description, badges, meta);

  const actions = createElement("div", "assignment-actions");

  const statusSelect = document.createElement("select");
  statusSelect.setAttribute("aria-label", `Change status of ${assignment.title}`);
  statusSelect.dataset.action = "status";
  statusSelect.dataset.id = assignment.id;

  Object.entries(STATUS_LABELS).forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    option.selected = assignment.status === value;
    statusSelect.append(option);
  });

  const editButton = createElement("button", "", "Edit");
  editButton.type = "button";
  editButton.dataset.action = "edit";
  editButton.dataset.id = assignment.id;

  const deleteButton = createElement("button", "", "Delete");
  deleteButton.type = "button";
  deleteButton.dataset.action = "delete";
  deleteButton.dataset.id = assignment.id;

  actions.append(statusSelect, editButton, deleteButton);
  card.append(main, actions);

  return card;
}

/**
 * Displays assignments according to the selected filters.
 */
function renderAssignments() {
  const filterValue = elements.filter.value;
  const searchValue = elements.search.value.trim().toLowerCase();

  const filteredAssignments = assignments.filter((assignment) => {
    const matchesStatus =
      filterValue === "all" || assignment.status === filterValue;

    const searchableText =
      `${assignment.title} ${assignment.course} ${assignment.description}`
        .toLowerCase();

    return matchesStatus && searchableText.includes(searchValue);
  });

  elements.list
    .querySelectorAll(".assignment-card")
    .forEach((card) => card.remove());

  elements.empty.hidden = filteredAssignments.length > 0;

  filteredAssignments.forEach((assignment) => {
    elements.list.append(createAssignmentCard(assignment));
  });
}

/**
 * Updates dashboard statistics.
 */
function updateDashboard() {
  const total = assignments.length;
  const pending = assignments.filter(
    (assignment) => assignment.status === "pending"
  ).length;

  const inProgress = assignments.filter(
    (assignment) => assignment.status === "in-progress"
  ).length;

  const completed = assignments.filter(
    (assignment) => assignment.status === "completed"
  ).length;

  const percentage = total === 0
    ? 0
    : Math.round((completed / total) * 100);

  elements.total.textContent = total;
  elements.pending.textContent = pending;
  elements.inProgress.textContent = inProgress;
  elements.completed.textContent = completed;

  elements.completionPercentage.textContent = `${percentage}%`;
  elements.completionBar.style.width = `${percentage}%`;
  elements.completionTrack.setAttribute("aria-valuenow", percentage);

  renderRecentAssignments();
}

/**
 * Displays the five most recently created assignments.
 */
function renderRecentAssignments() {
  const recentAssignments = [...assignments]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  elements.recent
    .querySelectorAll(".recent-assignment")
    .forEach((item) => item.remove());

  elements.recentEmpty.hidden = recentAssignments.length > 0;

  recentAssignments.forEach((assignment) => {
    const item = createElement("div", "recent-assignment");

    item.append(
      createElement("strong", "", assignment.title),
      createElement("span", "", assignment.course),
      createElement(
        "span",
        "",
        STATUS_LABELS[assignment.status]
      )
    );

    elements.recent.append(item);
  });
}

/**
 * Refreshes all assignment-related interface elements.
 */
function refreshInterface() {
  renderAssignments();
  updateDashboard();
}

/**
 * Resets the assignment form.
 */
function resetForm() {
  elements.form.reset();
  elements.id.value = "";
  elements.saveButton.textContent = "Save Assignment";
  elements.cancelButton.hidden = true;
  elements.formStatus.textContent = "";
}

/**
 * Handles assignment creation and editing.
 */
function handleFormSubmit(event) {
  event.preventDefault();

  const title = elements.title.value.trim();
  const course = elements.course.value.trim();
  const dueDate = elements.dueDate.value;
  const priority = elements.priority.value;
  const description = elements.description.value.trim();

  if (!title || !course || !dueDate) {
    elements.formStatus.textContent =
      "Please complete the required fields.";
    return;
  }

  const date = new Date(`${dueDate}T00:00:00`);

  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== Number(dueDate.slice(0, 4)) ||
    date.getMonth() + 1 !== Number(dueDate.slice(5, 7)) ||
    date.getDate() !== Number(dueDate.slice(8, 10))
  ) {
    elements.formStatus.textContent = "Please enter a valid due date.";
    return;
  }

  const existingId = elements.id.value;
  const existingAssignment = assignments.find(
    (assignment) => assignment.id === existingId
  );

  if (existingId && !existingAssignment) {
    elements.formStatus.textContent =
      "The assignment could not be found. Please refresh the page.";
    return;
  }

  const assignment = {
    id: existingId || createAssignmentId(),
    title,
    course,
    dueDate,
    priority,
    description,
    status: existingAssignment?.status || "pending",
    createdAt: existingAssignment?.createdAt || new Date().toISOString()
  };

  const previousAssignments = [...assignments];

  if (existingAssignment) {
    assignments = assignments.map((item) =>
      item.id === existingId ? assignment : item
    );
  } else {
    assignments.push(assignment);
  }

  if (!persistAssignments()) {
    assignments = previousAssignments;
    return;
  }

  elements.formStatus.textContent = existingId
    ? "Assignment updated successfully."
    : "Assignment created successfully.";

  resetForm();
  refreshInterface();
}

/**
 * Loads an assignment into the form for editing.
 */
function editAssignment(id) {
  const assignment = assignments.find((item) => item.id === id);

  if (!assignment) {
    return;
  }

  elements.id.value = assignment.id;
  elements.title.value = assignment.title;
  elements.course.value = assignment.course;
  elements.dueDate.value = assignment.dueDate;
  elements.priority.value = assignment.priority;
  elements.description.value = assignment.description;

  elements.saveButton.textContent = "Update Assignment";
  elements.cancelButton.hidden = false;
  elements.formStatus.textContent = "Editing assignment.";

  elements.form.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });

  elements.title.focus();
}

/**
 * Deletes an assignment.
 */
function deleteAssignment(id) {
  const assignment = assignments.find((item) => item.id === id);

  if (!assignment) {
    return;
  }

  const confirmed = window.confirm(
    `Are you sure you want to delete "${assignment.title}"?`
  );

  if (!confirmed) {
    return;
  }

  const previousAssignments = [...assignments];

  assignments = assignments.filter((item) => item.id !== id);

  if (!persistAssignments()) {
    assignments = previousAssignments;
    return;
  }

  if (elements.id.value === id) {
    resetForm();
  }

  refreshInterface();
}

/**
 * Updates an assignment's status.
 */
function updateAssignmentStatus(id, status) {
  const previousAssignments = [...assignments];

  assignments = assignments.map((assignment) =>
    assignment.id === id
      ? { ...assignment, status }
      : assignment
  );

  if (!persistAssignments()) {
    assignments = previousAssignments;
  }

  refreshInterface();
}

/**
 * Handles assignment list actions through event delegation.
 */
function handleListAction(event) {
  const target = event.target.closest("[data-action]");

  if (!target || !elements.list.contains(target)) {
    return;
  }

  const { action, id } = target.dataset;

  if (action === "edit") {
    editAssignment(id);
  }

  if (action === "delete") {
    deleteAssignment(id);
  }

  if (action === "status") {
    updateAssignmentStatus(id, target.value);
  }
}

/**
 * Initializes the assignment management module.
 */
export function initAssignments() {
  const requiredElements = [
    elements.form,
    elements.id,
    elements.title,
    elements.course,
    elements.dueDate,
    elements.priority,
    elements.description,
    elements.saveButton,
    elements.cancelButton,
    elements.formStatus,
    elements.list,
    elements.empty,
    elements.filter,
    elements.search,
    elements.total,
    elements.pending,
    elements.inProgress,
    elements.completed,
    elements.recent,
    elements.recentEmpty,
    elements.completionPercentage,
    elements.completionTrack,
    elements.completionBar
  ];

  if (requiredElements.some((element) => !element)) {
    console.error(
      "Assignment module could not initialize: required HTML elements are missing."
    );
    return;
  }

  assignments = getAssignments();

  elements.form.addEventListener("submit", handleFormSubmit);
  elements.cancelButton.addEventListener("click", resetForm);
  elements.filter.addEventListener("change", renderAssignments);
  elements.search.addEventListener("input", renderAssignments);
  elements.list.addEventListener("click", handleListAction);
  elements.list.addEventListener("change", handleListAction);

  refreshInterface();
}
