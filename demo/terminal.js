(() => {
  "use strict";

  const SAVE_KEY = "terminal-clicker.save.v1";
  const GAME_COMMAND = "python terminal_clicker.py";
  const QUEUE_BYTES = 4096;

  const C = {
    reset: "\x1b[0m",
    bold: "\x1b[1m",
    dim: "\x1b[38;5;242m",
    muted: "\x1b[38;5;109m",
    green: "\x1b[38;5;114m",
    yellow: "\x1b[38;5;222m",
    red: "\x1b[38;5;203m",
  };

  const PROMPT = "guest@terminal-clicker:~$ ";

  const term = new Terminal({
    convertEol: true,
    cursorBlink: true,
    cursorStyle: "block",
    fontFamily: "monospace",
    fontSize: window.matchMedia("(max-width: 640px)").matches ? 11 : 15,
    lineHeight: 1.2,
    scrollback: 1000,
  });

  const fitAddon = new FitAddon.FitAddon();
  term.loadAddon(fitAddon);
  term.open(document.getElementById("terminal"));
  fitAddon.fit();
  term.focus();

  let mode = "starting";
  let input = "";
  let worker = null;
  let pythonReady = false;
  let meta = null;
  let queue = null;
  let capacity = 0;

  function writeln(text = "") {
    term.write(text + "\r\n");
  }

  function prompt() {
    term.write(PROMPT);
  }

  function setMode(next) {
    mode = next;
  }

  function boot() {
    writeln("");
    writeln(`  ${C.bold}${C.green}Terminal Clicker${C.reset} ${C.dim}— Python in the browser${C.reset}`);
    writeln(`  ${C.muted}the real terminal_clicker.py, running on Pyodide${C.reset}`);
    writeln("");

    if (!window.crossOriginIsolated) {
      writeln(`  ${C.muted}enabling cross-origin isolation for keyboard input...${C.reset}`);
      writeln(`  ${C.dim}the page will reload once.${C.reset}`);
      window.setTimeout(() => {
        if (window.crossOriginIsolated) return;
        writeln("");
        writeln(`  ${C.red}Cross-origin isolation did not activate.${C.reset}`);
        writeln(`  ${C.muted}Reload the page. Service workers must be allowed for keyboard input.${C.reset}`);
      }, 5000);
      return;
    }

    try {
      const sab = new SharedArrayBuffer(8 + QUEUE_BYTES);
      meta = new Int32Array(sab, 0, 2);
      queue = new Uint8Array(sab, 8);
      capacity = queue.length;

      worker = new Worker("python-worker.mjs", { type: "module" });
      worker.onmessage = onWorkerMessage;
      worker.onerror = (event) => {
        writeln("");
        writeln(`  ${C.red}${event.message || "Python worker crashed."}${C.reset}`);
        setMode("failed");
      };
      worker.postMessage({
        type: "init",
        sab,
        pyodideModule: new URL("vendor/pyodide/pyodide.mjs", location.href).href,
        pyodideIndex: new URL("vendor/pyodide/", location.href).href,
        gameURL: new URL("terminal_clicker.py", location.href).href,
      });

      writeln(`  ${C.muted}loading Python 3.14 (Pyodide)...${C.reset}`);
      writeln(`  ${C.dim}the first load downloads about 13 MB.${C.reset}`);
    } catch (error) {
      writeln("");
      writeln(`  ${C.red}Could not start the Python runtime: ${error.message}${C.reset}`);
      setMode("failed");
    }
  }

  function onWorkerMessage(event) {
    const message = event.data;

    switch (message.type) {
      case "out":
        term.write(message.text);
        break;

      case "save":
        try {
          localStorage.setItem(SAVE_KEY, message.data);
        } catch {
          // The game still runs; only persistence is unavailable.
        }
        break;

      case "ready":
        pythonReady = true;
        setMode("shell");
        writeln("");
        writeln(`  ${C.green}Python ready.${C.reset} ${C.muted}type:${C.reset} ${C.green}${GAME_COMMAND}${C.reset}`);
        writeln("");
        prompt();
        term.focus();
        break;

      case "exit":
        finishPython();
        break;

      case "error":
        writeln("");
        writeln(`  ${C.red}${message.text}${C.reset}`);
        if (mode === "python") {
          finishPython();
        } else {
          setMode("failed");
        }
        break;

      default:
        break;
    }
  }

  function finishPython() {
    setMode("shell");
    clearQueue();
    writeln("");
    writeln(`  ${C.dim}[python exited]${C.reset}`);
    prompt();
    term.focus();
  }

  function clearQueue() {
    Atomics.store(meta, 0, 0);
    Atomics.store(meta, 1, 0);
  }

  function pushKey(code) {
    const write = Atomics.load(meta, 0);
    const read = Atomics.load(meta, 1);
    if (write - read >= capacity) return;
    queue[write % capacity] = code;
    Atomics.store(meta, 0, write + 1);
    Atomics.notify(meta, 0);
  }

  function startPython() {
    if (!pythonReady) {
      writeln(`  ${C.red}Python is still loading.${C.reset}`);
      prompt();
      return;
    }

    let saved = "";
    try {
      saved = localStorage.getItem(SAVE_KEY) || "";
    } catch {
      // Run without persistence.
    }

    setMode("python");
    clearQueue();
    worker.postMessage({ type: "run", save: saved });
  }

  function runCommand(raw) {
    const command = raw.trim();
    if (!command) {
      prompt();
      return;
    }

    if (command === GAME_COMMAND) {
      startPython();
      return;
    }

    if (command === "help") {
      writeln(`  ${C.muted}commands:${C.reset}`);
      writeln(`  ${C.green}${GAME_COMMAND}${C.reset}   run the game`);
      writeln(`  ${C.green}reset${C.reset}                       delete the local save`);
      writeln(`  ${C.green}help${C.reset}                        this message`);
      prompt();
      return;
    }

    if (command === "reset") {
      try {
        localStorage.removeItem(SAVE_KEY);
        writeln(`  ${C.yellow}save deleted.${C.reset} ${C.muted}Next run starts fresh.${C.reset}`);
      } catch {
        writeln(`  ${C.red}localStorage is unavailable.${C.reset}`);
      }
      prompt();
      return;
    }

    if (command === "python" || command === "python3" || command === "play") {
      writeln(`  ${C.muted}usage:${C.reset} ${GAME_COMMAND}`);
      prompt();
      return;
    }

    writeln(`  ${C.red}bash: ${command}: command not found${C.reset}`);
    prompt();
  }

  term.onData((data) => {
    if (mode === "python") {
      if (data === "\x1b") {
        pushKey(27);
        return;
      }
      for (const char of data) {
        const code = char.codePointAt(0);
        if (
          code === 13 ||
          code === 10 ||
          code === 127 ||
          (code >= 32 && code < 127)
        ) {
          pushKey(code);
        }
      }
      return;
    }

    if (mode !== "shell") return;

    if (data === "\r") {
      writeln("");
      runCommand(input);
      input = "";
      return;
    }

    if (data === "\x7f" || data === "\b") {
      if (input) {
        input = input.slice(0, -1);
        term.write("\b \b");
      }
      return;
    }

    if (data === "\x03") {
      writeln("^C");
      input = "";
      prompt();
      return;
    }

    if (data.startsWith("\x1b")) return;

    const printable = data.replace(/[\x00-\x1f\x7f]/g, "");
    if (printable) {
      input += printable;
      term.write(printable);
    }
  });

  window.addEventListener("resize", () => {
    fitAddon.fit();
  });

  document.addEventListener("pointerdown", () => {
    term.focus();
  });

  boot();
})();
