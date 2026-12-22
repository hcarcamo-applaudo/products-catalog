import ui from '../ui.module.css';

export function CatalogErrorMessage({ message, retry }: { message: string; retry?: () => void }) {
  return <div><p role="alert">{message}</p>{retry && <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={retry}>Reintentar</button>}</div>;
}
