export function ForbiddenResource({ message = 'Tu cuenta solo puede consultar productos.' }: { message?: string }) {
  return <>
    <h1>Acceso restringido</h1>
    <p role="alert">{message}</p>
  </>;
}
