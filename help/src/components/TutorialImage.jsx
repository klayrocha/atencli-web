import React, { useRef } from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';

/** Print de tutorial que abre ampliado ao clicar (dialog nativo, fecha com Esc, botão ou clique fora). */
export default function TutorialImage({ src, alt, caption }) {
  const dialog = useRef(null);
  const url = useBaseUrl(src);
  const open = () => dialog.current?.showModal();
  const close = () => dialog.current?.close();

  return (
    <figure className="tutorial-image">
      <button type="button" className="tutorial-image__trigger" onClick={open} aria-label={`Ampliar imagem: ${alt}`}>
        <img src={url} alt={alt} loading="lazy" />
        <span className="tutorial-image__hint" aria-hidden="true">Toque para ampliar</span>
      </button>
      {caption && <figcaption>{caption}</figcaption>}
      <dialog ref={dialog} className="tutorial-image__dialog" onClick={event => event.target === dialog.current && close()}>
        <button type="button" className="tutorial-image__close" onClick={close} aria-label="Fechar imagem ampliada">×</button>
        <img src={url} alt={alt} />
      </dialog>
    </figure>
  );
}
