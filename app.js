
/* ==========================================
   CATCHUP — LOCAL DATA LAYER
   Replace these 3 functions with Firebase
   Firestore functions when ready.
========================================== */

/* 1. LOAD NOTES */

function loadNotes(classCode) {
  try {
    const data = JSON.parse(
      localStorage.getItem("catchup_notes") || "{}"
    );

    return data[classCode] || [];
  } catch (error) {
    console.error("Could not load notes:", error);
    return [];
  }
}


/* 2. SAVE NOTE */

function saveNote(classCode, note) {
  try {
    const data = JSON.parse(
      localStorage.getItem("catchup_notes") || "{}"
    );

    if (!data[classCode]) {
      data[classCode] = [];
    }

    data[classCode].push(note);

    localStorage.setItem(
      "catchup_notes",
      JSON.stringify(data)
    );

    return true;
  } catch (error) {
    console.error("Could not save note:", error);
    return false;
  }
}


/* 3. CONFIRM NOTE */

function confirmNote(classCode, noteId) {
  try {
    const notes = loadNotes(classCode);

    const note = notes.find(item => item.id === noteId);

    if (!note) return false;

    const confirmedKey = "catchup_confirmed";
    const confirmed = JSON.parse(
      localStorage.getItem(confirmedKey) || "[]"
    );

    const confirmationId = `${classCode}_${noteId}`;

    if (confirmed.includes(confirmationId)) {
      return false;
    }

    note.confirmations = (note.confirmations || 0) + 1;

    const allData = JSON.parse(
      localStorage.getItem("catchup_notes") || "{}"
    );

    allData[classCode] = notes;

    localStorage.setItem(
      "catchup_notes",
      JSON.stringify(allData)
    );

    confirmed.push(confirmationId);

    localStorage.setItem(
      confirmedKey,
      JSON.stringify(confirmed)
    );

    return true;

  } catch (error) {
    console.error("Could not confirm note:", error);
    return false;
  }
}


/* ==========================================
   APPLICATION
========================================== */

const $ = id => document.getElementById(id);

const joinScreen = $("joinScreen");
const classScreen = $("classScreen");
const notesList = $("notesList");
const noteForm = $("noteForm");
const noteText = $("noteText");
const noteType = $("noteType");
const charCount = $("charCount");
const toast = $("toast");

let activeClass = localStorage.getItem("catchup_class") || "";
let nickname = localStorage.getItem("catchup_nickname") || "Classmate";
let activeFilter = "All";
let toastTimer;


/* ==========================================
   SAMPLE DATA
========================================== */

const sampleNotes = [
  {
    id: "sample_cs11_1",
    type: "Homework",
    text: "Complete Computer Science exercise 3.2. Answer questions 1–5 from the textbook. Submit your work in the next class.",
    author: "Class Representative",
    confirmations: 3,
    date: getToday()
  },
  {
    id: "sample_cs11_2",
    type: "Board Note",
    text: "Today's lesson covered the basic components of a computer system: Input Unit, CPU, Memory Unit and Output Unit. Revise their functions and differences.",
    author: "Classmate",
    confirmations: 5,
    date: getToday()
  },
  {
    id: "sample_cs11_3",
    type: "Test Tip",
    text: "Sir mentioned that questions about the characteristics of computers and the difference between hardware and software are important for the upcoming test.",
    author: "Classmate",
    confirmations: 2,
    date: getToday()
  }
];


/* ==========================================
   DATE HELPERS
========================================== */

function getToday() {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate() {
  return new Date().toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}


/* ==========================================
   INITIALIZE SAMPLE DATA
========================================== */

function initializeClass(code) {
  const existing = loadNotes(code);

  if (code === "CS11" && existing.length === 0) {
    sampleNotes.forEach(note => {
      saveNote(code, { ...note });
    });
  }
}


/* ==========================================
   CLASS MANAGEMENT
========================================== */

function joinClass(code, name) {
  activeClass = code.trim().toUpperCase();
  nickname = name.trim() || "Classmate";

  localStorage.setItem("catchup_class", activeClass);
  localStorage.setItem("catchup_nickname", nickname);

  initializeClass(activeClass);

  showClass();
}

function showClass() {
  joinScreen.classList.add("hidden");
  classScreen.classList.remove("hidden");
  $("switchClass").classList.remove("hidden");

  $("activeClass").textContent = activeClass;
  $("todayDate").textContent = formatDate();

  renderNotes();
}

function showJoin() {
  classScreen.classList.add("hidden");
  joinScreen.classList.remove("hidden");
  $("switchClass").classList.add("hidden");

  $("classCode").value = "";
  $("nickname").value = nickname === "Classmate" ? "" : nickname;
}


/* ==========================================
   TOAST NOTIFICATIONS
========================================== */

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2400);
}


/* ==========================================
   CONFIRMED STATUS
========================================== */

function isConfirmed(noteId) {
  const confirmed = JSON.parse(
    localStorage.getItem("catchup_confirmed") || "[]"
  );

  return confirmed.includes(`${activeClass}_${noteId}`);
}


/* ==========================================
   RENDER NOTES
========================================== */

