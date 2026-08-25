import { useCallback, useState } from "preact/hooks";

export function useUpload({ path, disabled, onComplete, onError }) {
  const [upload, setUpload] = useState(null);

  const uploadFiles = useCallback(
    (fileList) => {
      const entries = [...(fileList || [])];
      if (!entries.length || disabled) return;
      const files = entries.map((entry) => entry.file || entry);

      const body = new FormData();
      body.append("path", path);
      entries.forEach((entry, index) => {
        const file = files[index];
        body.append(
          "files",
          file,
          entry.relativePath || file.webkitRelativePath || file.name,
        );
      });

      const request = new XMLHttpRequest();
      request.open("POST", "/api/v1/fs/upload");
      request.upload.onprogress = (event) => {
        const progress = event.lengthComputable
          ? event.loaded / event.total
          : null;
        const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
        const loadedBytes = progress === null ? 0 : totalBytes * progress;
        let offset = 0;
        const fileProgress = files.map((file) => {
          const value =
            file.size === 0
              ? 1
              : Math.max(0, Math.min(1, (loadedBytes - offset) / file.size));
          offset += file.size;
          return { name: file.name, progress: value };
        });
        setUpload({
          label: `Uploading ${files.length} item${files.length === 1 ? "" : "s"}`,
          progress,
          files: fileProgress,
        });
      };
      request.onload = () => {
        setUpload(null);
        if (request.status >= 200 && request.status < 300) {
          onComplete();
          return;
        }
        try {
          onError(JSON.parse(request.responseText).error || "Upload failed");
        } catch {
          onError("Upload failed");
        }
      };
      request.onerror = () => {
        setUpload(null);
        onError("Upload failed");
      };
      request.send(body);
    },
    [disabled, onComplete, onError, path],
  );

  return { upload, uploadFiles };
}
