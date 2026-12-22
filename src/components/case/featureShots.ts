// Which gallery frame illustrates which feature: slug -> gallery ids, in the order of
// `walkthrough.features`. The screenshots are the same in every locale, so the mapping
// lives here and not in the dictionaries. Without an entry, features render as text only.
export const FEATURE_SHOTS: Record<string, string[]> = {
  // Budgets, accounts & transactions, analytics.
  'finance-management-app': ['03', '02', '04'],
  // Two sampling modes, NLP pipeline, results dashboard.
  rolesieve: ['02', '03', '07'],
  // Language switch in the header, news served by the mock layer, project registry.
  'opengov-kz': ['01', '08', '07'],
};
