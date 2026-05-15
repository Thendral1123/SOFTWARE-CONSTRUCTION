const QUIZ_STORAGE_KEY = "quizAppQuizzes";
const RESULTS_STORAGE_KEY = "quizAppResults";
const USER_STORAGE_KEY = "quizAppUser";
const TEACHERS_STORAGE_KEY = "quizAppTeachers";
const STUDENTS_STORAGE_KEY = "quizAppStudents";
const TEACHER_SETTINGS_KEY = "quizAppTeacherSettings";

const defaultQuizzes = [
    {
        id: "math",
        title: "Basic Math Quiz",
        description: "A short quiz to test your math skills.",
        questions: [
            {
                text: "What is 8 + 5?",
                options: ["11", "12", "13", "14"],
                answer: "13"
            },
            {
                text: "What is 7 x 6?",
                options: ["42", "36", "48", "52"],
                answer: "42"
            },
            {
                text: "What is 18 ÷ 3?",
                options: ["4", "5", "6", "7"],
                answer: "6"
            }
        ]
    },
    {
        id: "gk",
        title: "General Knowledge Quiz",
        description: "A quick quiz to test your general knowledge.",
        questions: [
            {
                text: "What planet is known as the Red Planet?",
                options: ["Earth", "Mars", "Jupiter", "Venus"],
                answer: "Mars"
            },
            {
                text: "Which ocean is the largest?",
                options: ["Indian", "Pacific", "Atlantic", "Arctic"],
                answer: "Pacific"
            },
            {
                text: "How many continents are there?",
                options: ["5", "6", "7", "8"],
                answer: "7"
            }
        ]
    }
];

let currentQuiz = null;

function safeParse(value, fallback) {
    try {
        return JSON.parse(value) || fallback;
    } catch (error) {
        return fallback;
    }
}

function loadQuizzes() {
    const stored = safeParse(localStorage.getItem(QUIZ_STORAGE_KEY), null);
    return stored && stored.length ? stored : defaultQuizzes.slice();
}

function saveQuizzes(quizzes) {
    localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(quizzes));
}

function loadResults() {
    return safeParse(localStorage.getItem(RESULTS_STORAGE_KEY), []);
}

function saveResults(results) {
    localStorage.setItem(RESULTS_STORAGE_KEY, JSON.stringify(results));
}

