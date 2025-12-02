// GLOBAL STORAGE OBJECTS (History store)

window.__CHATGPT_MONITOR_RESPONSE = window.__CHATGPT_MONITOR_RESPONSE || {};
window.__CHATGPT_MONITOR_REQUEST = window.__CHATGPT_MONITOR_REQUEST || [];
window.__CHATGPT_USER_MESSAGES = window.__CHATGPT_USER_MESSAGES || {};


// MAIN CONFIG OBJECT (All monitor logic here)
window.__CHATGPT_MONITOR_CONFIG = {


  // PATTERN: Kis API ko intercept karna hai (ChatGPT messages)
  
  apiPattern: /\/backend-api\/.*conversation/,

 
  // Check karta hai ki kya request ChatGPT conversation API ki hai
  
  shouldLogRequest(urlOrRequest) {
    try {
      const url =
        typeof urlOrRequest === "string"
          ? urlOrRequest
          : urlOrRequest?.url || "";

      const match = this.apiPattern.test(url);
      console.log("Monitor: shouldLogRequest ->", match, url);
      return match;
    } catch (e) {
      console.warn("Monitor: shouldLogRequest error", e);
      return false;
    }
  },


 
  // RESPONSE se USER ke messages extract karna
 
  extractResponseMessages(resp) {
    const out = {};
    if (!resp || typeof resp !== "object") return out;

    // Resp.messages array hoti hai → usme se sirf user messages extract karna hain
    if (Array.isArray(resp.messages)) {
      resp.messages.forEach((msg) => {
        if (msg.author?.role === "user") {
          const text =
            msg.content?.parts?.[0] ||
            msg.content?.text ||
            msg.content ||
            "";
          if (text) out[msg.id] = text;
        }
      });
    }
    return out;
  },


 
  // REQUEST BODY se user messages extract karna
  
  extractRequestMessages(req) {
    const out = {};
    if (!req?.messages) return out;

    req.messages.forEach((msg) => {
      if (msg.author?.role === "user") {
        const text =
          msg.content?.parts?.[0] ||
          msg.content?.text ||
          msg.content ||
          "";
        if (text) out[msg.id] = text;
      }
    });

    return out;
  },



  // Extracted messages ko global object me save karna
 
  saveMessages(newMsgs) {
    window.__CHATGPT_USER_MESSAGES = {
      ...window.__CHATGPT_USER_MESSAGES,
      ...newMsgs,
    };
  },


 
  // RESPONSE & REQUEST capture hone ke baad UI ko update karna
  
  logResponse(url, resp, req) {
    console.log("Captured:", url, resp, req);

    const msgsFromResp = this.extractResponseMessages(resp);
    const msgsFromReq = this.extractRequestMessages(req);

    // Dono history me add kar do
    this.saveMessages(msgsFromResp);
    this.saveMessages(msgsFromReq);

    // Popup update karo
    this.updateMonitorDiv(0);
  },


 
  // POPUP DIV ko messages se fill karna
 
  updateMonitorDiv(retry = 0) {
    const box = document.querySelector(".chatgpt-api-monitor");

    // Agar popup abhi load nahi hua → retry
    if (!box) {
      if (retry < 6) setTimeout(() => this.updateMonitorDiv(retry + 1), 1000);
      return;
    }

    const msgs = window.__CHATGPT_USER_MESSAGES;
    const content = box.querySelector(".content-wrapper");
    if (!content) return;

    content.innerHTML = "";

    const wrapper = document.createElement("div");
    wrapper.style.maxHeight = "360px";
    wrapper.style.overflow = "auto";

    // Har message ke liye ek button create karna
    Object.entries(msgs).forEach(([id, text]) => {
      const btn = document.createElement("button");
      btn.innerText = text;
      btn.style.display = "block";
      btn.style.width = "100%";
      btn.style.border = "none";
      btn.style.padding = "6px";
      btn.style.marginBottom = "4px";
      btn.style.textAlign = "left";
      btn.style.background = "transparent";
      btn.style.color = "#2a0c0c";
      btn.style.borderBottom = "1px solid rgba(255,255,255,0.1)";
      btn.style.cursor = "pointer";

      // Button click → message scroll hoga
      btn.onclick = () => this.scrollToMessage(id);

      wrapper.appendChild(btn);
    });

    content.appendChild(wrapper);
  },


 
  // Scroll chat window to original message
  
  scrollToMessage(messageId) {
    const el = document.querySelector(`[data-message-id="${messageId}"]`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  },
};
