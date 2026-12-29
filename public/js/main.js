"use strict";

(() => {
  const CONTACT_EMAIL = "surihwang74@gmail.com";
  const PLACEHOLDER_ID = "YOUR_FORM_ID";
  const TIMEOUT_MS = 10000;
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const form = document.getElementById("contact-form");
  const button = form.querySelector("button[type='submit']");
  const buttonLabel = button.textContent;
  const status = document.getElementById("form-status");

  const fields = [
    {
      input: document.getElementById("name"),
      message: "이름을 입력해 주세요.",
      isValid: (value) => value !== "",
    },
    {
      input: document.getElementById("email"),
      message: "회신받을 이메일 주소를 정확히 입력해 주세요.",
      isValid: (value, input) => EMAIL_PATTERN.test(value) && !input.validity.typeMismatch,
    },
    {
      input: document.getElementById("message"),
      message: "문의 내용을 입력해 주세요.",
      isValid: (value) => value !== "",
    },
  ];

  let isSending = false;

  // 브라우저 기본 말풍선 대신 입력칸 아래에 안내를 표시한다.
  form.noValidate = true;

  function checkField({ input, message, isValid }) {
    const valid = isValid(input.value.trim(), input);
    document.getElementById(`${input.id}-error`).textContent = valid ? "" : message;
    if (valid) {
      input.removeAttribute("aria-invalid");
    } else {
      input.setAttribute("aria-invalid", "true");
    }
    return valid;
  }

  function showStatus(text, type) {
    status.textContent = text;
    status.className = type ? `form-status is-${type}` : "form-status";
  }

  function showError(text) {
    showStatus(`${text} 계속 안 되면 ${CONTACT_EMAIL}으로 메일을 보내 주세요.`, "error");
  }

  function setSending(sending) {
    isSending = sending;
    // disabled를 쓰면 키보드 초점이 사라지므로 aria-disabled로 표시한다.
    button.setAttribute("aria-disabled", String(sending));
    button.textContent = sending ? "보내는 중…" : buttonLabel;
  }

  function showResponseError(code) {
    if (code === 429) {
      showError("요청이 많습니다. 잠시 후 다시 보내 주세요.");
    } else if (code >= 400 && code < 500) {
      showError("입력 내용을 확인한 뒤 다시 보내 주세요.");
    } else {
      showError("전송하지 못했습니다.");
    }
  }

  async function send() {
    const data = new FormData(form);
    fields.forEach(({ input }) => data.set(input.name, input.value.trim()));

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    setSending(true);
    showStatus("");

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });

      if (response.ok) {
        form.reset();
        showStatus("문의가 접수되었습니다.", "success");
      } else {
        showResponseError(response.status);
      }
    } catch {
      // 연결이 끊기거나 시간이 초과되면 실제 접수 여부를 알 수 없다.
      showError("전송 여부를 확인하지 못했습니다.");
    } finally {
      clearTimeout(timer);
      setSending(false);
    }
  }

  fields.forEach((field) => {
    field.input.addEventListener("input", () => {
      if (field.input.hasAttribute("aria-invalid")) checkField(field);
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (isSending) return;

    showStatus("");
    const invalid = fields.filter((field) => !checkField(field));
    if (invalid.length > 0) {
      invalid[0].input.focus();
      return;
    }

    if (form.action.includes(PLACEHOLDER_ID)) {
      showStatus(`문의 폼은 준비 중입니다. ${CONTACT_EMAIL}으로 메일을 보내 주세요.`, "error");
      return;
    }

    send();
  });
})();
