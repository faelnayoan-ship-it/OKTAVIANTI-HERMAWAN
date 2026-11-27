import JSZip from 'jszip';

export interface ExportableScriptFile {
  fileName: string;
  content: string;
}

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadScriptFile(fileName: string, content: string): void {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_') || 'NexCode_Script.luau';
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, safeName);
}

export async function downloadScriptsZip(
  zipName: string,
  files: ExportableScriptFile[]
): Promise<void> {
  if (files.length === 0) return;
  const zip = new JSZip();
  const usedNames = new Set<string>();

  for (const file of files) {
    let cleanName = file.fileName.replace(/[^a-zA-Z0-9._/-]/g, '_') || 'script.luau';
    if (usedNames.has(cleanName)) {
      cleanName = `${usedNames.size}_${cleanName}`;
    }
    usedNames.add(cleanName);
    zip.file(cleanName, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const safeZip = zipName.replace(/[^a-zA-Z0-9._-]/g, '_') || 'NexCode_Scripts.zip';
  triggerDownload(blob, safeZip.endsWith('.zip') ? safeZip : `${safeZip}.zip`);
}
