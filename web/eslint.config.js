import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import stylistic from '@stylistic/eslint-plugin';

const BLANK = /[ \t]/;
const ESLINT_DIRECTIVE = /^\s*eslint/;

const skipBlank = (text, i, step) => {
  const at = step < 0 ? i - 1 : i;
  return at >= 0 && at < text.length && BLANK.test(text[at]) ? skipBlank(text, i + step, step) : i;
};

const removalRange = (text, [start, end]) => {
  let [coreStart, coreEnd] = [start, end];
  let from = skipBlank(text, coreStart, -1);
  let to = skipBlank(text, coreEnd, 1);
  if (text[from - 1] === '{' && text[to] === '}') {
    [coreStart, coreEnd] = [from - 1, to + 1];
    from = skipBlank(text, coreStart, -1);
    to = skipBlank(text, coreEnd, 1);
  }
  const lineStart = from === 0 || text[from - 1] === '\n';
  const lineEnd = to === text.length || text[to] === '\r' || text[to] === '\n';
  if (!lineEnd) return [coreStart, to];
  if (!lineStart) return [from, to];
  if (text[to] === '\r') to++;
  if (text[to] === '\n') to++;
  return [from, to];
};

const noComments = {
  meta: { type: 'suggestion', fixable: 'code', messages: { banned: '주석은 쓰지 않습니다. 이름과 코드로 뜻을 드러내세요.' } },
  create(context) {
    const source = context.sourceCode;
    return {
      Program() {
        for (const comment of source.getAllComments()) {
          if (ESLINT_DIRECTIVE.test(comment.value)) continue;
          context.report({ loc: comment.loc, messageId: 'banned', fix: fixer => fixer.removeRange(removalRange(source.text, comment.range)) });
        }
      },
    };
  },
};

export default [
  { ignores: ['dist'] },
  js.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { '@stylistic': stylistic, local: { rules: { 'no-comments': noComments } } },
    rules: {
      '@stylistic/jsx-wrap-multilines': ['error', {
        return: 'parens-new-line',
        arrow: 'parens-new-line',
        declaration: 'parens-new-line',
        assignment: 'parens-new-line',
      }],
      '@stylistic/indent': ['error', 2],
      'local/no-comments': 'error',
      'no-restricted-syntax': ['error', {
        selector: "CallExpression[callee.name='useEffect'] > ArrowFunctionExpression[body.type!='BlockStatement']",
        message: 'useEffect 함수는 중괄호로 감싸 아무것도 돌려주지 않게 합니다. scrollTo처럼 Promise를 돌려주는 호출이 정리 함수로 넘어가면 화면이 깨집니다.',
      }],
    },
  },
];
