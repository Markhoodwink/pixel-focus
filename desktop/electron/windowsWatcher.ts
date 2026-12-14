import { spawn, type ChildProcessByStdio } from 'node:child_process';
import type { Readable, Writable } from 'node:stream';
import type { ForegroundWindowInfo, WindowBounds } from './distractionMatcher.js';

export const WATCHER_POLL_INTERVAL_MS = 250;

export type WatcherStatusState = 'idle' | 'active' | 'error';

export interface WatcherStatusInfo {
  state: WatcherStatusState;
  error: string | null;
}

export function formatMinimizeCommand(hwnd: number): string | null {
  if (!Number.isFinite(hwnd) || Math.trunc(hwnd) <= 0) {
    return null;
  }
  return `MINIMIZE ${Math.trunc(hwnd)}\n`;
}

export function buildForegroundSignature(info: ForegroundWindowInfo): string {
  const b = info.bounds;
  const boundsPart = b
    ? `${Math.round(b.x)},${Math.round(b.y)},${Math.round(b.width)},${Math.round(b.height)}`
    : 'none';
  const pidPart =
    typeof info.processId === 'number' && Number.isFinite(info.processId)
      ? Math.trunc(info.processId)
      : 0;
  return `${Math.trunc(info.hwnd)}|${pidPart}|${info.processName}|${info.windowTitle}|${Boolean(info.isMaximized)}|${boundsPart}`;
}

export function parseWatcherLine(line: string): ForegroundWindowInfo | null {
  try {
    const parsed = JSON.parse(line) as {
      processName?: unknown;
      windowTitle?: unknown;
      hwnd?: unknown;
      processId?: unknown;
      isMaximized?: unknown;
      bounds?: unknown;
    };

    const hwnd =
      typeof parsed.hwnd === 'number' && Number.isFinite(parsed.hwnd)
        ? Math.trunc(parsed.hwnd)
        : typeof parsed.hwnd === 'string' && /^\d+$/.test(parsed.hwnd)
          ? Number.parseInt(parsed.hwnd, 10)
          : 0;

    const processId =
      typeof parsed.processId === 'number' && Number.isFinite(parsed.processId)
        ? Math.trunc(parsed.processId)
        : typeof parsed.processId === 'string' && /^\d+$/.test(parsed.processId)
          ? Number.parseInt(parsed.processId, 10)
          : 0;

    let bounds: WindowBounds | null = null;
    if (parsed.bounds && typeof parsed.bounds === 'object') {
      const b = parsed.bounds as Record<string, unknown>;
      if (
        typeof b.x === 'number' &&
        Number.isFinite(b.x) &&
        typeof b.y === 'number' &&
        Number.isFinite(b.y) &&
        typeof b.width === 'number' &&
        Number.isFinite(b.width) &&
        typeof b.height === 'number' &&
        Number.isFinite(b.height) &&
        b.width > 0 &&
        b.height > 0
      ) {
        bounds = {
          x: Math.round(b.x),
          y: Math.round(b.y),
          width: Math.round(b.width),
          height: Math.round(b.height),
        };
      }
    }

    return {
      processName: typeof parsed.processName === 'string' ? parsed.processName : '',
      windowTitle: typeof parsed.windowTitle === 'string' ? parsed.windowTitle : '',
      hwnd,
      processId,
      isMaximized: Boolean(parsed.isMaximized),
      bounds,
    };
  } catch {
    return null;
  }
}

