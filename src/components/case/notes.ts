// Engineering notes per case study. Each line must be verifiable in the project's repository;
// projects without an entry simply render no notes.
export const PROJECT_NOTES: Record<string, string[]> = {
  'finance-management-app': ['JWT & bcrypt • OAuth2 password flow', 'FastAPI async • Swagger / OpenAPI docs'],
  rolesieve: ['Official dev.hh.ru API • 429 / Retry-After backoff', 'FastAPI + Redis / RQ job queue'],
  'opengov-kz': ['MSW mock API layer', 'i18next • KZ / RU / EN'],
  'berik-zhunusbek': ['Zero runtime dependencies', 'HTML5 • CSS3 • Vanilla JS'],
};
