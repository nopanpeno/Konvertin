const MARK = 'https://media.base44.com/images/public/6ad61b460a8f519d94382e4f/ab0ea52e0_logo-mark.png';
const WORDMARK = 'https://media.base44.com/images/public/6ad61b460a8f519d94382e4f/9cc55b4a1_logo.png';

export default function Logo({ lockup = true, className = '' }) {
  return <img src={lockup ? WORDMARK : MARK} alt="Konvertin" className={`h-10 w-auto ${className}`} />;
}