function renderNotes() {
  let notes = loadNotes(activeClass);

  // Show today's notes only.
  notes = notes.filter(note => note.date === getToday());

  // Sort by highest confirmations.
  notes.sort((a, b) =>
    (b.confirmations || 0) - (a.confirmations || 0)
  );

  // Apply selected filter.
  if (activeFilter !== "All") {
    notes = notes.filter(
      note => note.type === activeFilter
    );
  }

  $("noteCount").textContent =
    `${notes.length} ${notes.length === 1 ? "note" : "notes"}`;

  notesList.innerHTML = "";

  if (notes.length === 0) {
    notesList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📚</div>
        <h3>Nothing here just yet.</h3>
        <p>No notes in this category today. Be the first to share something useful!</p>
      </div>
    `;
    return;
  }

  notes.forEach(note => {
    const card = document.createElement("article");
    card.className = "note-card";

    const top = document.createElement("div");
    top.className = "note-top";

    const tag = document.createElement("span");
    tag.className = "note-tag";
    tag.textContent = note.type;

    const time = document.createElement("span");
    time.className = "note-time";
    time.textContent = note.time || "Today";

    top.append(tag, time);

    const content = document.createElement("p");
    content.className = "note-content";
    content.textContent = note.text;

    const bottom = document.createElement("div");
    bottom.className = "note-bottom";

    const author = document.createElement("span");
    author.className = "note-author";
    author.textContent = `Posted by ${note.author}`;

    const button = document.createElement("button");

    const alreadyConfirmed = isConfirmed(note.id);

    button.className = "confirm-btn";
    if (alreadyConfirmed) button.classList.add("confirmed");

    button.textContent =
      alreadyConfirmed
        ? `✓ Confirmed · ${note.confirmations || 0}`
        : `Confirm · ${note.confirmations || 0}`;

    button.disabled = alreadyConfirmed;

    button.addEventListener("click", () => {
      const success = confirmNote(activeClass, note.id);

      if (success) {
        showToast("Thanks! Your confirmation was added.");
        renderNotes();
      } else {
        showToast("This note has already been confirmed.");
      }
    });

    bottom.append(author, button);

    card.append(top, content, bottom);
    notesList.appendChild(card);
  });
}


/* ==========================================
   FILTERS
========================================== */

document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    activeFilter = button.dataset.filter;

    renderNotes();
  });
});


/* ==========================================
   JOIN FORM
========================================== */

$("joinForm").addEventListener("submit", event => {
  event.preventDefault();

  const code = $("classCode").value.trim();
  const name = $("nickname").value.trim();

  if (!/^[a-zA-Z0-9_-]{2,15}$/.test(code)) {
    showToast("Enter a valid class code (2–15 characters).");
    return;
  }

  joinClass(code, name);
});


/* ==========================================
   SWITCH CLASS
========================================== */

$("switchClass").addEventListener("click", showJoin);


/* ==========================================
   ADD NOTE FORM
========================================== */

noteText.addEventListener("input", () => {
  charCount.textContent = `${noteText.value.length} / 200`;
});

noteForm.addEventListener("submit", event => {
  event.preventDefault();

  const text = noteText.value.trim();

  if (!text) {
    showToast("Please write something first.");
    return;
  }

  if (text.length > 200) {
    showToast("Your note must be under 200 characters.");
    return;
  }

  const note = {
    id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    type: noteType.value,
    text: text,
    author: nickname,
    confirmations: 0,
    date: getToday(),
    time: new Date().toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit"
    })
  };

  const success = saveNote(activeClass, note);

  if (!success) {
    showToast("Unable to save. Check your browser storage.");
    return;
  }

  noteForm.reset();
  charCount.textContent = "0 / 200";

  activeFilter = "All";

  document.querySelectorAll(".filter").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.filter === "All"
    );
  });

  renderNotes();

  showToast("Your note has been posted!");
});


/* ==========================================
   QUICK CHECK QUESTIONS
========================================== */

const questions = [
  {
    question: "Which component is considered the brain of a computer?",
    options: [
      "Monitor",
      "CPU",
      "Keyboard",
      "Printer"
    ],
    answer: 1,
    explanation: "Correct! The CPU processes instructions and controls computer operations."
  },
  {
    question: "Which of these is an input device?",
    options: [
      "Monitor",
      "Speaker",
      "Keyboard",
      "Projector"
    ],
    answer: 2,
    explanation: "Correct! A keyboard is used to enter data into a computer."
  },
  {
    question: "Which one is an example of software?",
    options: [
      "Mouse",
      "RAM",
      "Windows",
      "Hard Disk"
    ],
    answer: 2,
    explanation: "Correct! Windows is an operating system, which is software."
  }
];


/* ==========================================
   RENDER QUIZ
========================================== */

function renderQuiz() {
  const container = $("quizContainer");

  container.innerHTML = "";

  questions.forEach((question, index) => {
    const section = document.createElement("div");
    section.className = "question";

    const heading = document.createElement("h3");
    heading.textContent = `${index + 1}. ${question.question}`;

    const feedback = document.createElement("p");
    feedback.className = "feedback";

    section.appendChild(heading);

    question.options.forEach((option, optionIndex) => {
      const button = document.createElement("button");

      button.className = "quiz-option";
      button.textContent = option;

      button.addEventListener("click", () => {
        const correct = optionIndex === question.answer;

        section.querySelectorAll(".quiz-option").forEach((item, i) => {
          item.disabled = true;

          if (i === question.answer) {
            item.classList.add("correct");
          }
        });

        if (!correct) {
          button.classList.add("wrong");
        }

        feedback.textContent = correct
          ? "✓ " + question.explanation
          : "✕ Not quite. " + question.explanation;

        feedback.style.color = correct ? "#315d45" : "#a34339";
      });

      section.appendChild(button);
    });

    section.appendChild(feedback);
    container.appendChild(section);
  });
}


/* ==========================================
   APPLICATION START
========================================== */

renderQuiz();

if (activeClass) {
  initializeClass(activeClass);
  showClass();
} else {
  joinScreen.classList.remove("hidden");
  classScreen.classList.add("hidden");
  $("switchClass").classList.add("hidden");
}
