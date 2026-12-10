import kakao from '../assets/kakao-login.svg'
import naver from '../assets/naver-login.png'
import google from '../assets/google-login.png'

const providers = [
  { name: '카카오', image: kakao },
  { name: '네이버', image: naver },
  { name: '구글', image: google },
] as const

export function SocialLoginIcons() {
  return <section className="social-login-icons" aria-labelledby="social-login-title">
    <h2 id="social-login-title">소셜 로그인하기</h2>
    <ul>{providers.map(({ name, image }) => <li key={name}><img src={image} alt={name} width="48" height="48" /></li>)}</ul>
  </section>
}
