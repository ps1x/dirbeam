export async function collectDroppedFiles(dataTransfer) {
  const entries = [...(dataTransfer.items || [])]
    .map((item) => item.webkitGetAsEntry?.())
    .filter(Boolean);

  if (!entries.length) return [...dataTransfer.files];
  const files = [];
  for (const entry of entries) {
    await walkEntry(entry, "", files);
  }
  return files;
}

async function walkEntry(entry, parentPath, output) {
  const relativePath = parentPath ? `${parentPath}/${entry.name}` : entry.name;
  if (entry.isFile) {
    const file = await new Promise((resolve, reject) =>
      entry.file(resolve, reject),
    );
    output.push({ file, relativePath });
    return;
  }
  if (!entry.isDirectory) return;

  const reader = entry.createReader();
  while (true) {
    const children = await new Promise((resolve, reject) =>
      reader.readEntries(resolve, reject),
    );
    if (!children.length) break;
    for (const child of children) {
      await walkEntry(child, relativePath, output);
    }
  }
}
