"use strict";

// Runs the real terminal_clicker.py under Pyodide in a dedicated worker.
// Keyboard input arrives through a SharedArrayBuffer so the game's blocking
// loop can read keys without yielding to the worker event loop.

let pyodide = null;
let meta = null;
let queue = null;
let capacity = 0;
let gameSource = null;
let gameURL = "";

const SHIM = String.raw`
import builtins, os, sys, types

class _Output:
    def write(self, text):
        if text:
            js_out(str(text))
        return len(text)

    def flush(self):
        pass

sys.stdout = _Output()
sys.stderr = _Output()

_msvcrt = types.ModuleType("msvcrt")

def _kbhit():
    return bool(js_kbhit())

def _getch():
    return bytes([int(js_getch())])

_msvcrt.kbhit = _kbhit
_msvcrt.getch = _getch
sys.modules["msvcrt"] = _msvcrt

def _input(prompt=""):
    if prompt:
        js_out(str(prompt))
    chars = []
    while True:
        code = int(js_getch())
        if code in (10, 13):
            js_out("\r\n")
            return "".join(chars)
        if code in (8, 127):
            if chars:
                chars.pop()
                js_out("\b \b")
            continue
        if code == 3:
            js_out("^C\r\n")
            raise KeyboardInterrupt
        if code == 27:
            continue
        if 32 <= code < 127:
            chars.append(chr(code))
            js_out(chr(code))

builtins.input = _input

_real_system = os.system

def _system(command):
    if str(command).strip().lower() in ("cls", "clear"):
        js_out("\x1b[2J\x1b[H")
        return 0
    return _real_system(command)

os.system = _system

_real_open = builtins.open

class _SaveWriter:
    def __init__(self):
        self._parts = []
        self.closed = False

    def write(self, text):
        self._parts.append(text)
        return len(text)

    def flush(self):
        pass

    def close(self):
        if self.closed:
            return
        self.closed = True
        js_save("".join(self._parts))

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.close()

def _open(file, mode="r", *args, **kwargs):
    if str(file) == "save.json" and "w" in mode:
        return _SaveWriter()
    return _real_open(file, mode, *args, **kwargs)

builtins.open = _open
`;

self.onmessage = (event) => {
  const message = event.data;
  if (message.type === "init") {
    meta = new Int32Array(message.sab, 0, 2);
    queue = new Uint8Array(message.sab, 8);
    capacity = queue.length;
    gameURL = message.gameURL;
    boot(message.pyodideModule, message.pyodideIndex);
  } else if (message.type === "run") {
    run(message.save || "");
  }
};

async function boot(pyodideModule, pyodideIndex) {
  try {
    const { loadPyodide } = await import(pyodideModule);
    pyodide = await loadPyodide({ indexURL: pyodideIndex });
    pyodide.globals.set("js_out", (text) => {
      self.postMessage({ type: "out", text: String(text) });
    });
    pyodide.globals.set("js_save", (text) => {
      self.postMessage({ type: "save", data: String(text) });
    });
    pyodide.globals.set("js_kbhit", () =>
      Atomics.load(meta, 0) !== Atomics.load(meta, 1)
    );
    pyodide.globals.set("js_getch", getch);
    pyodide.runPython(SHIM);
    pyodide.FS.mkdirTree("/home/pyodide");
    pyodide.FS.chdir("/home/pyodide");
    self.postMessage({ type: "ready" });
  } catch (error) {
    self.postMessage({ type: "error", text: "Could not start Python: " + describe(error) });
  }
}

function getch() {
  let write = Atomics.load(meta, 0);
  while (Atomics.load(meta, 1) === write) {
    Atomics.wait(meta, 0, write, 1000);
    write = Atomics.load(meta, 0);
  }
  const read = Atomics.load(meta, 1);
  const value = queue[read % capacity];
  Atomics.store(meta, 1, read + 1);
  return value;
}

async function run(saved) {
  if (!pyodide) {
    self.postMessage({ type: "error", text: "Python is not ready." });
    return;
  }

  try {
    if (gameSource === null) {
      const response = await fetch(gameURL);
      if (!response.ok) {
        throw new Error("terminal_clicker.py: HTTP " + response.status);
      }
      gameSource = await response.text();
    }

    pyodide.FS.chdir("/home/pyodide");
    try {
      pyodide.FS.unlink("/home/pyodide/save.json");
    } catch {
      // No previous file in this runtime.
    }
    if (saved) {
      pyodide.FS.writeFile("/home/pyodide/save.json", saved);
    }

    pyodide.runPython(gameSource);
    self.postMessage({ type: "exit" });
  } catch (error) {
    self.postMessage({ type: "error", text: describe(error) });
  }
}

function describe(error) {
  if (!error) return "unknown error";
  return error.message || String(error);
}
