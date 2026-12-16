import fs from 'node:fs';
import { defineConfig } from '@playwright/test';

const LINUX_CHROME_FALLBACKS = ['/usr/bin/google-chrome', '/usr/bin/chromium'] as const;

function resolveSystemChromeUseOptions(): {
  channel?: 'chrome';
  launchOptions: {
    executablePath?: string;
    args: string[];
  };
} {
  const args = ['--disable-gpu', '--disable-dev-shm-usage'];
  const envExecutable = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?.trim();

  if (envExecutable && fs.existsSync(envExecutable)) {
    return {
      launchOptions: {
        executablePath: envExecutable,
        args
      }
    };
  }

  if (fs.existsSync(LINUX_CHROME_FALLBACKS[0])) {
    return {
      channel: 'chrome',
      launchOptions: { args }
    };
  }

  if (fs.existsSync(LINUX_CHROME_FALLBACKS[1])) {
    return {
      launchOptions: {
        executablePath: LINUX_CHROME_FALLBACKS[1],
        args
      }
    };
  }

  return {
    channel: 'chrome',
    launchOptions: { args }
  };
}

const browserConfig = resolveSystemChromeUseOptions();

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5174',
    headless: true,
    viewport: { width: 1280, height: 720 },
    trace: 'off',
    ...browserConfig
  },
  projects: [
    {
      name: 'system-chrome',
      use: {
        ...browserConfig
      }
    }
  ],
  webServer: {
    command: 'npm run dev -w @dom-replay/demo-app',
    url: 'http://127.0.0.1:5174',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000
  }
});
