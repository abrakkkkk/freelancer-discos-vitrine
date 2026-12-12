export default function LogoLoja({ alt = '' }) {
  return (
    <>
      <img src="/logo.png" alt={alt} width={63} height={38} className="headerLogo logoTemaEscuro" />
      <img src="/logo-claro.png" alt={alt} width={63} height={38} className="headerLogo logoTemaClaro" />
    </>
  );
}