export const WATCHER_SCRIPT = `
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::InputEncoding = [System.Text.Encoding]::UTF8

try {
  Add-Type -ErrorAction Stop @"
using System;
using System.Collections.Concurrent;
using System.Text;
using System.Threading;
using System.Runtime.InteropServices;

[StructLayout(LayoutKind.Sequential)]
public struct PF_RECT {
  public int Left;
  public int Top;
  public int Right;
  public int Bottom;
}

public static class PfWin32 {
  private const int DWMWA_EXTENDED_FRAME_BOUNDS = 9;
  private const int SW_MINIMIZE = 6;
  private static readonly ConcurrentQueue<string> CommandQueue = new ConcurrentQueue<string>();

  [DllImport("user32.dll")]
  public static extern IntPtr GetForegroundWindow();

  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);

  [DllImport("user32.dll")]
  public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);

  [DllImport("user32.dll")]
  public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

  [DllImport("user32.dll")]
  public static extern bool IsZoomed(IntPtr hWnd);

  [DllImport("user32.dll")]
  public static extern bool GetWindowRect(IntPtr hWnd, out PF_RECT rect);

  [DllImport("dwmapi.dll")]
  public static extern int DwmGetWindowAttribute(IntPtr hwnd, int dwAttribute, out PF_RECT pvAttribute, int cbAttribute);

  public static bool TryGetBounds(IntPtr hwnd, out int x, out int y, out int w, out int h) {
    PF_RECT rect = new PF_RECT();
    int hr = -1;
    try {
      hr = DwmGetWindowAttribute(hwnd, DWMWA_EXTENDED_FRAME_BOUNDS, out rect, Marshal.SizeOf(typeof(PF_RECT)));
    } catch {
      hr = -1;
    }
    if (hr != 0 || rect.Right <= rect.Left || rect.Bottom <= rect.Top) {
      PF_RECT fallbackRect = new PF_RECT();
      if (!GetWindowRect(hwnd, out fallbackRect) || fallbackRect.Right <= fallbackRect.Left || fallbackRect.Bottom <= fallbackRect.Top) {
        x = 0; y = 0; w = 0; h = 0;
        return false;
      }
      rect = fallbackRect;
    }
    x = rect.Left;
    y = rect.Top;
    w = rect.Right - rect.Left;
    h = rect.Bottom - rect.Top;
    return true;
  }

  public static void StartStdinReader() {
    Thread readerThread = new Thread(new ThreadStart(ReadStdinLoop));
    readerThread.IsBackground = true;
    readerThread.Start();
  }

  private static void ReadStdinLoop() {
    try {
      string line;
      while ((line = Console.In.ReadLine()) != null) {
        string trimmed = line.Trim();
        if (trimmed.Length > 0) {
          CommandQueue.Enqueue(trimmed);
        }
      }
    } catch {
    }
  }

  public static void DrainCommands() {
    string cmd;
    while (CommandQueue.TryDequeue(out cmd)) {
      if (cmd.StartsWith("MINIMIZE ", StringComparison.OrdinalIgnoreCase)) {
        string arg = cmd.Substring(9).Trim();
        long hVal;
        if (long.TryParse(arg, out hVal) && hVal > 0) {
          ShowWindow(new IntPtr(hVal), SW_MINIMIZE);
        }
      }
    }
  }
}
"@
} catch {
  [Console]::Error.WriteLine("PF_WATCHER_INIT_ERROR: " + $_.Exception.Message)
  [Console]::Error.Flush()
  exit 1
}

[PfWin32]::StartStdinReader()

$lastPid = [uint32]0
$lastProcName = ""
$lastSig = ""

while ($true) {
  try {
    [PfWin32]::DrainCommands()
    $hwnd = [PfWin32]::GetForegroundWindow()
    if ($hwnd -ne [IntPtr]::Zero) {
      $hwndVal = $hwnd.ToInt64()
      $sb = New-Object System.Text.StringBuilder 512
      [void][PfWin32]::GetWindowText($hwnd, $sb, $sb.Capacity)
      $title = $sb.ToString()

      [uint32]$pidVal = 0
      [void][PfWin32]::GetWindowThreadProcessId($hwnd, [ref]$pidVal)
      $procName = ""
      if ($pidVal -gt 0) {
        if ($pidVal -eq $lastPid) {
          $procName = $lastProcName
        } else {
          try {
            $proc = [System.Diagnostics.Process]::GetProcessById([int]$pidVal)
            if ($null -ne $proc) { $procName = $proc.ProcessName }
          } catch {
            $procName = ""
          }
          $lastPid = $pidVal
          $lastProcName = $procName
        }
      }

      $isMax = [PfWin32]::IsZoomed($hwnd)
      [int]$bx = 0; [int]$by = 0; [int]$bw = 0; [int]$bh = 0
      $hasBounds = [PfWin32]::TryGetBounds($hwnd, [ref]$bx, [ref]$by, [ref]$bw, [ref]$bh)
      $boundsPart = if ($hasBounds) { "$bx,$by,$bw,$bh" } else { "none" }
      $sig = "$hwndVal|$pidVal|$procName|$title|$isMax|$boundsPart"

      if ($sig -ne $lastSig) {
        $lastSig = $sig
        $boundsObj = if ($hasBounds) {
          [PSCustomObject]@{ x = $bx; y = $by; width = $bw; height = $bh }
        } else {
          $null
        }
        $payload = [PSCustomObject]@{
          processName = $procName
          windowTitle = $title
          hwnd = $hwndVal
          processId = [int64]$pidVal
          isMaximized = $isMax
          bounds = $boundsObj
        } | ConvertTo-Json -Compress
        [Console]::Out.WriteLine($payload)
        [Console]::Out.Flush()
      }
    }
  } catch {
    [Console]::Error.WriteLine("PF_WATCHER_LOOP_ERROR: " + $_.Exception.Message)
    [Console]::Error.Flush()
  }
  Start-Sleep -Milliseconds ${WATCHER_POLL_INTERVAL_MS}
}
`;

export class WindowsForegroundWatcher {
  private child: ChildProcessByStdio<Writable, Readable, Readable> | null = null;
  private buffer = '';
  private stderrBuffer = '';
  private lastSignature = '';
  private desiredRunning = false;
  private restartTimer: NodeJS.Timeout | null = null;
  private restartAttempt = 0;
  private statusInfo: WatcherStatusInfo = { state: 'idle', error: null };

  private readonly onForeground: (info: ForegroundWindowInfo) => void;
  private readonly onStatusChange?: (status: WatcherStatusInfo) => void;

  constructor(
    onForeground: (info: ForegroundWindowInfo) => void,
    onStatusChange?: (status: WatcherStatusInfo) => void,
  ) {
    this.onForeground = onForeground;
    this.onStatusChange = onStatusChange;
  }

