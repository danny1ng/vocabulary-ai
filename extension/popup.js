const API_BASE = "http://localhost:3000" // Replace with your production URL when deploying

const wordInput = document.getElementById("word")
const langSelect = document.getElementById("language")
const targetLangSelect = document.getElementById("target-language")
const translationInput = document.getElementById("translation")
const groupSelect = document.getElementById("group")
const saveBtn = document.getElementById("save-btn")
const status = document.getElementById("status")
const formContainer = document.getElementById("form-container")
const loginHint = document.getElementById("login-hint")
const openApp = document.getElementById("open-app")

// Remember the preferred translation language between popups
const TARGET_LANGUAGE_KEY = "vocab.targetLanguage"
targetLangSelect.value = localStorage.getItem(TARGET_LANGUAGE_KEY) ?? "en"
targetLangSelect.addEventListener("change", () => {
  localStorage.setItem(TARGET_LANGUAGE_KEY, targetLangSelect.value)
})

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
    status.textContent = "Cannot connect to the app"
    status.className = "error"
    return false
  }
}

// Prefill with the selected word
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

  if (!word) { status.textContent = "Enter a word"; status.className = "error"; return }

  saveBtn.disabled = true
  status.textContent = "Saving..."
  status.className = ""

  try {
    const res = await fetch(API_BASE + "/api/words", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        word,
        language,
        translations: translation ? [{ text: translation, targetLanguage: targetLangSelect.value }] : [],
        groupIds: groupId ? [groupId] : [],
      }),
    })

    if (!res.ok) throw new Error()
    status.textContent = "Word added!"
    status.className = "success"
    wordInput.value = ""
    translationInput.value = ""
    setTimeout(() => window.close(), 1200)
  } catch {
    status.textContent = "Something went wrong. Please try again."
    status.className = "error"
  } finally {
    saveBtn.disabled = false
  }
})

checkAuth()
