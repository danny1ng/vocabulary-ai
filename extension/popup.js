const API_BASE = "http://localhost:3000" // При деплое заменить на продакшн URL

const wordInput = document.getElementById("word")
const langSelect = document.getElementById("language")
const translationInput = document.getElementById("translation")
const groupSelect = document.getElementById("group")
const saveBtn = document.getElementById("save-btn")
const status = document.getElementById("status")
const formContainer = document.getElementById("form-container")
const loginHint = document.getElementById("login-hint")
const openApp = document.getElementById("open-app")

openApp.addEventListener("click", () => {
  chrome.tabs.create({ url: API_BASE + "/login" })
})

async function checkAuth() {
  try {
    const res = await fetch(API_BASE + "/api/groups", { credentials: "include" })
    if (res.status === 401) {
      formContainer.style.display = "none"
      loginHint.style.display = "block"
      return false
    }
    const groups = await res.json()
    groups.forEach((g) => {
      const opt = document.createElement("option")
      opt.value = g.id
      opt.textContent = g.name
      groupSelect.appendChild(opt)
    })
    return true
  } catch {
    status.textContent = "Нет соединения с приложением"
    status.className = "error"
    return false
  }
}

// Подставить выделенное слово
chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
  chrome.tabs.sendMessage(tab.id, { type: "GET_SELECTION" }, (response) => {
    if (response?.text) wordInput.value = response.text.trim()
  })
})

saveBtn.addEventListener("click", async () => {
  const word = wordInput.value.trim()
  const translation = translationInput.value.trim()
  const language = langSelect.value
  const groupId = groupSelect.value

  if (!word) { status.textContent = "Введите слово"; status.className = "error"; return }

  saveBtn.disabled = true
  status.textContent = "Сохраняем..."
  status.className = ""

  try {
    const res = await fetch(API_BASE + "/api/words", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        word,
        language,
        translations: translation ? [{ text: translation, targetLanguage: "ru" }] : [],
        groupIds: groupId ? [groupId] : [],
      }),
    })

    if (!res.ok) throw new Error()
    status.textContent = "Слово добавлено!"
    status.className = "success"
    wordInput.value = ""
    translationInput.value = ""
    setTimeout(() => window.close(), 1200)
  } catch {
    status.textContent = "Ошибка. Попробуйте ещё раз."
    status.className = "error"
  } finally {
    saveBtn.disabled = false
  }
})

checkAuth()
