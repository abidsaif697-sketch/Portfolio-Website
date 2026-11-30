// A client-side gate only: it keeps casual visitors out. The real protection for the
// live site is the GitHub token, which Publish requires and which is never in this code.
const PASSWORD_SHA256 = '11ca805422a2f5522cd70a726aea5ba64ca9b0b24c750cc8df0beecef920143a';
const KEY = 'portfolio_admin_session';

export async function checkPassword(password) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('') === PASSWORD_SHA256;
}

export const isSignedIn = () => sessionStorage.getItem(KEY) === '1';
export const signIn = () => sessionStorage.setItem(KEY, '1');
export const signOut = () => sessionStorage.removeItem(KEY);
