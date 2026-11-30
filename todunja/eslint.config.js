import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import vueTsEslintConfig from '@vue/eslint-config-typescript'

export default [
	{ignores: ['dist/**', 'src/api/generated/**']},
	js.configs.recommended,
	...pluginVue.configs['flat/recommended'],
	...vueTsEslintConfig(),
	{
		rules: {
			'quotes': ['error', 'single'],
			'comma-dangle': ['error', 'always-multiline'],
			'semi': ['error', 'never'],
			'indent': ['error', 'tab', {SwitchCase: 1}],
			'vue/multi-word-component-names': 'off',
			'vue/html-indent': ['error', 'tab'],
			'vue/component-api-style': ['error', ['script-setup']],
			'vue/define-macros-order': 'error',
			'vue/padding-line-between-blocks': 'error',
			'vue/v-on-event-hyphenation': ['warn', 'never', {autofix: true}],
			'vue/attribute-hyphenation': ['warn', 'never'],
		},
	},
	{
		// Task descriptions are server-provided HTML; this component sanitizes them with DOMPurify.
		files: ['src/features/tasks/TaskDetail.vue', 'src/features/tasks/TaskComments.vue'],
		rules: {'vue/no-v-html': 'off'},
	},
]
