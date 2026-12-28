const $ = (id) => document.getElementById(id);
const messagesEl = $("messages"), welcome = $("welcome"), promptEl = $("prompt");
let history = [], fileContext = "", lastAnswer = "", imageMode = false, webSearch = false;

async function checkStatus() {
  try {
    const r = await fetch("/api/status"), data = await r.json();
    $("statusText").textContent = data.configured ? `Bereit · ${data.model}` : "API-Schlüssel fehlt";
    document.querySelector(".status-dot").classList.toggle("ok", data.configured);
  } catch { $("statusText").textContent = "Server nicht erreichbar"; }
}
function addMessage(role, text, image = null) {
  welcome.hidden = true;
  const wrap = document.createElement("div");
  wrap.className = `message ${role}`;
  const avatar = document.createElement("div"); avatar.className = "avatar"; avatar.textContent = role === "user" ? "Du" : "✦";
  const bubble = document.createElement("div"); bubble.className = "bubble"; bubble.textContent = text;
  if (image) { const img = document.createElement("img"); img.src = image; img.alt = "Erstelltes Bild"; bubble.appendChild(img); }
  wrap.append(avatar, bubble); messagesEl.appendChild(wrap);
  $("conversation").scrollTop = $("conversation").scrollHeight;
  return bubble;
}
function setBusy(busy) { $("send").disabled = busy; $("send").textContent = busy ? "…" : "↑"; }
async function sendMessage(override = null) {
  const text = (override ?? promptEl.value).trim();
  if (!text && !fileContext) return;
  if (imageMode) { await generateImage(text); return; }
  const userText = text || "Bitte analysiere die hochgeladene Datei und fasse die wichtigsten Punkte zusammen.";
  addMessage("user", userText + (fileContext ? `\n📎 ${$("fileName").textContent}` : ""));
  history.push({ role: "user", content: userText });
  promptEl.value = ""; promptEl.style.height = "auto";
  const context = fileContext; fileContext = ""; $("fileChip").hidden = true;
  const bubble = addMessage("assistant", "Denke nach …"); bubble.classList.add("typing");
  setBusy(true);
  try {
    const r = await fetch("/api/chat", { method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ messages: history, webSearch, fileContext: context }) });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Anfrage fehlgeschlagen");
    bubble.classList.remove("typing"); bubble.textContent = data.text;
    history.push({ role: "assistant", content: data.text }); lastAnswer = data.text;
  } catch (e) { bubble.classList.remove("typing"); bubble.textContent = e.message; bubble.classList.add("error"); }
  finally { setBusy(false); $("conversation").scrollTop = $("conversation").scrollHeight; }
}
async function generateImage(prompt) {
  if (!prompt.trim()) { promptEl.focus(); return; }
  addMessage("user", `Erstelle ein Bild: ${prompt}`);
  const bubble = addMessage("assistant", "Dein Bild wird erstellt …"); bubble.classList.add("typing");
  setBusy(true);
  try {
    const r = await fetch("/api/image", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt})});
    const data = await r.json(); if (!r.ok) throw new Error(data.error || "Bildgenerierung fehlgeschlagen");
    bubble.classList.remove("typing"); bubble.textContent = "Hier ist dein Bild:";
    const img = document.createElement("img"); img.src = data.image; img.alt = prompt; bubble.appendChild(img);
  } catch(e) { bubble.classList.remove("typing"); bubble.textContent = e.message; bubble.classList.add("error"); }
  finally { setBusy(false); promptEl.value = ""; imageMode = false; $("imageMode").classList.remove("active"); }
}
$("send").addEventListener("click", () => sendMessage());
promptEl.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } });
promptEl.addEventListener("input", () => { promptEl.style.height = "auto"; promptEl.style.height = Math.min(promptEl.scrollHeight,160)+"px"; });
document.querySelectorAll("[data-prompt]").forEach(b => b.addEventListener("click", () => sendMessage(b.dataset.prompt)));
$("newChat").addEventListener("click", () => { history=[]; lastAnswer=""; messagesEl.innerHTML=""; welcome.hidden=false; });
$("webToggle").addEventListener("click", () => { webSearch=!webSearch; $("webToggle").classList.toggle("active",webSearch); });
$("imageMode").addEventListener("click", () => { imageMode=!imageMode; $("imageMode").classList.toggle("active",imageMode); promptEl.placeholder=imageMode?"Beschreibe das Bild, das ich erstellen soll …":"Schreibe eine Nachricht …"; promptEl.focus(); });
$("fileInput").addEventListener("change", async e => {
  const file=e.target.files[0]; if(!file)return;
  $("fileName").textContent=`Lese ${file.name} …`; $("fileChip").hidden=false;
  const form=new FormData(); form.append("file",file);
  try { const r=await fetch("/api/analyze",{method:"POST",body:form}); const data=await r.json(); if(!r.ok)throw new Error(data.error);
    fileContext=data.text; $("fileName").textContent=file.name+(data.truncated?" (gekürzt)":"");
    promptEl.placeholder="Stelle eine Frage zu deiner Datei …"; promptEl.focus();
  } catch(err) { $("fileName").textContent=err.message; fileContext=""; }
  e.target.value="";
});
$("removeFile").addEventListener("click",()=>{fileContext="";$("fileChip").hidden=true;promptEl.placeholder="Schreibe eine Nachricht …";});
$("speak").addEventListener("click",()=>{ if(!lastAnswer){alert("Noch keine Antwort zum Vorlesen vorhanden.");return;} if(!("speechSynthesis" in window)){alert("Sprachausgabe wird von diesem Browser nicht unterstützt.");return;} speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(lastAnswer);u.lang="de-DE";speechSynthesis.speak(u); });
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SpeechRecognition){const rec=new SpeechRecognition();rec.lang="de-DE";rec.interimResults=false;rec.onresult=e=>{promptEl.value=e.results[0][0].transcript;promptEl.dispatchEvent(new Event("input"));};rec.onerror=()=>{};$("mic").addEventListener("click",()=>{try{rec.start();$("mic").classList.add("active");}catch{}});rec.onend=()=>$("mic").classList.remove("active");}
else {$("mic").title="Spracheingabe wird in diesem Browser nicht unterstützt";$("mic").addEventListener("click",()=>alert("Bitte nutze Chrome oder Edge für die Spracheingabe."));}
checkStatus();