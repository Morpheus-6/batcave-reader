// Gives the reader page (and only that page) a small set of download commands. main.js answers them.
const { contextBridge, ipcRenderer } = require('electron');

const readerPage = process.argv.find(a => a.startsWith('--reader-page='))?.slice('--reader-page='.length);
if (location.origin + location.pathname === readerPage) {
  contextBridge.exposeInMainWorld('downloads', {
    list: () => ipcRenderer.invoke('downloads:list'),
    save: job => ipcRenderer.invoke('downloads:save', job),
    cancel: chapterId => ipcRenderer.invoke('downloads:cancel', chapterId),
    remove: (newsId, chapterId) => ipcRenderer.invoke('downloads:remove', newsId, chapterId),
    onProgress: fn => ipcRenderer.on('downloads:progress', (_e, p) => fn(p)),
  });
}
