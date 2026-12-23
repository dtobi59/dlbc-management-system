import react from 'eslint-plugin-react';
export default [
  {
    files: ['src/**/*.{js,jsx}'],
    plugins: { react },
    languageOptions: {
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: Object.fromEntries(
        'window document navigator location history URL URLSearchParams Blob fetch FormData setTimeout clearTimeout console alert confirm requestAnimationFrame localStorage'
          .split(' ')
          .map((g) => [g, 'readonly'])
      ),
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['error', { args: 'none', ignoreRestSiblings: true }],
      'react/jsx-uses-react': 'error',
      'react/jsx-uses-vars': 'error',
      'react/jsx-no-undef': 'error',
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
];
