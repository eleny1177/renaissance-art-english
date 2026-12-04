const workNav = document.querySelector("#works");
const lessonPanel = document.querySelector("#lesson");
const matchPanel = document.querySelector("#match");
const quizPanel = document.querySelector("#questions");
let currentLesson;
let selectedWord;
let matchOrder;
let matchedWords;
let quizIndex;
let quizScore;

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function vocabulary(lesson) {
  return [...lesson.passage.matchAll(/\[([^\]]+)\]/g)].map(match => match[1]);
}

function wordButton(word, className = "") {
  return `<button type="button" class="${className}" lang="en" data-word="${word}"
    aria-pressed="false" aria-controls="word-card">${word}</button>`;
}

workNav.innerHTML = lessons.map(lesson => `
  <button class="work-link" type="button" lang="en" data-id="${lesson.id}" aria-controls="lesson">
    <img src="./${lesson.image}.webp" alt="" width="39" height="45">
    <span>${lesson.title}</span>
  </button>`).join("");

function openLesson(lesson) {
  currentLesson = lesson;
  for (const button of workNav.querySelectorAll("button")) {
    const active = button.dataset.id === lesson.id;
    button.setAttribute("aria-current", String(active));
  }
  const commonsUrl = encodeURIComponent(lesson.commons.replaceAll(" ", "_"));
  const passage = lesson.passage.replace(/\[([^\]]+)\]/g, (_, word) => wordButton(word, "inline-word"));
  lessonPanel.innerHTML = `
    <figure class="plate">
      <img class="art" src="./${lesson.image}.webp" alt="${lesson.alt}">
      <figcaption>
        <span lang="en">The National Gallery, London</span> ·
        <a href="https://commons.wikimedia.org/wiki/File:${commonsUrl}" target="_blank" rel="noopener">圖像來源</a>
      </figcaption>
    </figure>
    <div class="lesson-content">
      <p class="work-id">館藏編號 ${lesson.id}</p>
      <h3 id="work-title" lang="en">${lesson.title}</h3>
      <p class="metadata">
        <span lang="en">${lesson.artist}</span>
        <span lang="en">${lesson.date} · ${lesson.medium}</span>
        <a href="https://www.nationalgallery.org.uk/paintings/${lesson.gallery}" target="_blank" rel="noopener">館方作品資料 ↗</a>
      </p>
      <p class="passage" lang="en">${passage}</p>
      <p class="hint">點選劃線單字，查看中文解釋與例句。</p>
      <div class="word-list" role="group" aria-label="本幅作品單字">${vocabulary(lesson).map(word => wordButton(word)).join("")}</div>
      <div id="word-card" role="status" aria-atomic="true"></div>
    </div>`;
  resetMatch();
  resetQuiz();
}

workNav.addEventListener("click", event => {
  const button = event.target.closest("[data-id]");
  if (button && button.dataset.id !== currentLesson.id) {
    openLesson(lessons.find(lesson => lesson.id === button.dataset.id));
  }
});

lessonPanel.addEventListener("click", event => {
  const button = event.target.closest("[data-word]");
  if (!button) return;
  const word = button.dataset.word;
  for (const option of lessonPanel.querySelectorAll("[data-word]")) {
    option.setAttribute("aria-pressed", String(option.dataset.word === word));
  }
  const [meaning, description, example, translation] = words[word];
  document.querySelector("#word-card").innerHTML = `
    <div class="word-card">
      <p><strong lang="en">${word}</strong>${meaning}</p>
      <p>${description}</p>
      <p lang="en">${example}</p>
      <p>${translation}</p>
    </div>`;
});

function resetMatch() {
  selectedWord = null;
  matchedWords = new Set();
  const english = vocabulary(currentLesson);
  matchOrder = shuffle(english);
  if (matchOrder.every((word, index) => word === english[index])) {
    matchOrder.push(matchOrder.shift());
  }
  const option = (word, language) => `
    <button type="button" class="choice" data-key="${word}" data-side="${language}"
      lang="${language}" ${language === "en" ? 'aria-pressed="false"' : ""}>
      ${language === "en" ? word : words[word][0]}
    </button>`;
  matchPanel.innerHTML = `
    <div class="exercise-header">
      <p class="exercise-title" lang="en">${currentLesson.title}</p>
      <output id="match-count" class="count">已配對 0 / ${english.length}</output>
    </div>
    <div class="match-grid">
      <div class="match-column"><h3 lang="en">English</h3>${english.map(word => option(word, "en")).join("")}</div>
      <div class="match-column"><h3>中文意思</h3>${matchOrder.map(word => option(word, "zh-Hant")).join("")}</div>
    </div>
    <div class="exercise-footer">
      <p id="match-feedback" class="feedback" role="status"></p>
      <button type="button" class="quiet" data-action="reset">重新配對</button>
    </div>`;
}

