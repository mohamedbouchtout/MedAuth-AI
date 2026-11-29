import logo from '../assets/medauth-logo.png';

export function MedAuthLogo() {
  return (
    <span className="medauth-logo">
      <img src={logo} alt="MedAuth AI" width={960} height={600} />
    </span>
  );
}
