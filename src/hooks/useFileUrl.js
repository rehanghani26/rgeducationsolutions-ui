import { useEffect, useState } from 'react';
import { fileReference, getFileBlob, getFileId } from '../services/fileService.js';

export default function useFileUrl(reference) {
  const id = getFileId(reference);
  const source = fileReference(reference);
  const [result, setResult] = useState({ id: '', url: '', error: null });

  useEffect(() => {
    if (!id) return;
    setResult({ id: "", url: "", error: null });
    let active = true;
    let objectUrl;
    getFileBlob(id).then((blob) => {
      if (!active) return;
      objectUrl = URL.createObjectURL(blob);
      setResult({ id, url: objectUrl, error: null });
    }).catch((error) => {
      if (active) setResult({ id, url: '', error });
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id]);

  if (!id) return { url: source, isLoading: false, error: null };
  return result.id === id
    ? { url: result.url, error: result.error, isLoading: false }
    : { url: '', error: null, isLoading: true };
}