matchPanel.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || button.getAttribute("aria-disabled") === "true") return;
  if (button.dataset.action === "reset") {
    resetMatch();
    matchPanel.querySelector("[data-side='en']").focus();
    return;
  }
  const matchFeedback = document.querySelector("#match-feedback");
  const word = button.dataset.key;
  for (const option of matchPanel.querySelectorAll('[data-result="wrong"]')) {
    delete option.dataset.result;
  }
  if (button.dataset.side === "en") {
    selectedWord = selectedWord === word ? null : word;
    for (const option of matchPanel.querySelectorAll('[data-side="en"]')) {
      option.setAttribute("aria-pressed", String(option.dataset.key === selectedWord));
    }
    delete matchFeedback.dataset.result;
    matchFeedback.textContent = selectedWord ? `已選擇 ${word}，請選中文意思。` : "請選一個英文單字。";
    return;
  }
  if (!selectedWord) {
    delete matchFeedback.dataset.result;
    matchFeedback.textContent = "請先選一個英文單字。";
    return;
  }
  if (selectedWord !== word) {
    button.dataset.result = "wrong";
    matchFeedback.dataset.result = "wrong";
    matchFeedback.textContent = `「${words[word][0]}」與 ${selectedWord} 不相符，再試一次。`;
    return;
  }
  matchedWords.add(word);
  selectedWord = null;
  for (const option of matchPanel.querySelectorAll(`[data-key="${word}"]`)) {
    if (option.hasAttribute("aria-pressed")) option.setAttribute("aria-pressed", "false");
    option.setAttribute("aria-disabled", "true");
    option.dataset.result = "right";
    option.append(" ✓");
  }
  const total = matchOrder.length;
  document.querySelector("#match-count").textContent = `已配對 ${matchedWords.size} / ${total}`;
  matchFeedback.dataset.result = "right";
  const result = `配對正確！${word} 是「${words[word][0]}」。`;
  matchFeedback.textContent = matchedWords.size === total ? `${result} 已完成所有配對。` : result;
});

function resetQuiz() {
  quizIndex = 0;
  quizScore = 0;
  renderQuestion();
}

function renderQuestion() {
  const [prompt, ...answers] = currentLesson.questions[quizIndex];
  const options = shuffle(answers).map(word => `
    <button type="button" class="choice" data-answer="${word}" lang="en">${word}</button>`).join("");
  quizPanel.innerHTML = `
    <div class="exercise-header">
      <p class="exercise-title" lang="en">${currentLesson.title}</p>
      <span class="count">第 ${quizIndex + 1} / ${currentLesson.questions.length} 題</span>
    </div>
    <p id="quiz-prompt" class="quiz-prompt" tabindex="-1" lang="${/^[A-Z]/.test(prompt) ? "en" : "zh-Hant"}">${prompt}</p>
    <div class="questions-options" role="group" aria-labelledby="quiz-prompt">${options}</div>
    <div class="exercise-footer">
      <p id="quiz-feedback" class="feedback" role="status"></p>
      <button type="button" class="next" data-action="next" disabled>${quizIndex + 1 === currentLesson.questions.length ? "查看成績" : "下一題"}</button>
    </div>`;
}

quizPanel.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || button.getAttribute("aria-disabled") === "true") return;
  if (button.dataset.action === "reset") {
    resetQuiz();
    document.querySelector("#quiz-prompt").focus();
    return;
  }
  if (button.dataset.action === "next") {
    quizIndex += 1;
    if (quizIndex < currentLesson.questions.length) {
      renderQuestion();
      document.querySelector("#quiz-prompt").focus();
    } else {
      quizPanel.innerHTML = `
        <div class="exercise-header">
          <p class="exercise-title" tabindex="-1">測驗完成，答對 ${quizScore} / ${currentLesson.questions.length} 題。</p>
          <button type="button" class="quiet" data-action="reset">再測一次</button>
        </div>`;
      quizPanel.querySelector("[tabindex]").focus();
    }
    return;
  }
  const correct = currentLesson.questions[quizIndex][1];
  const isCorrect = button.dataset.answer === correct;
  if (isCorrect) quizScore += 1;
  for (const option of quizPanel.querySelectorAll("[data-answer]")) {
    option.setAttribute("aria-disabled", "true");
    if (option.dataset.answer === correct) {
      option.dataset.result = "right";
      option.append(" ✓");
    } else if (option === button) {
      option.dataset.result = "wrong";
      option.append(" ✗");
    }
  }
  const quizFeedback = document.querySelector("#quiz-feedback");
  quizFeedback.dataset.result = isCorrect ? "right" : "wrong";
  quizFeedback.textContent = `${isCorrect ? "答對了！" : "答錯了。"}正確答案是 ${correct}（${words[correct][0]}）。`;
  quizPanel.querySelector('[data-action="next"]').disabled = false;
});

openLesson(lessons[0]);
