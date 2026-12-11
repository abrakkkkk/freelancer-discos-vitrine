export default function LogoLoja({ alt = '' }) {
  return (
    <>
      <img src="/logo.png" alt={alt} className="headerLogo logoTemaEscuro" />
      <img src="/logo-claro.png" alt={alt} className="headerLogo logoTemaClaro" />
    </>
  );
}
