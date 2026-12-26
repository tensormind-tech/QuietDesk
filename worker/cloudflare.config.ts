import { bindings, defineConfig, exports } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "quietdesk-ask",
		compatibilityDate: "2026-12-16",
		entrypoint,
		observability: {
			enabled: true,
			logs: { enabled: true },
			traces: { enabled: true, headSamplingRate: 0.05 },
			issues: { enabled: true },
		},
		env: {
			FIREBASE_PROJECT_ID: bindings.text("studygenie-ai-v1"),
			MAX_ASKS: bindings.text("5"),
			GROQ_MODEL: bindings.text("openai/gpt-oss-120b"),
			TURNSTILE_ACTION: bindings.text("ask_ai"),
			TURNSTILE_HOSTNAMES: bindings.text(
				"quietdesk-2026.web.app,quietdesk-2026.firebaseapp.com"
			),
			QUOTA: bindings.durableObject({
				worker: "quietdesk-ask",
				exportName: "QuotaStore",
			}),
		},
		exports: {
			QuotaStore: exports.durableObject({
				storage: "sqlite",
			}),
		},
	},
});
