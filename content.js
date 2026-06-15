const VARIABLE_KEYS = {
  github: "",
  linkedin: "",
  portfolio: ""
};

const VARIABLE_ALIASES = {
  github: "github",
  linkedin: "linkedin",
  portfolio: "portfolio"
};

let variables = { ...VARIABLE_KEYS };

chrome.storage.sync.get(VARIABLE_KEYS, (saved) => {
  variables = { ...VARIABLE_KEYS, ...saved };
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "sync") return;

  for (const key of Object.keys(VARIABLE_KEYS)) {
    if (changes[key]) {
      variables[key] = changes[key].newValue || "";
    }
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== " " || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
    return;
  }

  expandVariableFromEvent(event);
}, true);

document.addEventListener("beforeinput", (event) => {
  if (event.inputType !== "insertText" || event.data !== " " || event.defaultPrevented) {
    return;
  }

  expandVariableFromEvent(event);
}, true);

function expandVariableFromEvent(event) {
  const target = event.target;

  if (isTextInput(target)) {
    expandInputVariable(event, target);
    return;
  }

  const editable = target instanceof Element ? target.closest("[contenteditable]:not([contenteditable='false'])") : null;
  if (editable) {
    expandContentEditableVariable(event, editable);
  }
}

function expandInputVariable(event, input) {
  const start = input.selectionStart;
  const end = input.selectionEnd;

  if (start === null || end === null || start !== end) return;

  const match = getTrailingVariable(input.value.slice(0, start));
  if (!match) return;

  const replacement = getReplacement(match.name);
  if (!replacement) return;

  event.preventDefault();
  input.setRangeText(`${replacement} `, start - match.token.length, end, "end");
  input.dispatchEvent(new InputEvent("input", {
    bubbles: true,
    inputType: "insertReplacementText",
    data: `${replacement} `
  }));
}

function expandContentEditableVariable(event, editable) {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || !selection.isCollapsed || !editable.contains(selection.anchorNode)) {
    return;
  }

  const range = selection.getRangeAt(0);
  const beforeCaretRange = range.cloneRange();
  beforeCaretRange.selectNodeContents(editable);
  beforeCaretRange.setEnd(range.endContainer, range.endOffset);

  const match = getTrailingVariable(beforeCaretRange.toString());
  if (!match) return;

  const replacement = getReplacement(match.name);
  if (!replacement) return;

  event.preventDefault();

  const tokenRange = range.cloneRange();
  moveRangeStartBack(tokenRange, match.token.length, editable);
  tokenRange.deleteContents();
  tokenRange.insertNode(document.createTextNode(`${replacement} `));
  tokenRange.collapse(false);

  selection.removeAllRanges();
  selection.addRange(tokenRange);
  editable.dispatchEvent(new InputEvent("input", {
    bubbles: true,
    inputType: "insertReplacementText",
    data: `${replacement} `
  }));
}

function getTrailingVariable(text) {
  const match = text.match(/\$([a-z][a-z0-9_-]*)$/);
  if (!match) return null;

  const name = match[1];
  if (!VARIABLE_ALIASES[name]) return null;

  return {
    name,
    token: match[0]
  };
}

function getReplacement(name) {
  const key = VARIABLE_ALIASES[name];
  return key ? (variables[key] || "").trim() : "";
}

function isTextInput(target) {
  if (!(target instanceof HTMLInputElement) && !(target instanceof HTMLTextAreaElement)) {
    return false;
  }

  if (target instanceof HTMLTextAreaElement) return !target.readOnly && !target.disabled;

  const textTypes = new Set([
    "email",
    "password",
    "search",
    "tel",
    "text",
    "url"
  ]);

  return textTypes.has(target.type) && !target.readOnly && !target.disabled;
}

function moveRangeStartBack(range, characterCount, boundaryElement) {
  const walker = document.createTreeWalker(boundaryElement, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  let node;

  while ((node = walker.nextNode())) {
    textNodes.push(node);
  }

  let remaining = characterCount;
  const endNodeIndex = textNodes.indexOf(range.endContainer);

  for (let index = endNodeIndex; index >= 0; index -= 1) {
    const textNode = textNodes[index];
    const endOffset = index === endNodeIndex ? range.endOffset : textNode.textContent.length;

    if (remaining <= endOffset) {
      range.setStart(textNode, endOffset - remaining);
      return;
    }

    remaining -= endOffset;
  }
}
