import React from 'react';
import App from '../../src/App.jsx';
import { ToastProvider } from '../../src/components/Toast.jsx';
export { resolveMime, validateVideo, validateQr } from '../../src/lib/validation.js';
export { listPages, savePage, tokenFor, forgetPage } from '../../src/lib/creatorPages.js';
export const routes = ['/', '/create', '/success/abcdefghjkmn', '/manage/abcdefghjkmn', '/n/abcdefghjkmn', '/my', '/privacy', '/terms', '/nope'];
export const AppTree = () => React.createElement(ToastProvider, null, React.createElement(App));
export { useCreateNgaroling } from '../../src/hooks/useCreateNgaroling.js';
