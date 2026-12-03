
function formatJSON() {
  const input = document.getElementById("jsonInput").value;
  const output = document.getElementById("jsonOutput");

  try {
    const parsed = JSON.parse(input);
    output.textContent = JSON.stringify(parsed, null, 2);
  } catch (error) {
    output.textContent = "Erreur : JSON invalide.";
  }
}

const colorInput = document.getElementById("colorInput");

colorInput.addEventListener("input", () => {
  document.getElementById("colorOutput").textContent =
    colorInput.value.toUpperCase();
});

async function copyColor() {
  const color = colorInput.value;

  try {
    await navigator.clipboard.writeText(color);
    document.getElementById("colorOutput").textContent =
      color.toUpperCase() + " (copié !)";
  } catch {
    document.getElementById("colorOutput").textContent =
      "Impossible de copier. Code : " + color;
  }
}

document.getElementById("textInput").addEventListener("input", (event) => {
  const text = event.target.value;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const characters = text.length;

  document.getElementById("textOutput").textContent =
    `${words} mots · ${characters} caractères`;
});

function encodeBase64() {
  const input = document.getElementById("baseInput").value;

  try {
    const encoded = btoa(unescape(encodeURIComponent(input)));
    document.getElementById("baseOutput").textContent = encoded;
  } catch {
    document.getElementById("baseOutput").textContent =
      "Impossible d'encoder ce texte.";
  }
}

function decodeBase64() {
  const input = document.getElementById("baseInput").value.trim();

  try {
    const decoded = decodeURIComponent(escape(atob(input)));
    document.getElementById("baseOutput").textContent = decoded;
  } catch {
    document.getElementById("baseOutput").textContent =
      "Erreur : texte Base64 invalide.";
  }
}