function saveUser(user) {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

function getUser() {
    return safeParse(localStorage.getItem(USER_STORAGE_KEY), null);
}

function login() {
    const email = document.getElementById("email").value.trim();
    const role = document.getElementById("role").value;

    if (!email) {
        alert("Please enter your email.");
        return;
    }

    if (!role) {
        alert("Please select a role.");
        return;
    }

    saveUser({ email, role });

    if (role === "admin") {
        window.location.href = "admin-dashboard.html";
    } else if (role === "teacher") {
        window.location.href = "teacher-dashboard.html";
    } else if (role === "student") {
        window.location.href = "student-dashboard.html";
    }
}

function getQuizById(id) {
    return loadQuizzes().find((quiz) => quiz.id === id);
}

function populateQuizOptions() {
    const quizSelect = document.getElementById("quiz-select");
    if (!quizSelect) return;

    const quizzes = loadQuizzes();
    quizSelect.innerHTML = "<option value=''>Select a quiz</option>";

    quizzes.forEach((quiz) => {
        const option = document.createElement("option");
        option.value = quiz.id;
        option.textContent = quiz.title;
        quizSelect.appendChild(option);
    });
}

function startQuiz() {
    const selectedQuizId = document.getElementById("quiz-select").value;
    currentQuiz = getQuizById(selectedQuizId);

    if (!currentQuiz) {
        alert("Please choose a quiz first.");
        return;
    }

    const quizForm = document.getElementById("quiz-form");
    const resultContainer = document.getElementById("result-container");
    resultContainer.style.display = "none";

    let html = `<div class='quiz-card'><h2>${currentQuiz.title}</h2><p>${currentQuiz.description}</p>`;
    currentQuiz.questions.forEach((question, index) => {
        html += `<div class='question-card'>`;
        html += `<p><strong>Question ${index + 1}:</strong> ${question.text}</p>`;
        question.options.forEach((option) => {
            html += `
                <label>
                    <input type='radio' name='question-${index}' value='${option}'> ${option}
                </label>`;
        });
        html += `</div>`;
    });
    html += `<button onclick='submitQuiz()'>Submit Quiz</button></div>`;
    quizForm.innerHTML = html;
}

function submitQuiz() {
    if (!currentQuiz) {
        alert("No quiz is currently active.");
        return;
    }

    let score = 0;
    currentQuiz.questions.forEach((question, index) => {
        const selected = document.querySelector(`input[name='question-${index}']:checked`);
        if (selected && selected.value === question.answer) {
            score += 1;
        }
    });

    const total = currentQuiz.questions.length;
    const resultContainer = document.getElementById("result-container");
    const quizForm = document.getElementById("quiz-form");
    quizForm.innerHTML = "";
    resultContainer.style.display = "block";
    resultContainer.innerHTML = `
        <div class='result-card'>
            <h2>Quiz Completed</h2>
            <p>You scored <strong>${score}</strong> out of <strong>${total}</strong>.</p>
            <p>${score === total ? "Excellent work!" : score >= total / 2 ? "Good job!" : "Keep practicing."}</p>
        </div>
    `;

    const user = getUser() || { email: "Guest" };
    const results = loadResults();
    results.unshift({
        studentEmail: user.email,
        quizId: currentQuiz.id,
        quizTitle: currentQuiz.title,
        score,
        total,
        timestamp: new Date().toISOString()
    });
    saveResults(results);
}

function renderStudentResults() {
    const root = document.getElementById("student-results");
    if (!root) return;

    const user = getUser();
    const results = loadResults();
    const filtered = user ? results.filter((item) => item.studentEmail === user.email) : results;

    if (!filtered.length) {
        root.innerHTML = "<p>No quiz attempts found yet.</p>";
        return;
    }

    root.innerHTML = filtered
        .map(
            (item) => `
            <div class='result-card'>
                <h3>${item.quizTitle}</h3>
                <p><strong>Score:</strong> ${item.score} / ${item.total}</p>
                <p><strong>Date:</strong> ${formatDate(item.timestamp)}</p>
            </div>`
        )
        .join("");
}

function renderTeacherResults() {
    const root = document.getElementById("teacher-results");
    if (!root) return;

    const results = loadResults();
    if (!results.length) {
        root.innerHTML = "<p>No student results available yet.</p>";
        return;
    }

    root.innerHTML = results
        .map(
            (item) => `
            <div class='result-card'>
                <h3>${item.quizTitle}</h3>
                <p><strong>Student:</strong> ${item.studentEmail}</p>
                <p><strong>Score:</strong> ${item.score} / ${item.total}</p>
                <p><strong>Date:</strong> ${formatDate(item.timestamp)}</p>
            </div>`
        )
        .join("");
}

function addQuestionField() {
    const list = document.getElementById("question-list");
    if (!list) return;

    const questionIndex = list.children.length + 1;
    const card = document.createElement("div");
    card.className = "question-card";
    card.innerHTML = `
        <h3>Question ${questionIndex}</h3>
        <input type='text' class='question-text' placeholder='Question text'>
        <input type='text' class='option-text' placeholder='Option 1'>
        <input type='text' class='option-text' placeholder='Option 2'>
        <input type='text' class='option-text' placeholder='Option 3'>
        <input type='text' class='option-text' placeholder='Option 4'>
        <select class='correct-answer'>
            <option value=''>Select correct answer</option>
            <option value='0'>Option 1</option>
            <option value='1'>Option 2</option>
            <option value='2'>Option 3</option>
            <option value='3'>Option 4</option>
        </select>
        <button type='button' onclick='removeQuestionField(this)'>Remove Question</button>
    `;
    list.appendChild(card);
}

function removeQuestionField(button) {
    const card = button.closest(".question-card");
    if (card) {
        card.remove();
        const cards = document.querySelectorAll("#question-list .question-card");
        cards.forEach((node, index) => {
            const heading = node.querySelector("h3");
            if (heading) {
                heading.textContent = `Question ${index + 1}`;
            }
        });
    }
}

function saveNewQuiz() {
    const title = document.getElementById("quiz-title").value.trim();
    const description = document.getElementById("quiz-description").value.trim();
    const questionCards = Array.from(document.querySelectorAll("#question-list .question-card"));

    if (!title || !description) {
        alert("Please enter a title and description for the quiz.");
        return;
    }

    if (!questionCards.length) {
        alert("Please add at least one question.");
        return;
    }

    const questions = [];
    for (const card of questionCards) {
        const text = card.querySelector(".question-text").value.trim();
        const options = Array.from(card.querySelectorAll(".option-text")).map((input) => input.value.trim());
        const answerIndex = card.querySelector(".correct-answer").value;

        if (!text || options.some((option) => !option) || answerIndex === "") {
            alert("Please complete every question, all options, and choose the correct answer.");
            return;
        }

        questions.push({
            text,
            options,
            answer: options[Number(answerIndex)]
        });
    }

    const quizzes = loadQuizzes();
    const id = `quiz-${Date.now()}`;
    quizzes.push({ id, title, description, questions });
    saveQuizzes(quizzes);
    alert("Quiz saved successfully.");
    window.location.href = "teacher-manage-quizzes.html";
}

function renderQuizManager() {
    const root = document.getElementById("quiz-list");
    if (!root) return;

    const quizzes = loadQuizzes();
    if (!quizzes.length) {
        root.innerHTML = "<p>No quizzes found. Create a new quiz first.</p>";
        return;
    }

    root.innerHTML = quizzes
        .map(
            (quiz) => `
            <div class='quiz-card'>
                <h3>${quiz.title}</h3>
                <p>${quiz.description}</p>
                <p><strong>Questions:</strong> ${quiz.questions.length}</p>
                <button onclick="deleteQuiz('${quiz.id}')">Delete Quiz</button>
            </div>`
        )
        .join("");
}

function deleteQuiz(quizId) {
    if (!confirm("Delete this quiz permanently?")) {
        return;
    }
    const quizzes = loadQuizzes().filter((quiz) => quiz.id !== quizId);
    saveQuizzes(quizzes);
    renderQuizManager();
}

function formatDate(timestamp) {
    return new Date(timestamp).toLocaleString();
}

function renderCreateQuizForm() {
    const list = document.getElementById("question-list");
    if (!list) return;
    if (!list.children.length) {
        addQuestionField();
    }
}

function renderLoggedInUser() {
    const emailNode = document.getElementById("user-email");
    if (!emailNode) return;
    const user = getUser();
    emailNode.textContent = user ? `Logged in as ${user.email} (${user.role})` : "Not logged in";
}

// Teacher & Student Management Functions
function loadTeachers() {
    return safeParse(localStorage.getItem(TEACHERS_STORAGE_KEY), []);
}

function saveTeachers(teachers) {
    localStorage.setItem(TEACHERS_STORAGE_KEY, JSON.stringify(teachers));
}

function loadStudents() {
    return safeParse(localStorage.getItem(STUDENTS_STORAGE_KEY), []);
}

function saveStudents(students) {
    localStorage.setItem(STUDENTS_STORAGE_KEY, JSON.stringify(students));
}

function loadTeacherSettings(email) {
    const settings = safeParse(localStorage.getItem(TEACHER_SETTINGS_KEY), {});
    return settings[email] || { enableNotifications: false };
}

function saveTeacherSettings(email, settings) {
    const allSettings = safeParse(localStorage.getItem(TEACHER_SETTINGS_KEY), {});
    allSettings[email] = settings;
    localStorage.setItem(TEACHER_SETTINGS_KEY, JSON.stringify(allSettings));
}

function addTeacher() {
    const name = document.getElementById("teacher-name").value.trim();
    const email = document.getElementById("teacher-email").value.trim();

    if (!name || !email) {
        alert("Please enter teacher name and email.");
        return;
    }

    const teachers = loadTeachers();
    if (teachers.find((t) => t.email === email)) {
        alert("Teacher with this email already exists.");
        return;
    }

    teachers.push({ id: `teacher-${Date.now()}`, name, email });
    saveTeachers(teachers);
    document.getElementById("teacher-name").value = "";
    document.getElementById("teacher-email").value = "";
    renderTeachersList();
}

function addStudent() {
    const name = document.getElementById("student-name").value.trim();
    const email = document.getElementById("student-email").value.trim();

    if (!name || !email) {
        alert("Please enter student name and email.");
        return;
    }

    const students = loadStudents();
    if (students.find((s) => s.email === email)) {
        alert("Student with this email already exists.");
        return;
    }

    students.push({ id: `student-${Date.now()}`, name, email });
    saveStudents(students);
    document.getElementById("student-name").value = "";
    document.getElementById("student-email").value = "";
    renderStudentsList();
}

function renderTeachersList() {
    const root = document.getElementById("teachers-list");
    if (!root) return;

    const teachers = loadTeachers();
    if (!teachers.length) {
        root.innerHTML = "<p>No teachers added yet.</p>";
        return;
    }

    root.innerHTML = teachers
        .map(
            (teacher) => `
            <div class='quiz-card'>
                <h3>${teacher.name}</h3>
                <p><strong>Email:</strong> ${teacher.email}</p>
                <button onclick="deleteTeacher('${teacher.id}')">Delete</button>
            </div>`
        )
        .join("");
}

function renderStudentsList() {
    const root = document.getElementById("students-list");
    if (!root) return;

    const students = loadStudents();
    if (!students.length) {
        root.innerHTML = "<p>No students added yet.</p>";
        return;
    }

    root.innerHTML = students
        .map(
            (student) => `
            <div class='quiz-card'>
                <h3>${student.name}</h3>
                <p><strong>Email:</strong> ${student.email}</p>
                <button onclick="deleteStudent('${student.id}')">Delete</button>
            </div>`
        )
        .join("");
}

function deleteTeacher(teacherId) {
    if (!confirm("Delete this teacher?")) return;
    const teachers = loadTeachers().filter((t) => t.id !== teacherId);
    saveTeachers(teachers);
    renderTeachersList();
}

function deleteStudent(studentId) {
    if (!confirm("Delete this student?")) return;
    const students = loadStudents().filter((s) => s.id !== studentId);
    saveStudents(students);
    renderStudentsList();
}

function renderAdminAllResults() {
    const root = document.getElementById("admin-all-results");
    if (!root) return;

    const results = loadResults();
    const teachers = loadTeachers();
    const students = loadStudents();

    if (!results.length) {
        root.innerHTML = "<p>No quiz results available yet.</p>";
        return;
    }

    const stats = {
        totalAttempts: results.length,
        uniqueStudents: new Set(results.map((r) => r.studentEmail)).size,
        averageScore: (results.reduce((sum, r) => sum + r.score / r.total, 0) / results.length * 100).toFixed(2)
    };

    let html = `
        <div class='result-card'>
            <h2>Quiz Statistics</h2>
            <p><strong>Total Quiz Attempts:</strong> ${stats.totalAttempts}</p>
            <p><strong>Unique Students:</strong> ${stats.uniqueStudents}</p>
            <p><strong>Average Score:</strong> ${stats.averageScore}%</p>
        </div>
    `;

    results.forEach((item) => {
        html += `
            <div class='result-card'>
                <h3>${item.quizTitle}</h3>
                <p><strong>Student:</strong> ${item.studentEmail}</p>
                <p><strong>Score:</strong> ${item.score} / ${item.total} (${(item.score / item.total * 100).toFixed(1)}%)</p>
                <p><strong>Date:</strong> ${formatDate(item.timestamp)}</p>
            </div>`;
    });

    root.innerHTML = html;
}

function renderTeacherProfile() {
    const emailDisplay = document.getElementById("teacher-email-display");
    const quizzesCount = document.getElementById("teacher-quizzes-count");
    const studentsCount = document.getElementById("teacher-students-count");

    if (!emailDisplay) return;

    const user = getUser();
    if (emailDisplay) emailDisplay.textContent = `Email: ${user ? user.email : "Not logged in"}`;

    if (quizzesCount) {
        const quizzes = loadQuizzes();
        quizzesCount.textContent = `Created Quizzes: ${quizzes.length}`;
    }

    if (studentsCount) {
        const students = loadStudents();
        studentsCount.textContent = `Total Students: ${students.length}`;
    }
}

function saveTeacherSettingsForm() {
    const user = getUser();
    if (!user) return;

    const enableNotifications = document.getElementById("enable-notifications").checked;
    saveTeacherSettings(user.email, { enableNotifications });
    alert("Settings saved successfully.");
}

function loadTeacherSettingsForm() {
    const user = getUser();
    if (!user) return;

    const settings = loadTeacherSettings(user.email);
    const checkbox = document.getElementById("enable-notifications");
    if (checkbox) checkbox.checked = settings.enableNotifications;
}

window.addEventListener("DOMContentLoaded", () => {
    populateQuizOptions();
    renderStudentResults();
    renderTeacherResults();
    renderQuizManager();
    renderCreateQuizForm();
    renderLoggedInUser();
    renderTeachersList();
    renderStudentsList();
    renderAdminAllResults();
    renderTeacherProfile();
    loadTeacherSettingsForm();
});

