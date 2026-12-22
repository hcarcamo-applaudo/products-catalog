export function NotFoundMessage({ message = 'La página que buscas no existe.' }: { message?: string }) {
  return <>
    <h1>Página no encontrada</h1>
    <p role="alert">{message}</p>
  </>;
}