  isRunning(): boolean {
    return this.child !== null;
  }

  getStatus(): WatcherStatusInfo {
    return { ...this.statusInfo };
  }

  private setStatus(state: WatcherStatusState, error: string | null): void {
    if (this.statusInfo.state === state && this.statusInfo.error === error) {
      return;
    }
    this.statusInfo = { state, error };
    this.onStatusChange?.(this.getStatus());
  }

  start(): void {
    if (process.platform !== 'win32') {
      return;
    }
    this.desiredRunning = true;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    if (this.child !== null) {
      return;
    }
    this.spawnWatcherProcess();
  }

  private spawnWatcherProcess(): void {
    if (!this.desiredRunning || this.child !== null) {
      return;
    }

    const encoded = Buffer.from(WATCHER_SCRIPT, 'utf16le').toString('base64');
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded],
      {
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe'],
      },
    );

    this.child = child;
    this.buffer = '';
    this.stderrBuffer = '';
    this.lastSignature = '';
    this.setStatus('active', null);

    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      this.restartAttempt = 0;
      if (this.statusInfo.state !== 'active' || this.statusInfo.error !== null) {
        this.setStatus('active', null);
      }
      this.buffer += chunk;
      let newlineIdx = this.buffer.indexOf('\n');
      while (newlineIdx >= 0) {
        const line = this.buffer.slice(0, newlineIdx).trim();
        this.buffer = this.buffer.slice(newlineIdx + 1);
        if (line) {
          this.handleLine(line);
        }
        newlineIdx = this.buffer.indexOf('\n');
      }
    });

    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk: string) => {
      this.stderrBuffer += chunk;
      let newlineIdx = this.stderrBuffer.indexOf('\n');
      while (newlineIdx >= 0) {
        const errLine = this.stderrBuffer.slice(0, newlineIdx).trim();
        this.stderrBuffer = this.stderrBuffer.slice(newlineIdx + 1);
        if (errLine && !errLine.startsWith('#< CLIXML') && !errLine.startsWith('<Objs ')) {
          console.error('[PixelFocus Watcher stderr]', errLine);
          this.setStatus('error', errLine);
        }
        newlineIdx = this.stderrBuffer.indexOf('\n');
      }
    });

    child.on('error', (error) => {
      if (this.child !== child) return;
      this.child = null;
      const msg = error instanceof Error ? error.message : String(error);
      console.error('[PixelFocus Watcher] Ошибка запуска PowerShell:', msg);
      this.setStatus('error', `Ошибка запуска PowerShell: ${msg}`);
      this.scheduleRestart();
    });

    child.on('exit', (code, signal) => {
      if (this.child !== child) return;
      this.child = null;
      if (!this.desiredRunning) {
        this.setStatus('idle', null);
        return;
      }
      const reason =
        this.statusInfo.error ||
        `Наблюдатель завершился (код ${code ?? 'null'}, сигнал ${signal ?? 'none'})`;
      console.warn('[PixelFocus Watcher] Неожиданное завершение:', reason);
      this.setStatus('error', reason);
      this.scheduleRestart();
    });
  }

  private scheduleRestart(): void {
    if (!this.desiredRunning || this.restartTimer) {
      return;
    }
    const delayMs = Math.min(15000, 1000 * Math.pow(2, this.restartAttempt));
    this.restartAttempt += 1;
    this.restartTimer = setTimeout(() => {
      this.restartTimer = null;
      if (this.desiredRunning) {
        this.spawnWatcherProcess();
      }
    }, delayMs);
  }

  private handleLine(line: string): void {
    const parsed = parseWatcherLine(line);
    if (!parsed) {
      return;
    }
    const sig = buildForegroundSignature(parsed);
    if (sig === this.lastSignature) {
      return;
    }
    this.lastSignature = sig;
    this.onForeground(parsed);
  }

  stop(): void {
    this.desiredRunning = false;
    this.restartAttempt = 0;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    if (!this.child) {
      this.setStatus('idle', null);
      return;
    }
    const target = this.child;
    this.child = null;
    this.buffer = '';
    this.stderrBuffer = '';
    this.lastSignature = '';
    this.setStatus('idle', null);
    try {
      target.stdin.end();
    } catch {
      // ignore closed stdin
    }
    try {
      target.kill();
    } catch {
      // ignore already exited child
    }
  }

  minimizeWindow(hwnd: number): void {
    const command = formatMinimizeCommand(hwnd);
    if (process.platform !== 'win32' || !command) {
      return;
    }

    if (this.child && this.child.stdin.writable && !this.child.stdin.destroyed) {
      try {
        this.child.stdin.write(command);
        return;
      } catch {
        // fall through to one-shot fallback
      }
    }

    const script = `
$ProgressPreference = 'SilentlyContinue'
Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class PfWinMin {
  [DllImport("user32.dll")]
  public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
}
"@
[void][PfWinMin]::ShowWindow([IntPtr]${Math.trunc(hwnd)}, 6)
`;
    const encoded = Buffer.from(script, 'utf16le').toString('base64');
    spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded],
      { windowsHide: true, stdio: 'ignore' },
    );
  }
}
