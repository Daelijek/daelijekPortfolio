import { Onest } from 'next/font/google';

// The site fonts (Chakra Petch, Plus Jakarta Sans) have no Cyrillic, so Russian and Kazakh
// case studies mixed two typefaces inside one sentence. Onest covers Latin, Russian and
// Kazakh, and is only loaded on case-study pages.
export const caseFont = Onest({
  subsets: ['latin', 'cyrillic'],
  display: 'swap',
});
