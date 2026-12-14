import { spawn, type ChildProcessByStdio } from 'node:child_process';
import type { Readable } from 'node:stream';
import type { ForegroundWindowInfo } from './distractionMatcher.js';

const WATCHER_SCRIPT = `
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public static class PfWin32 {
  [DllImport("user32.dll")]
  public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
  [DllImport("user32.dll")]
  public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);
  [DllImport("user32.dll")]
  public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
}
"@
while ($true) {
  try {
    $hwnd = [PfWin32]::GetForegroundWindow()
    if ($hwnd -ne [IntPtr]::Zero) {
      $sb = New-Object System.Text.StringBuilder 512
      [void][PfWin32]::GetWindowText($hwnd, $sb, $sb.Capacity)
      [uint32]$pidVal = 0
      [void][PfWin32]::GetWindowThreadProcessId($hwnd, [ref]$pidVal)
      $procName = ""
      if ($pidVal -gt 0) {
        $proc = Get-Process -Id $pidVal -ErrorAction SilentlyContinue
        if ($null -ne $proc) { $procName = $proc.ProcessName }
      }
      $payload = [PSCustomObject]@{
        processName = $procName
        windowTitle = $sb.ToString()
        hwnd = $hwnd.ToInt64()
      } | ConvertTo-Json -Compress
      [Console]::Out.WriteLine($payload)
      [Console]::Out.Flush()
    }
  } catch {
  }
  Start-Sleep -Milliseconds 1500
}
`;

export class WindowsForegroundWatcher {
  private child: ChildProcessByStdio<null, Readable, null> | null = null;
  private buffer = '';
  private readonly onForeground: (info: ForegroundWindowInfo) => void;

  constructor(onForeground: (info: ForegroundWindowInfo) => void) {
    this.onForeground = onForeground;
  }

  isRunning(): boolean {
    return this.child !== null;
  }

  start(): void {
    if (process.platform !== 'win32' || this.child !== null) {
      return;
    }

    const encoded = Buffer.from(WATCHER_SCRIPT, 'utf16le').toString('base64');
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded],
      {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'ignore'],
      },
    );

    this.child = child;
    this.buffer = '';

    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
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

    child.on('exit', () => {
      if (this.child === child) {
        this.child = null;
      }
    });
  }

  private handleLine(line: string): void {
    try {
      const parsed = JSON.parse(line) as Partial<ForegroundWindowInfo>;
      this.onForeground({
        processName: typeof parsed.processName === 'string' ? parsed.processName : '',
        windowTitle: typeof parsed.windowTitle === 'string' ? parsed.windowTitle : '',
        hwnd: typeof parsed.hwnd === 'number' ? parsed.hwnd : 0,
      });
    } catch {
      // ignore malformed output line
    }
  }

  stop(): void {
    if (!this.child) {
      return;
    }
    const target = this.child;
    this.child = null;
    this.buffer = '';
    try {
      target.kill();
    } catch {
      // ignore already exited child
    }
  }

  minimizeWindow(hwnd: number): void {
    if (process.platform !== 'win32' || !hwnd || hwnd <= 0) {
      return;
    }
    const script = `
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
