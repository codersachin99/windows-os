import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("./apps/web", import.meta.url));
const app = (path: string) => fileURLToPath(new URL(path, import.meta.url));
export default defineConfig({
  root,
  plugins: [react()],
  publicDir: app("./apps/web/public"),
  resolve: {
    alias: {
      "@windows-os/contracts": app("./packages/contracts/src/index.ts"),
      "@windows-os/assets": app("./packages/assets/src/index.ts"),
      "@windows-os/engine": app("./packages/engine/src/index.ts"),
      "@windows-os/ui/notification-inline": app("./packages/ui/src/SourceNotificationInline.tsx"),
      "@windows-os/ui/message": app("./packages/ui/src/sourceMessage.tsx"),
      "@windows-os/ui/child-window": app("./packages/ui/src/SourceChildWindow.tsx"),
      "@windows-os/ui/checkbox": app("./packages/ui/src/sourceItemCheckbox.tsx"),
      "@windows-os/ui/rename": app("./packages/ui/src/sourceListItemRename.tsx"),
      "@windows-os/ui/listitem": app("./packages/ui/src/sourceListViewItem.tsx"),
      "@windows-os/ui/scrollbar-host": app("./packages/ui/src/SourceScrollbarHost.tsx"),
      "@windows-os/ui/listview": app("./packages/ui/src/sourceListView.tsx"),
      "@windows-os/ui/navigation": app("./packages/ui/src/SourceWin7HistoryNav.tsx"),
      "@windows-os/ui/menu-position": app("./packages/ui/src/sourceDesktopMenuPosition.ts"),
      "@windows-os/ui/menu-cascade": app("./packages/ui/src/sourceCascadingSubmenuPlacement.ts"),
      "@windows-os/ui/menu-keyboard": app("./packages/ui/src/sourceMenuKeyboard.ts"),
      "@windows-os/ui/desktop-create": app("./packages/ui/src/desktopCreate.ts"),
      "@windows-os/ui": app("./packages/ui/src/index.ts"),
      "@windows-os/sdk": app("./packages/sdk/src/index.ts"),
      "@windows-os/filesystem": app("./packages/filesystem/src/index.ts"),
      "@windows-os/apps/contacts": app("./packages/apps/contacts/src/index.ts"),
      "@windows-os/apps/wordpad": app("./packages/apps/wordpad/src/index.ts"),
      "@windows-os/apps/notepad": app("./packages/apps/notepad/src/index.ts"),
      "@windows-os/apps/calculator": app("./packages/apps/calculator/src/index.ts"),
      "@windows-os/apps/cmd": app("./packages/apps/cmd/src/index.ts"),
      "@windows-os/apps/cpanel": app("./packages/apps/cpanel/src/index.ts"),
      "@windows-os/apps/personalize": app("./packages/apps/personalize/src/index.ts"),
      "@windows-os/apps/taskbar-settings": app("./packages/apps/taskbar-settings/src/index.ts"),
      "@windows-os/apps/games": app("./packages/apps/games/src/index.ts"),
      "@windows-os/apps/run": app("./packages/apps/run/src/index.ts"),
      "@windows-os/apps/sticky": app("./packages/apps/sticky/src/index.ts"),
      "@windows-os/apps/magnifier": app("./packages/apps/magnifier/src/index.ts"),
      "@windows-os/apps/about": app("./packages/apps/about/src/index.ts"),
      "@windows-os/apps/photo": app("./packages/apps/photo/src/index.ts"),
      "@windows-os/apps/recorder": app("./packages/apps/recorder/src/index.ts"),
      "@windows-os/apps/camera": app("./packages/apps/camera/src/index.ts"),
      "@windows-os/apps/ie": app("./packages/apps/ie/src/index.ts"),
      "@windows-os/apps/chrome": app("./packages/apps/chrome/src/index.ts"),
      "@windows-os/apps/snipping": app("./packages/apps/snipping/src/index.ts"),
      "@windows-os/apps/player": app("./packages/apps/player/src/index.ts"),
      "@windows-os/apps/webapp": app("./packages/apps/webapp/src/index.ts"),
      "@windows-os/apps/taskmgr": app("./packages/apps/taskmgr/src/index.ts"),
      "@windows-os/apps/find": app("./packages/apps/find/src/index.ts"),
      "@windows-os/apps/search-dialog": app("./packages/apps/search-dialog/src/index.ts"),
      "@windows-os/apps/search-companion": app("./packages/apps/search-companion/src/index.ts"),
      "@windows-os/apps/explorer": app("./packages/apps/explorer/src/index.ts"),
      "@windows-os/apps/shared": app("./packages/apps/shared/src/index.ts")
    }
  },
  server: {
    host: "127.0.0.1", port: 1420, strictPort: true,
    fs: { allow: [app(".")] },
    proxy: { "/api": { target: "http://127.0.0.1:8099", changeOrigin: false } }
  },
  build: { outDir: app("./dist/web"), emptyOutDir: true },
  // Source migration packages contain both logic .test.ts and UI .test.tsx
  // regression cases. Do not silently exclude TSX component tests from CI.
  test: { include: ["../../packages/**/*.test.{ts,tsx}", "src/**/*.test.{ts,tsx}"] }
});
