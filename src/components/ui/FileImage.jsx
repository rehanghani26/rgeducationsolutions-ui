import { useEffect, useRef } from 'react';
import { fileReference, getFileBlob, getFileId } from '../../services/fileService.js';
import { toast } from 'react-toastify';
import useFileUrl from '../../hooks/useFileUrl.js';

export default function FileImage({ src, onError, ...props }) {
  const { url, error, isLoading } = useFileUrl(src);
  const element = useRef(null);
  const errorHandler = useRef(onError);
  errorHandler.current = onError;

  useEffect(() => {
    if (error) errorHandler.current?.({ currentTarget: element.current, target: element.current });
  }, [error]);

  return <img key={fileReference(src)} {...props} ref={element} src={isLoading ? undefined : url || undefined} onError={onError} />;
}

export function FileLink({ href, children, onClick, download, ...props }) {
  const id = getFileId(href);
  const source = fileReference(href);

  async function openFile(event) {
    onClick?.(event);
    if (!id || event.defaultPrevented) return;
    event.preventDefault();
    const tab = download === undefined ? window.open('about:blank', '_blank') : null;
    if (tab) tab.opener = null;
    try {
      const blob = await getFileBlob(id);
      const url = URL.createObjectURL(blob);
      if (tab) {
        tab.location.replace(url);
      } else {
        const link = document.createElement('a');
        link.href = url;
        link.download = typeof download === 'string' ? download : id.split('/').pop();
        link.click();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      tab?.close();
      toast.error('Unable to open this file. Please try again.');
    }
  }

  return <a {...props} href={id ? '#' : source || undefined} download={id ? undefined : download} onClick={openFile}>{children}</a>;
}
