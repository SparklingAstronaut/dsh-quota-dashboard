window.__ModuleLoader__.load({
	id: "dsh-quota-dashboard",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		/**
		 * dsh-quota-dashboard — Client half.
		 *
		 * A compact pill on the right edge and a drawer that reads everything
		 * from /dsh-quota-dashboard/* on the Host. No secret ever reaches this file.
		 */

		const BUILD = "0.2.5";
		const API = "/dsh-quota-dashboard";
		const NS = "dsh-quota-dashboard";
		const BADGE_MS = 120_000;

		const MODEL_LABELS = {
			"deepseek-v4.1-flash": "DeepSeek V4.1 Flash",
			"deepseek-v4-flash": "DeepSeek V4 Flash",
			"deepseek-v4-pro": "DeepSeek V4 Pro",
			"deepseek-flash": "DeepSeek Flash",
			"deepseek-reasoner": "DeepSeek Reasoner",
			"glm-5.3-flash": "GLM-5.3 Flash",
			"glm-5.3": "GLM-5.3",
			"mimo-v2.6-flash": "MiMo V2.6 Flash",
			"mimo-v2.6-pro": "MiMo V2.6 Pro",
			"kimi-k3": "Kimi K3",
			"kimi-k3.1-pro": "Kimi K3.1 Pro",
			"qwen3.8-max": "Qwen3.8 Max",
			"qwen3.8-flash": "Qwen3.8 Flash",
			"minimax-m3.1-flash": "MiniMax M3.1 Flash",
			"minimax-m3": "MiniMax M3",
			"grok-4.7": "Grok 4.7",
			"gpt-6-luna": "GPT 6 Luna",
			"gpt-5.6-luna": "GPT 5.6 Luna",
			"claude-haiku-5-5": "Claude Haiku 5.5",
			"gemini-4-argon": "Gemini 4 Argon",
			"hy4": "Hy4",
			"hy3": "Hy3",
		};

		const CSS = `
.dsh-q-fab,.dsh-q-panel{
--q-bg:var(--dsw-alias-bg-layer-2,#242428);
--q-bg-3:var(--dsw-alias-bg-layer-3,rgba(0,0,0,.22));
--q-border:var(--dsw-alias-border-l2,rgba(255,255,255,.12));
--q-text:var(--dsw-alias-label-primary,#f2f2f2);
--q-muted:var(--dsw-alias-label-secondary,#b9b9b9);
--q-faint:var(--dsw-alias-label-tertiary,#8d8d8d);
--q-blue:#4d6bfe;
--q-teal:#2dd4bf;
--q-green:#4ade80;
--q-amber:#f0b429;
--q-red:#f87171;
}
.dsh-q-fab{position:fixed;right:14px;bottom:132px;z-index:2147482600;display:flex;align-items:center;justify-content:center;gap:0;min-width:34px;max-width:34px;height:34px;padding:0;border-radius:17px;border:1px solid var(--q-border);background:var(--q-bg);color:var(--q-muted);font:inherit;font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1;cursor:pointer;overflow:hidden;box-sizing:border-box;box-shadow:0 4px 14px rgba(0,0,0,.28);opacity:.72;transition:max-width 180ms ease,padding 180ms ease,gap 180ms ease,opacity 120ms ease,transform 120ms ease,border-color 120ms ease;backdrop-filter:blur(10px)}
.dsh-q-fab:hover,.dsh-q-fab:focus-visible{justify-content:flex-start;max-width:190px;padding:0 11px 0 7px;gap:6px;opacity:1;transform:translateY(-1px)}
.dsh-q-fab:focus-visible{outline:2px solid var(--q-blue);outline-offset:2px}
.dsh-q-fab[data-tone=warn]{color:var(--q-amber);border-color:rgba(240,180,41,.45)}
.dsh-q-fab[data-tone=critical]{color:var(--q-red);border-color:rgba(248,113,113,.55)}
.dsh-q-fab-icon{display:flex;align-items:center;justify-content:center;width:20px;height:20px;flex:0 0 auto;color:currentColor;background:none;border-radius:0;transition:opacity 120ms ease}
.dsh-q-fab[data-loading=true] .dsh-q-fab-icon{opacity:.6}
.dsh-q-fab-text{max-width:0;opacity:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;transition:max-width 180ms ease,opacity 120ms ease}
.dsh-q-fab:hover .dsh-q-fab-text,.dsh-q-fab:focus-visible .dsh-q-fab-text{max-width:128px;opacity:1}
.dsh-q-fab-dot{width:6px;height:6px;border-radius:50%;background:var(--q-red);display:none;box-shadow:0 0 0 2px rgba(248,113,113,.18)}
.dsh-q-fab:hover[data-tone=critical] .dsh-q-fab-dot,.dsh-q-fab:focus-visible[data-tone=critical] .dsh-q-fab-dot{display:block}
.dsh-q-fab-spin{display:none;width:10px;height:10px;border-radius:50%;border:1.5px solid rgba(255,255,255,.18);border-top-color:var(--q-blue);animation:dsh-q-spin .7s linear infinite}
.dsh-q-fab:hover[data-loading=true] .dsh-q-fab-spin,.dsh-q-fab:focus-visible[data-loading=true] .dsh-q-fab-spin{display:block}

.dsh-q-panel{position:fixed;right:14px;bottom:176px;z-index:2147482700;width:min(424px,calc(100vw - 28px));max-height:min(78vh,calc(100vh - 194px),720px);display:flex;flex-direction:column;overflow:hidden;border-radius:16px;border:1px solid var(--q-border);background:var(--q-bg);color:var(--q-text);box-shadow:0 20px 60px rgba(0,0,0,.48);backdrop-filter:blur(18px);font:inherit;font-size:12px;line-height:1.45;animation:dsh-q-in 160ms ease-out}
.dsh-q-panel:focus{outline:none}
@keyframes dsh-q-in{from{opacity:0;transform:translateY(8px) scale(.99)}to{opacity:1;transform:none}}
@keyframes dsh-q-spin{to{transform:rotate(360deg)}}
.dsh-q-head{display:flex;align-items:center;gap:9px;padding:12px 14px 10px;border-bottom:1px solid var(--q-border)}
.dsh-q-brand-mark{display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:10px;background:linear-gradient(135deg,var(--q-blue) 0%,#7c8cff 55%,var(--q-teal) 100%);color:#fff;font-size:14px;font-weight:700;flex:0 0 auto;box-shadow:0 4px 12px rgba(77,107,254,.28)}
.dsh-q-brand{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1}
.dsh-q-title{font-size:13px;font-weight:650;letter-spacing:.01em;line-height:1.25}
.dsh-q-sub{font-size:10px;color:var(--q-faint);line-height:1.3;display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.dsh-q-current{display:inline-flex;align-items:center;gap:4px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--q-muted);font-size:10px}
.dsh-q-current::before{content:"";width:5px;height:5px;border-radius:50%;background:var(--q-teal);flex:0 0 auto}
.dsh-q-head-actions{display:flex;align-items:center;gap:2px;flex:0 0 auto}
.dsh-q-iconbtn{display:flex;align-items:center;justify-content:center;width:27px;height:27px;border:none;border-radius:8px;background:transparent;color:var(--q-faint);font:inherit;font-size:15px;line-height:1;cursor:pointer;padding:0}
.dsh-q-iconbtn:hover{background:rgba(255,255,255,.07);color:var(--q-text)}
.dsh-q-iconbtn[data-spin=true]{animation:dsh-q-spin .8s linear infinite}
.dsh-q-tabs{display:flex;gap:2px;padding:6px 10px;border-bottom:1px solid var(--q-border);flex:0 0 auto}
.dsh-q-tab{position:relative;border:none;background:transparent;color:var(--q-faint);font:inherit;font-size:11.5px;font-weight:550;padding:5px 10px;border-radius:7px;cursor:pointer;display:flex;align-items:center;gap:5px;white-space:nowrap}
.dsh-q-tab:hover{color:var(--q-muted)}
.dsh-q-tab[data-active=true]{background:rgba(255,255,255,.07);color:var(--q-text)}
.dsh-q-tab-dot{width:5px;height:5px;border-radius:50%;background:var(--q-red);display:none}
.dsh-q-tab[data-alert=true] .dsh-q-tab-dot{display:block}
.dsh-q-body{display:flex;flex-direction:column;gap:10px;padding:12px 14px;overflow:auto;min-height:0;flex:1}
.dsh-q-provider-list{display:flex;flex-direction:column;gap:10px}
.dsh-q-body::-webkit-scrollbar{width:8px}
.dsh-q-body::-webkit-scrollbar-thumb{background:rgba(255,255,255,.14);border-radius:8px;border:2px solid transparent;background-clip:padding-box}
.dsh-q-card{border:1px solid var(--q-border);border-radius:12px;background:var(--q-bg-3);padding:14px;min-width:0}
.dsh-q-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap}
.dsh-q-card-title{font-size:10.5px;color:var(--q-faint);letter-spacing:.03em;text-transform:uppercase;display:flex;align-items:center;gap:5px}
.dsh-q-card-title svg{opacity:.8}
.dsh-q-go-account-title{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.dsh-q-go-account-name{font-size:13px;font-weight:650;color:var(--q-text);letter-spacing:0;text-transform:none;overflow-wrap:anywhere}
.dsh-q-go-pool-title{font-size:11.5px;font-weight:650;color:var(--q-text);letter-spacing:0;text-transform:none}
.dsh-q-go-account-meters .dsh-q-mini-value{font-size:11.5px}
.dsh-q-go-meter-reset{font-size:9px;color:var(--q-faint);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.dsh-q-amount{font-size:38px;font-weight:650;letter-spacing:-.03em;line-height:1.05;font-variant-numeric:tabular-nums;display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}
.dsh-q-amount[data-tone=critical]{color:var(--q-red)}
.dsh-q-amount[data-tone=warn]{color:var(--q-amber)}
.dsh-q-amount small{font-size:11px;font-weight:500;color:var(--q-faint);letter-spacing:0}
.dsh-q-balance-grid{display:flex;justify-content:space-between;align-items:flex-end;gap:12px}
.dsh-q-balance-col{min-width:0}
.dsh-q-balance-col[data-align=right]{margin-left:auto}
.dsh-q-balance-label{font-size:11px;color:var(--q-faint);line-height:1.2;margin-bottom:3px;white-space:nowrap}
.dsh-q-balance-value{font-size:34px;font-weight:650;letter-spacing:-.03em;line-height:1.05;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-q-balance-value[data-tone=critical]{color:var(--q-red)}
.dsh-q-balance-value[data-tone=warn]{color:var(--q-amber)}
.dsh-q-stats{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
.dsh-q-stat{min-width:0}
.dsh-q-stat-value{font-size:24px;font-weight:650;color:var(--q-text);letter-spacing:-.02em;line-height:1.12;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-q-stat-label{font-size:10px;color:var(--q-faint);margin-top:2px;white-space:nowrap}
.dsh-q-subline{font-size:10.5px;color:var(--q-faint);line-height:1.45;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.dsh-q-balance-meta{display:flex;align-items:baseline;gap:14px;margin-top:8px;font-size:11px;color:var(--q-faint);flex-wrap:wrap}
.dsh-q-balance-meta b{font-size:13px;color:var(--q-muted);font-weight:600;font-variant-numeric:tabular-nums;margin-left:3px}
.dsh-q-pill{font-size:9.5px;padding:1px 7px;border-radius:999px;border:1px solid var(--q-border);color:var(--q-faint);white-space:nowrap;line-height:1.6}
.dsh-q-pill[data-tone=ok]{color:var(--q-green);border-color:rgba(74,222,128,.4);background:rgba(74,222,128,.08)}
.dsh-q-pill[data-tone=warn]{color:var(--q-amber);border-color:rgba(240,180,41,.4);background:rgba(240,180,41,.08)}
.dsh-q-pill[data-tone=critical]{color:var(--q-red);border-color:rgba(248,113,113,.42);background:rgba(248,113,113,.08)}
.dsh-q-pill[data-tone=accent]{color:#aeb9ff;border-color:rgba(77,107,254,.42);background:rgba(77,107,254,.1)}
.dsh-q-rows{display:flex;flex-direction:column;gap:5px;margin-top:9px}
.dsh-q-row{display:flex;align-items:center;justify-content:space-between;gap:10px;color:var(--q-muted);font-size:11.5px;min-width:0}
.dsh-q-row>span:first-child{color:var(--q-faint);flex:0 0 auto}
.dsh-q-row>b{font-weight:600;color:var(--q-text);font-variant-numeric:tabular-nums;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-q-note{font-size:10.5px;line-height:1.5;color:var(--q-faint);padding:1px 2px}
.dsh-q-note[data-tone=warn]{color:var(--q-amber)}
.dsh-q-note[data-tone=critical]{color:var(--q-red)}
.dsh-q-warning{display:flex;gap:7px;align-items:flex-start;padding:8px 10px;border-radius:9px;border:1px solid rgba(248,113,113,.3);background:rgba(248,113,113,.08);color:#ffb4b4;font-size:10.5px;line-height:1.5}
.dsh-q-warning[data-tone=warn]{border-color:rgba(240,180,41,.3);background:rgba(240,180,41,.08);color:#ffd58a}
.dsh-q-warning b{font-weight:650}
.dsh-q-calib{display:flex;gap:6px;align-items:flex-start;padding:7px 9px;border-radius:9px;border:1px solid rgba(45,212,191,.28);background:rgba(45,212,191,.07);color:#a7f3e8;font-size:10px;line-height:1.5}
.dsh-q-calib b{color:#d5fff8;font-weight:650}
.dsh-q-source{font-size:9px;padding:0 5px;border-radius:999px;border:1px solid var(--q-border);color:var(--q-faint);white-space:nowrap;line-height:1.6}
.dsh-q-source[data-kind=auto]{color:#7de8d8;border-color:rgba(45,212,191,.4);background:rgba(45,212,191,.08)}
.dsh-q-source[data-kind=manual]{color:#ffd58a;border-color:rgba(240,180,41,.4);background:rgba(240,180,41,.08)}
.dsh-q-source[data-kind=default]{color:var(--q-faint)}
.dsh-q-pool{display:flex;align-items:baseline;gap:5px;font-size:10px;color:var(--q-faint);flex-wrap:wrap}
.dsh-q-toolbar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.dsh-q-seg{display:inline-flex;padding:2px;border-radius:8px;background:rgba(0,0,0,.2);border:1px solid var(--q-border);gap:2px}
.dsh-q-seg button{border:none;background:transparent;color:var(--q-faint);font:inherit;font-size:10.5px;line-height:1.4;padding:3px 8px;border-radius:6px;cursor:pointer;white-space:nowrap}
.dsh-q-seg button:hover{color:var(--q-muted)}
.dsh-q-seg button[data-active=true]{background:rgba(255,255,255,.1);color:var(--q-text);box-shadow:0 1px 2px rgba(0,0,0,.2)}
.dsh-q-custom{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:7px}
.dsh-q-date{border:1px solid var(--q-border);border-radius:7px;background:rgba(0,0,0,.18);color:var(--q-text);font:inherit;font-size:10.5px;padding:3px 6px;color-scheme:dark;min-width:0}
.dsh-q-link{border:none;background:none;color:#9fb0ff;font:inherit;font-size:10.5px;cursor:pointer;padding:0;text-decoration:none}
.dsh-q-link:hover{text-decoration:underline}
.dsh-q-chart{position:relative;height:150px;display:flex;align-items:stretch;gap:4px;padding:6px 2px 18px;margin-top:6px;border-bottom:1px solid var(--q-border)}
.dsh-q-col{position:relative;flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:0;cursor:default}
.dsh-q-bar{width:100%;max-width:24px;min-height:2px;border-radius:4px 4px 2px 2px;background:linear-gradient(180deg,var(--q-blue),rgba(77,107,254,.28));transition:height 220ms ease,filter 120ms ease;box-shadow:0 0 0 1px rgba(77,107,254,.08) inset}
.dsh-q-col:hover .dsh-q-bar{filter:brightness(1.2)}
.dsh-q-col[data-zero=true] .dsh-q-bar{background:rgba(255,255,255,.1);min-height:2px;box-shadow:none}
.dsh-q-col[data-today=true] .dsh-q-bar{background:linear-gradient(180deg,#7c8cff,rgba(124,140,255,.3))}
.dsh-q-x{position:absolute;bottom:-16px;left:50%;transform:translateX(-50%);font-size:8.5px;color:var(--q-faint);white-space:nowrap;font-variant-numeric:tabular-nums}
.dsh-q-tip{position:absolute;z-index:6;padding:7px 9px;border-radius:8px;background:var(--q-bg);border:1px solid var(--q-border);box-shadow:0 8px 24px rgba(0,0,0,.35);font-size:10px;line-height:1.5;color:var(--q-muted);pointer-events:none;transform:translate(-50%,-100%);white-space:nowrap;max-width:220px}
.dsh-q-tip b{display:block;color:var(--q-text);font-size:10.5px;margin-bottom:2px}
.dsh-q-tip span{display:flex;justify-content:space-between;gap:14px}
.dsh-q-tip strong{color:var(--q-text);font-weight:600}
.dsh-q-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;height:120px;color:var(--q-faint);font-size:11px;text-align:center}
.dsh-q-table{display:flex;flex-direction:column;gap:4px;margin-top:8px}
.dsh-q-tr{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:center;font-size:11px;color:var(--q-muted);padding:2px 0}
.dsh-q-tr[data-head=true]{color:var(--q-faint);font-size:9.5px;border-bottom:1px solid var(--q-border);padding-bottom:4px}
.dsh-q-tr>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-q-tr>span:nth-child(2),.dsh-q-tr>span:nth-child(3){text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.dsh-q-tr[data-head=true]>span:nth-child(2),.dsh-q-tr[data-head=true]>span:nth-child(3){text-align:right}
.dsh-q-meter{height:7px;border-radius:999px;background:rgba(255,255,255,.08);overflow:hidden;margin:7px 0 4px}
.dsh-q-meter-fill{height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--q-blue),#7c8cff);transition:width 260ms ease}
.dsh-q-meter[data-tone=warn] .dsh-q-meter-fill{background:linear-gradient(90deg,#f0b429,#fb923c)}
.dsh-q-meter[data-tone=critical] .dsh-q-meter-fill{background:linear-gradient(90deg,#f87171,#ef4444)}
.dsh-q-meter-row{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:10px;color:var(--q-faint);font-variant-numeric:tabular-nums}
.dsh-q-mini{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:9px}
.dsh-q-mini>div{padding:7px 8px;border-radius:8px;background:rgba(0,0,0,.16);border:1px solid var(--q-border);min-width:0}
.dsh-q-mini-label{display:flex;justify-content:space-between;gap:6px;font-size:9.5px;color:var(--q-faint);margin-bottom:4px;white-space:nowrap}
.dsh-q-mini-value{font-size:13px;font-weight:600;color:var(--q-text);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-q-mini-bar{height:4px;border-radius:999px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:5px}
.dsh-q-mini-bar i{display:block;height:100%;border-radius:inherit;background:var(--q-teal)}
.dsh-q-model{display:flex;flex-direction:column;gap:5px;padding:9px 10px;border:1px solid var(--q-border);border-radius:10px;background:rgba(0,0,0,.12);min-width:0}
.dsh-q-model[data-current=true]{border-color:rgba(45,212,191,.42);background:rgba(45,212,191,.06)}
.dsh-q-model-head{display:flex;align-items:center;gap:6px;min-width:0}
.dsh-q-model-name{font-size:11.5px;font-weight:600;color:var(--q-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
.dsh-q-model-nums{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-variant-numeric:tabular-nums}
.dsh-q-model-left{font-size:20px;font-weight:650;color:var(--q-text);letter-spacing:-.02em}
.dsh-q-model-left[data-tone=warn]{color:var(--q-amber)}
.dsh-q-model-left[data-tone=critical]{color:var(--q-red)}
.dsh-q-model-used{font-size:9.5px;color:var(--q-faint);white-space:nowrap}
.dsh-q-model-bar{height:4px;border-radius:999px;background:rgba(255,255,255,.08);overflow:hidden}
.dsh-q-model-bar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--q-blue),#7c8cff)}
.dsh-q-model[data-tone=warn] .dsh-q-model-bar i{background:linear-gradient(90deg,#f0b429,#fb923c)}
.dsh-q-model[data-tone=critical] .dsh-q-model-bar i{background:linear-gradient(90deg,#f87171,#ef4444)}
.dsh-q-details{margin-top:2px}
.dsh-q-details summary{cursor:pointer;color:var(--q-faint);font-size:10px;padding:3px 2px;list-style:none}
.dsh-q-details summary::-webkit-details-marker{display:none}
.dsh-q-details summary::before{content:"▸ ";color:var(--q-faint)}
.dsh-q-details[open] summary::before{content:"▾ "}
.dsh-q-fields{display:flex;flex-direction:column;gap:8px}
.dsh-q-field{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:11px;color:var(--q-muted);min-width:0}
.dsh-q-field>label{flex:1;min-width:0;line-height:1.4}
.dsh-q-field select,.dsh-q-field input[type=text],.dsh-q-field input[type=number]{max-width:178px;min-width:0;border:1px solid var(--q-border);border-radius:7px;background:rgba(0,0,0,.2);color:var(--q-text);font:inherit;font-size:10.5px;padding:4px 7px;outline:none}
.dsh-q-field select:focus,.dsh-q-field input:focus{border-color:rgba(77,107,254,.6)}
.dsh-q-field input[type=checkbox]{width:15px;height:15px;accent-color:var(--q-blue);margin:0}
.dsh-q-subhead{font-size:10px;color:var(--q-faint);text-transform:uppercase;letter-spacing:.04em;margin:4px 0 2px}
.dsh-q-actions{display:flex;justify-content:flex-end;gap:7px;flex-wrap:wrap;margin-top:2px}
.dsh-q-btn{border:1px solid var(--q-border);border-radius:8px;background:transparent;color:var(--q-text);font:inherit;font-size:11px;line-height:1.4;padding:5px 11px;cursor:pointer;white-space:nowrap}
.dsh-q-btn:hover{background:rgba(255,255,255,.07)}
.dsh-q-btn:disabled{opacity:.45;cursor:not-allowed}
.dsh-q-btn[data-kind=primary]{background:var(--q-blue);border-color:transparent;color:#fff}
.dsh-q-btn[data-kind=primary]:hover{filter:brightness(1.08)}
.dsh-q-btn[data-kind=danger]{color:#ffb4b4;border-color:rgba(248,113,113,.35)}
.dsh-q-btn[data-kind=danger]:hover{background:rgba(248,113,113,.1)}
.dsh-q-credentials{display:flex;flex-wrap:wrap;gap:8px 14px;margin-top:10px;padding-top:10px;border-top:1px solid var(--q-border)}
.dsh-q-cred{display:flex;align-items:center;gap:6px;font-size:10.5px;color:var(--q-muted);padding:2px 0}
.dsh-q-cred i{width:6px;height:6px;border-radius:50%;background:var(--q-faint);flex:0 0 auto}
.dsh-q-cred[data-ok=true] i{background:var(--q-green);box-shadow:0 0 0 2px rgba(74,222,128,.14)}
.dsh-q-cred[data-ok=false] i{background:var(--q-red);box-shadow:0 0 0 2px rgba(248,113,113,.12)}
.dsh-q-go-admin{margin-top:12px;padding-top:11px;border-top:1px solid var(--q-border)}
.dsh-q-go-admin>.dsh-q-note{margin:4px 0 0}
.dsh-q-go-account-admin{display:flex;flex-direction:column;gap:7px;padding:9px 10px;border:1px solid var(--q-border);border-radius:10px;background:rgba(0,0,0,.13);margin-top:8px}
.dsh-q-go-admin-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.dsh-q-go-admin-row input[type=text],.dsh-q-go-admin-row input[type=password]{flex:1 1 140px;min-width:0;border:1px solid var(--q-border);border-radius:7px;background:rgba(0,0,0,.2);color:var(--q-text);font:inherit;font-size:10.5px;padding:4px 7px;outline:none}
.dsh-q-go-admin-row input:focus{border-color:rgba(77,107,254,.6)}
.dsh-q-go-admin-status{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.dsh-q-foot{display:flex;align-items:center;justify-content:flex-start;gap:8px;padding:7px 14px;border-top:1px solid var(--q-border);color:var(--q-faint);font-size:10px;flex:0 0 auto}
.dsh-q-foot-left{display:flex;align-items:center;gap:6px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-q-foot-right{display:flex;align-items:center;gap:8px;flex:0 0 auto}
.dsh-q-toast{position:absolute;left:14px;right:14px;bottom:42px;z-index:8;padding:8px 11px;border-radius:9px;border:1px solid rgba(74,222,128,.35);background:rgba(20,30,24,.96);color:#b9f6ce;font-size:10.5px;box-shadow:0 8px 24px rgba(0,0,0,.35);animation:dsh-q-in 140ms ease-out}
.dsh-q-toast[data-tone=error]{border-color:rgba(248,113,113,.4);background:rgba(38,18,20,.96);color:#ffc2c2}
.dsh-q-skeleton{display:flex;flex-direction:column;gap:10px}
.dsh-q-sk{border-radius:12px;background:linear-gradient(90deg,rgba(255,255,255,.045),rgba(255,255,255,.09),rgba(255,255,255,.045));background-size:200% 100%;animation:dsh-q-shimmer 1.2s ease-in-out infinite}
@keyframes dsh-q-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
.dsh-q-spinner{width:14px;height:14px;border-radius:50%;border:2px solid rgba(255,255,255,.12);border-top-color:var(--q-blue);animation:dsh-q-spin .8s linear infinite;margin:2px auto}
.dsh-q-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@media (max-width:640px){
.dsh-q-fab{right:10px;bottom:124px}
.dsh-q-panel{right:8px;left:8px;width:auto;bottom:168px;max-height:min(76vh,calc(100vh - 182px))}
.dsh-q-amount{font-size:30px}
.dsh-q-balance-value{font-size:27px}
}
@media (prefers-reduced-motion:reduce){
.dsh-q-panel,.dsh-q-fab,.dsh-q-bar,.dsh-q-meter-fill,.dsh-q-sk{animation:none;transition:none}
}
`;

		const state = {
			open: false,
			tab: "deepseek",
			range: "7d",
			metric: "cost",
			customFrom: "",
			customTo: "",
			currency: null,
			view: null,
			viewAt: 0,
			badge: null,
			badgeAt: 0,
			loading: false,
			badgeLoading: false,
			error: null,
			config: null,
			currentModel: null,
			toast: "",
			toastTone: "ok",
			toastTimer: 0,
			root: null,
			fab: null,
			badgeTimer: 0,
			overviewTimer: 0,
			onOutside: null,
			onKey: null,
			onVisible: null,
			applied: false,
		};

		function el(tag, props, children) {
			const node = document.createElement(tag);
			if (props) {
				for (const [key, value] of Object.entries(props)) {
					if (value === undefined || value === null || value === false) continue;
					if (key === "class") node.className = value;
					else if (key === "dataset") Object.assign(node.dataset, value);
					else if (key === "text") node.textContent = String(value);
					else if (key === "style") node.setAttribute("style", String(value));
					else if (key === "onClick") node.addEventListener("click", value);
					else if (key === "onChange") node.addEventListener("change", value);
					else if (key === "onInput") node.addEventListener("input", value);
					else node.setAttribute(key, value === true ? "" : String(value));
				}
			}
			for (const child of children ?? []) {
				if (child === null || child === undefined || child === false) continue;
				node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
			}
			return node;
		}

		function svgIcon(path, size) {
			const ns = "http://www.w3.org/2000/svg";
			const svg = document.createElementNS(ns, "svg");
			svg.setAttribute("width", String(size ?? 13));
			svg.setAttribute("height", String(size ?? 13));
			svg.setAttribute("viewBox", "0 0 24 24");
			svg.setAttribute("fill", "none");
			svg.setAttribute("stroke", "currentColor");
			svg.setAttribute("stroke-width", "2");
			svg.setAttribute("stroke-linecap", "round");
			svg.setAttribute("stroke-linejoin", "round");
			svg.setAttribute("aria-hidden", "true");
			const node = document.createElementNS(ns, "path");
			node.setAttribute("d", path);
			svg.appendChild(node);
			return svg;
		}

		const ICONS = {
			wallet: "M3 7.5A2.5 2.5 0 0 1 5.5 5H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5.5A2.5 2.5 0 0 1 3 16.5v-9Z M3 9h18 M16 13h2",
			refresh: "M21 12a9 9 0 1 1-2.64-6.36 M21 3v6h-6",
			close: "M18 6 6 18 M6 6l12 12",
			chart: "M4 19V5 M4 19h16 M8 16v-5 M12 16V8 M16 16v-3",
			info: "M12 16v-5 M12 8h.01 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
		};

		function fmtMoney(value, currency, plain) {
			const n = Number(value);
			if (!Number.isFinite(n)) return "—";
			const abs = Math.abs(n);
			const body =
				abs > 0 && abs < 0.01
					? "<0.01"
					: abs.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
			const symbol = currency === "USD" ? "$" : currency === "CNY" ? "¥" : currency === "EUR" ? "€" : currency === "JPY" ? "¥" : currency === "GBP" ? "£" : currency || "";
			const sign = n < 0 ? "-" : "";
			if (plain) return sign + body;
			return `${symbol}${sign}${body}`;
		}

		function fmtTokens(value) {
			const n = Number(value);
			if (!Number.isFinite(n)) return "—";
			if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
			if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
			if (n >= 1e4) return (n / 1e4).toFixed(1) + "K";
			return Math.round(n).toLocaleString("zh-CN");
		}

		function fmtCount(value) {
			const n = Number(value);
			if (!Number.isFinite(n)) return "—";
			return Math.round(n).toLocaleString("zh-CN");
		}

		function fmtPercent(value) {
			const n = Number(value);
			if (!Number.isFinite(n)) return "—";
			if (n >= 100) return "100%";
			if (n > 0 && n < 1) return "<1%";
			return `${Math.round(n)}%`;
		}

		function fmtDateTime(value) {
			if (!value) return "—";
			try {
				return new Date(value).toLocaleString("zh-CN", {
					month: "2-digit",
					day: "2-digit",
					hour: "2-digit",
					minute: "2-digit",
					hour12: false,
				});
			} catch {
				return "—";
			}
		}

		function fmtTime(value) {
			try {
				return new Date(value).toLocaleTimeString("zh-CN", { hour12: false });
			} catch {
				return "";
			}
		}

		function dayLabel(date) {
			return typeof date === "string" && date.length >= 10 ? date.slice(5) : "";
		}

		function todayKey() {
			const d = new Date();
			return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
		}

		function isoDay(offsetDays) {
			const d = new Date();
			d.setDate(d.getDate() + offsetDays);
			return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
		}

		function modelLabel(id) {
			return MODEL_LABELS[id] ?? id ?? "—";
		}

		function toneForPercent(percent) {
			if (percent >= 90) return "critical";
			if (percent >= 70) return "warn";
			return "ok";
		}

		function ensureStyle() {
			if (document.querySelector('style[data-plugin-css="' + NS + '"]') !== null) return;
			const tag = document.createElement("style");
			tag.dataset.plugin = NS;
			tag.dataset.pluginCss = NS;
			tag.textContent = CSS;
			document.head.appendChild(tag);
		}

		async function api(pathName, options) {
			const response = await fetch(API + pathName, {
				cache: "no-store",
				headers: { "content-type": "application/json" },
				...options,
			});
			const body = await response.json().catch(() => ({}));
			if (!response.ok) throw new Error(body?.error ?? `HTTP ${response.status}`);
			return body;
		}

		function tzParam() {
			return String(-new Date().getTimezoneOffset() * 60);
		}

		function activeCurrency() {
			const usage = state.view?.deepseek?.usage;
			if (!usage?.ok) return "CNY";
			const list = Array.isArray(usage.currencies) ? usage.currencies : [];
			if (state.currency && list.includes(state.currency)) return state.currency;
			return usage.primaryCurrency ?? list[0] ?? "CNY";
		}

		function toast(message, tone) {
			state.toast = String(message);
			state.toastTone = tone === "error" ? "error" : "ok";
			if (state.toastTimer) window.clearTimeout(state.toastTimer);
			state.toastTimer = window.setTimeout(() => {
				state.toast = "";
				state.toastTimer = 0;
				render();
			}, 2200);
			render();
		}

		//#region badge

		function currentProviderKey() {
			const current = state.currentModel;
			if (!current) return null;
			const provider = String(current.provider ?? "").toLowerCase();
			if (current.isGo === true || provider.includes("opencode")) return "go";
			if (current.isGlm === true || /zai|zhipu|glm|bigmodel/.test(provider)) return "glm";
			if (current.isMimo === true || /xiaomi|mimo/.test(provider)) return "mimo";
			if (current.isDeepSeek === true || provider.includes("deepseek")) return "deepseek";
			const model = String(current.model ?? "").toLowerCase();
			if (model.includes("glm")) return "glm";
			if (model.includes("mimo")) return "mimo";
			if (model.includes("deepseek")) return "deepseek";
			return null;
		}

		function providerTone(key) {
			const badge = state.badge;
			if (!badge) return "ok";
			if (key === "deepseek") return badge.deepseekCritical === true ? "critical" : "ok";
			if (key === "go") return badge.goCritical === true ? "critical" : badge.goWarn === true ? "warn" : "ok";
			if (key === "glm") return badge.glmCritical === true ? "critical" : "ok";
			if (key === "mimo") return badge.mimoCritical === true ? "critical" : "ok";
			return "ok";
		}

		function badgeParts() {
			const key = currentProviderKey();
			if (!key) return [];
			const badge = state.badge?.[key];
			if (!badge || badge.configured !== true) return ["—"];
			if (key === "go") {
				const pool = badge.pool;
				const accounts = Array.isArray(badge.accounts) ? badge.accounts : [];
				if (accounts.some((account) => account.enabled !== false) && accounts.filter((account) => account.enabled !== false).length > 1) {
					if (pool?.averages && pool.total > 1) return [`均 ${fmtPercent(pool.averages.monthly)} · ${pool.total}号`];
					if (pool?.averages) return [fmtPercent(pool.averages.monthly)];
					if (pool && pool.readable > 0) return [`${pool.readable}/${pool.total} 可读`];
					return ["—"];
				}
				const parts = [];
				if (badge.remaining !== null && badge.remaining !== undefined) parts.push(fmtMoney(badge.remaining, "USD"));
				if (badge.percent !== null && badge.percent !== undefined) parts.push(fmtPercent(badge.percent));
				return parts.length > 0 ? parts : ["Go —"];
			}
			if (badge.balance !== null && badge.balance !== undefined) return [fmtMoney(badge.balance, badge.currency)];
			return ["—"];
		}

		function updateFab() {
			if (!state.fab) return;
			const key = currentProviderKey();
			const parts = badgeParts();
			const text = parts.length > 0 ? parts.join(" · ") : state.badge === null ? "额度…" : "额度";
			const textNode = state.fab.querySelector(".dsh-q-fab-text");
			if (textNode) textNode.textContent = text;
			state.fab.dataset.tone = providerTone(key);
			state.fab.dataset.loading = String(state.badgeLoading);
			const badge = key ? state.badge?.[key] : null;
			let title = "额度总览";
			if (key === "deepseek" && badge) {
				title = `DeepSeek 余额 ${badge.balance !== null && badge.balance !== undefined ? fmtMoney(badge.balance, badge.currency) : "—"}${
					badge.available ? "" : "（不可用）"
				}`;
			} else if (key === "go" && badge) {
				const accounts = Array.isArray(badge.accounts) ? badge.accounts : [];
				const pool = badge.pool;
				if (accounts.filter((account) => account.enabled !== false).length > 1) {
					const lines = [];
					if (pool?.averages) {
						lines.push(
							`OpenCode Go 账号池 · 平均已用：5 小时 ${fmtPercent(pool.averages.rolling)} · 本周 ${fmtPercent(pool.averages.weekly)} · 本月 ${fmtPercent(pool.averages.monthly)}`,
						);
					} else {
						lines.push(
							`OpenCode Go 账号池 · ${pool?.readable ?? accounts.filter((account) => account.enabled !== false && account.ok).length}/${pool?.total ?? accounts.filter((account) => account.enabled !== false).length} 个独立 Key 可读`,
						);
					}
					for (const account of accounts) {
						const name = account.name || "未命名账号";
						if (account.enabled === false) {
							lines.push(`${name}：已停用`);
							continue;
						}
						if (account.ok && account.meters) {
							const windowLabel = (windowKey) => {
								const meter = account.meters[windowKey];
								if (!meter) return "—";
								return `${fmtPercent(meter.percent)}${meter.status === "rate-limited" ? "（已限流）" : ""}`;
							};
							lines.push(
								`${name}：5 小时 ${windowLabel("rolling")} · 本周 ${windowLabel("weekly")} · 本月 ${windowLabel("monthly")}${account.duplicate ? "（同一 Key）" : ""}`,
							);
						} else {
							lines.push(`${name}：${account.error ?? "读取失败"}`);
						}
					}
					title = lines.join("\n");
				} else {
					title = `OpenCode Go ${badge.percent !== null && badge.percent !== undefined ? fmtPercent(badge.percent) + " 已用" : "额度"}${
						badge.remaining !== null && badge.remaining !== undefined ? `，剩 ${fmtMoney(badge.remaining, "USD")}` : ""
					}`;
				}
			} else if (key === "glm" && badge) {
				title = `GLM 余额 ${badge.balance !== null && badge.balance !== undefined ? fmtMoney(badge.balance, badge.currency) : "—"}${
					badge.available ? "" : "（不可用）"
				}`;
			} else if (key === "mimo" && badge) {
				title = `MiMo 余额 ${badge.balance !== null && badge.balance !== undefined ? fmtMoney(badge.balance, badge.currency) : "—"}${
					badge.available ? "" : "（不可用）"
				}`;
			} else if (key === null && state.badge !== null) {
				title = "当前模型没有可读的额度";
			}
			state.fab.title = title;
			state.fab.setAttribute("aria-label", title);
			state.fab.setAttribute("aria-expanded", String(state.open));
		}

		//#endregion

		//#region data loading

		async function loadBadge(force) {
			if (state.badgeLoading) return;
			state.badgeLoading = true;
			updateFab();
			try {
				const body = await api(`/badge?tz=${encodeURIComponent(tzParam())}${force ? "&force=1" : ""}`);
				if (body?.ok) {
					state.badge = body.badge;
					state.badgeAt = Date.now();
					if (body.currentModel) state.currentModel = body.currentModel;
					if (!state.config && state.view?.config) state.config = state.view.config;
					if (state.open) render();
				}
			} catch (error) {
				/* the badge keeps the previous value; the panel surfaces the error */
			} finally {
				state.badgeLoading = false;
				updateFab();
			}
		}

		async function loadOverview(force) {
			if (state.loading) return;
			state.loading = true;
			state.error = null;
			render();
			try {
				const params = new URLSearchParams({
					range: state.range,
					tz: tzParam(),
				});
				if (state.range === "custom") {
					params.set("from", state.customFrom || isoDay(-6));
					params.set("to", state.customTo || todayKey());
				}
				if (force) params.set("force", "1");
				const body = await api(`/overview?${params.toString()}`);
				if (!body?.ok) throw new Error(body?.error ?? "额度读取失败");
				state.view = body;
				state.viewAt = Date.now();
				state.badge = body.badge;
				state.badgeAt = Date.now();
				state.currentModel = body.currentModel;
				state.config = body.config;
				if (body.range) {
					if (state.range === "custom") {
						state.customFrom = body.range.from;
						state.customTo = body.range.to;
					}
				}
			} catch (error) {
				state.error = error?.message ?? String(error);
			} finally {
				state.loading = false;
				updateFab();
				render();
				if (state.open) scheduleOverview();
			}
		}

		function scheduleOverview() {
			if (state.overviewTimer) window.clearTimeout(state.overviewTimer);
			const minutes = Number(state.config?.refreshMinutes ?? 5) || 5;
			state.overviewTimer = window.setTimeout(async () => {
				if (state.open && !document.hidden) await loadOverview(false);
				scheduleOverview();
			}, minutes * 60_000);
		}

		//#endregion

		//#region chart

		function buildChart(daily, metric, currencyOverride) {
			const currency = currencyOverride ?? activeCurrency();
			const values = daily.map((row) => (metric === "cost" ? Number(row.costByCurrency?.[currency] ?? row.cost ?? 0) : Number(row.tokens ?? 0)));
			const max = Math.max(0, ...values);
			const chart = el("div", { class: "dsh-q-chart" });
			const tip = el("div", { class: "dsh-q-tip", style: "display:none" });
			const today = todayKey();
			const labelStep = daily.length > 14 ? Math.ceil(daily.length / 6) : 1;

			daily.forEach((row, index) => {
				const value = values[index];
				const height = max > 0 ? Math.max(value > 0 ? 3 : 0, (value / max) * 100) : 0;
				const bar = el("div", { class: "dsh-q-bar", style: `height:${height}%` });
				const col = el("div", {
					class: "dsh-q-col",
					dataset: {
						zero: String(value <= 0),
						today: String(row.date === today),
					},
					tabindex: "0",
					role: "img",
					"aria-label": `${row.date} ${metric === "cost" ? fmtMoney(value, currency) : fmtTokens(value)}`,
				});
				col.appendChild(bar);
				if (index % labelStep === 0 || index === daily.length - 1) {
					col.appendChild(el("span", { class: "dsh-q-x", text: dayLabel(row.date) }));
				}
				const show = () => {
					tip.textContent = "";
					tip.appendChild(el("b", { text: row.date }));
					tip.appendChild(
						el("span", {}, [
							el("span", { text: "金额" }),
							el("strong", { text: fmtMoney(row.costByCurrency?.[currency] ?? row.cost ?? 0, currency) }),
						]),
					);
					tip.appendChild(
						el("span", {}, [
							el("span", { text: "Tokens" }),
							el("strong", { text: fmtTokens(row.tokens) }),
						]),
					);
					tip.appendChild(
						el("span", {}, [
							el("span", { text: "请求" }),
							el("strong", { text: fmtCount(row.requests) }),
						]),
					);
					tip.style.display = "block";
					const left = col.offsetLeft + col.offsetWidth / 2;
					tip.style.left = `${Math.max(70, Math.min(chart.clientWidth - 70, left))}px`;
					tip.style.top = `${Math.max(36, col.offsetTop - 4)}px`;
				};
				const hide = () => {
					tip.style.display = "none";
				};
				col.addEventListener("mouseenter", show);
				col.addEventListener("mouseleave", hide);
				col.addEventListener("focus", show);
				col.addEventListener("blur", hide);
				chart.appendChild(col);
			});

			if (max <= 0) {
				chart.textContent = "";
				chart.appendChild(
					el("div", { class: "dsh-q-empty" }, [
						svgIcon(ICONS.chart, 18),
						el("span", { text: "这段时间还没有用量" }),
					]),
				);
				return chart;
			}
			chart.appendChild(tip);
			return chart;
		}

		//#endregion

		//#region deepseek tab

		function buildBalanceCard(ds) {
			const card = el("section", { class: "dsh-q-card" });
			const balance = ds?.balance;
			if (!balance || balance.ok === false) {
				card.appendChild(
					el("div", { class: "dsh-q-card-head" }, [
						el("div", { class: "dsh-q-card-title", text: "DeepSeek 余额" }),
					]),
				);
				card.appendChild(el("div", { class: "dsh-q-warning" }, [el("span", { text: balance?.error ?? "余额读取失败" })]));
				return card;
			}

			const infos = Array.isArray(balance.infos) ? balance.infos : [];
			const primary = infos[0] ?? balance.primary ?? null;
			const available = balance.isAvailable === true && primary !== null && Number(primary.total) > 0;
			const total = primary ? Number(primary.total) : 0;
			const tone = !available || total <= 0 ? "critical" : total < 1 ? "warn" : "ok";
			const bonus = primary
				? Number(ds.bonusByCurrency?.[primary.currency] ?? primary.granted ?? 0)
				: 0;

			card.appendChild(
				el("div", { class: "dsh-q-card-head" }, [
					el("div", { class: "dsh-q-card-title", text: "DeepSeek 余额" }),
					el("span", {
						class: "dsh-q-pill",
						dataset: { tone: available ? "ok" : "critical" },
						text: available ? "可用" : "不可用",
					}),
				]),
			);

			const totalCost = Array.isArray(ds.summary?.totalCosts)
				? ds.summary.totalCosts.find((item) => item.currency === (primary?.currency ?? "CNY"))
				: null;
			const grid = el("div", { class: "dsh-q-balance-grid" }, [
				el("div", { class: "dsh-q-balance-col" }, [
					el("div", { class: "dsh-q-balance-label", text: "余额" }),
					el("div", {
						class: "dsh-q-balance-value",
						dataset: { tone },
						title: balance.warning ?? "",
						text: primary ? fmtMoney(primary.total, primary.currency) : "—",
					}),
				]),
				totalCost
					? el("div", { class: "dsh-q-balance-col", dataset: { align: "right" } }, [
							el("div", { class: "dsh-q-balance-label", text: "累计消费" }),
							el("div", {
								class: "dsh-q-balance-value",
								text: fmtMoney(totalCost.amount, totalCost.currency),
							}),
						])
					: null,
			]);
			card.appendChild(grid);

			const meta = el("div", { class: "dsh-q-balance-meta" });
			if (bonus > 0) {
				meta.appendChild(el("span", {}, [el("span", { text: "赠金" }), el("b", { text: fmtMoney(bonus, primary.currency) })]));
			}
			if (infos.length > 1) {
				meta.appendChild(
					el("span", { text: infos.slice(1).map((info) => `${info.currency} ${fmtMoney(info.total, info.currency)}`).join(" · ") }),
				);
			}
			if (meta.childNodes.length > 0) card.appendChild(meta);
			return card;
		}

		function buildDeepSeekUsage(ds) {
			const usage = ds?.usage;
			const card = el("section", { class: "dsh-q-card" });

			const toolbar = el("div", { class: "dsh-q-toolbar" }, [
				el("div", { class: "dsh-q-card-title", text: "用量" }),
				buildRangeControl(),
			]);
			card.appendChild(toolbar);

			const metricRow = el("div", { class: "dsh-q-toolbar", style: "margin-top:8px" }, [
				el("div", { class: "dsh-q-seg" }, [
					segButton("金额", state.metric === "cost", () => {
						state.metric = "cost";
						render();
					}),
					segButton("Tokens", state.metric === "tokens", () => {
						state.metric = "tokens";
						render();
					}),
				]),
				usage?.ok && usage.currencies?.length > 1 ? buildCurrencySelect(usage) : null,
			]);
			card.appendChild(metricRow);

			if (state.range === "custom") card.appendChild(buildCustomRange());

			if (!usage || usage.ok === false) {
				const message = usage?.error ?? "用量读取失败";
				card.appendChild(el("div", { class: "dsh-q-warning" }, [el("span", { text: message })]));
				if (usage?.code === "no-account") {
					card.appendChild(
						el("div", { style: "margin-top:8px" }, [
							el("a", {
								class: "dsh-q-link",
								href: ds?.account?.usageUrl ?? "https://platform.deepseek.com/usage",
								target: "_blank",
								rel: "noreferrer",
								text: "打开 DeepSeek 官网用量页",
							}),
						]),
					);
				}
				return card;
			}

			const currency = activeCurrency();
			const totalCost = Number(usage.totals?.costByCurrency?.[currency] ?? usage.totals?.cost ?? 0);
			const totals = usage.totals ?? {};
			const stats = el("div", { class: "dsh-q-stats" }, [
				el("div", { class: "dsh-q-stat" }, [
					el("div", { class: "dsh-q-stat-value", text: fmtMoney(totalCost, currency) }),
					el("div", { class: "dsh-q-stat-label", text: `${usage.days} 天消费` }),
				]),
				el("div", { class: "dsh-q-stat" }, [
					el("div", { class: "dsh-q-stat-value", text: fmtTokens(totals.tokens) }),
					el("div", { class: "dsh-q-stat-label", text: "Tokens" }),
				]),
			]);
			card.appendChild(stats);
			card.appendChild(buildChart(Array.isArray(usage.daily) ? usage.daily : [], state.metric));
			card.appendChild(
				el("div", { class: "dsh-q-subline" }, [
					el("span", { text: `请求 ${fmtCount(totals.requests)}` }),
					el("span", { text: "·" }),
					el("span", { text: `日均 ${fmtMoney(usage.days > 0 ? totalCost / usage.days : 0, currency)} / ${fmtTokens(usage.days > 0 ? (totals.tokens ?? 0) / usage.days : 0)}` }),
				]),
			);

			const models = Array.isArray(usage.models) ? usage.models : [];
			if (models.length > 0) {
				const table = el("div", { class: "dsh-q-table" });
				table.appendChild(
					el("div", { class: "dsh-q-tr", dataset: { head: true } }, [
						el("span", { text: "模型" }),
						el("span", { text: "金额" }),
						el("span", { text: "Tokens" }),
					]),
				);
				for (const model of models.slice(0, 6)) {
					table.appendChild(
						el("div", { class: "dsh-q-tr" }, [
							el("span", { text: model.label ?? model.model ?? "—", title: model.model ?? "" }),
							el("span", { text: fmtMoney(model.costByCurrency?.[currency] ?? model.cost ?? 0, currency) }),
							el("span", { text: fmtTokens(model.tokens) }),
						]),
					);
				}
				const toolCost = Number(usage.totals?.functionCostByCurrency?.[currency] ?? usage.totals?.functionCost ?? 0);
				if (toolCost > 0) {
					table.appendChild(
						el("div", { class: "dsh-q-tr" }, [
							el("span", { text: "工具" }),
							el("span", { text: fmtMoney(toolCost, currency) }),
							el("span", { text: "—" }),
						]),
					);
				}
				card.appendChild(table);
			}

			const keys = Array.isArray(usage.keys) ? usage.keys : [];
			if (keys.length > 1) {
				const details = el("details", { class: "dsh-q-details" });
				details.appendChild(el("summary", { text: `API Key（${keys.length}）` }));
				const table = el("div", { class: "dsh-q-table" });
				for (const key of keys) {
					table.appendChild(
						el("div", { class: "dsh-q-tr" }, [
							el("span", { text: key.name || key.trackingId || "—" }),
							el("span", { text: fmtMoney(key.costByCurrency?.[currency] ?? key.cost ?? 0, currency) }),
							el("span", { text: fmtTokens(key.tokens) }),
						]),
					);
				}
				details.appendChild(table);
				card.appendChild(details);
			}

			if (Array.isArray(usage.warnings) && usage.warnings.length > 0) {
				card.appendChild(el("div", { class: "dsh-q-note", dataset: { tone: "warn" }, text: usage.warnings[0] }));
			}
			return card;
		}

		function buildCurrencySelect(usage) {
			const select = el("select", {
				class: "dsh-q-date",
				"aria-label": "币种",
				onChange: (event) => {
					state.currency = event.currentTarget.value;
					render();
				},
			});
			for (const currency of usage.currencies) {
				const option = el("option", { value: currency, text: currency });
				if (currency === activeCurrency()) option.selected = true;
				select.appendChild(option);
			}
			return select;
		}

		function buildRangeControl() {
			const seg = el("div", { class: "dsh-q-seg" });
			for (const [key, label] of [
				["3d", "3天"],
				["7d", "7天"],
				["30d", "30天"],
				["custom", "自定义"],
			]) {
				seg.appendChild(
					segButton(label, state.range === key, () => {
						if (state.range === key) return;
						state.range = key;
						if (key === "custom") {
							if (!state.customFrom) state.customFrom = isoDay(-6);
							if (!state.customTo) state.customTo = todayKey();
						}
						loadOverview(false);
					}),
				);
			}
			return seg;
		}

		function buildCustomRange() {
			const from = el("input", {
				class: "dsh-q-date",
				type: "date",
				value: state.customFrom || isoDay(-6),
				max: todayKey(),
				"aria-label": "开始日期",
				dataset: { field: "from" },
				onInput: (event) => {
					state.customFrom = event.currentTarget.value;
				},
			});
			const to = el("input", {
				class: "dsh-q-date",
				type: "date",
				value: state.customTo || todayKey(),
				max: todayKey(),
				"aria-label": "结束日期",
				dataset: { field: "to" },
				onInput: (event) => {
					state.customTo = event.currentTarget.value;
				},
			});
			const apply = el("button", {
				class: "dsh-q-btn",
				text: "应用",
				onClick: () => {
					if (!state.customFrom || !state.customTo) {
						toast("请选择开始和结束日期", "error");
						return;
					}
					loadOverview(false);
				},
			});
			return el("div", { class: "dsh-q-custom" }, [from, el("span", { class: "dsh-q-note", text: "至" }), to, apply]);
		}

		function segButton(label, active, onClick) {
			return el("button", {
				type: "button",
				dataset: { active: String(active) },
				text: label,
				onClick,
			});
		}

		//#endregion

		//#region go tab

		const GO_WINDOW_LABELS = [
			["rolling", "5 小时"],
			["weekly", "本周"],
			["monthly", "本月"],
		];

		function buildGoAccountMeters(status, compact) {
			const grid = el("div", {
				class: compact ? "dsh-q-mini dsh-q-go-account-meters" : "dsh-q-mini",
				style: compact ? "grid-template-columns:repeat(3,minmax(0,1fr))" : "grid-template-columns:1fr",
			});
			for (const [key, label] of GO_WINDOW_LABELS) {
				const meter = status?.meters?.[key];
				if (!meter) continue;
				const meterTone = toneForPercent(meter.percent);
				const bar = el("div", { class: "dsh-q-mini-bar" }, [
					el("i", {
						style: `width:${Math.min(100, Number(meter.percent) || 0)}%;${
							meterTone === "critical" ? "background:#f87171" : meterTone === "warn" ? "background:#f0b429" : ""
						}`,
					}),
				]);
				const limited = meter.status === "rate-limited";
				const cells = compact
					? [
							el("div", { class: "dsh-q-mini-label" }, [
								el("span", { text: label }),
								el("span", { text: limited ? "已限流" : "" }),
							]),
							el("div", { class: "dsh-q-mini-value", text: `${fmtPercent(meter.percent)} 已用` }),
							bar,
							el("div", {
								class: "dsh-q-go-meter-reset",
								text: meter.resetsAt ? `${fmtDateTime(meter.resetsAt)} 重置` : "重置时间未知",
							}),
						]
					: [
							el("div", { class: "dsh-q-mini-label" }, [
								el("span", { text: label }),
								el("span", {
									text: `${fmtPercent(meter.percent)} 已用${limited ? " · 已限流" : ""}`,
								}),
							]),
							el("div", {
								class: "dsh-q-mini-value",
								text: meter.resetsAt ? `${fmtDateTime(meter.resetsAt)} 重置` : "重置时间未知",
							}),
							bar,
						];
				grid.appendChild(
					el("div", {}, cells),
				);
			}
			return grid.childNodes.length > 0 ? grid : null;
		}

		function buildGoPoolSummaryCard(go) {
			const pool = go?.pool ?? {};
			const card = el("section", {
				class: "dsh-q-card",
				dataset: { goPool: "summary" },
				title: "综合平均按启用且不同的 Key 等权计算；官方 usage 接口仅提供百分比，不折算金额。",
			});
			card.appendChild(
				el("div", { class: "dsh-q-card-head" }, [
					el("div", { class: "dsh-q-go-pool-title", text: "账号池平均已用" }),
					el("span", {
						class: "dsh-q-pill",
						dataset: { tone: pool.complete ? "accent" : "warn" },
						text: `${Number(pool.readable) || 0}/${Number(pool.total) || 0} 可读`,
					}),
				]),
			);
			if (pool.averages) {
				const grid = el("div", { class: "dsh-q-mini", style: "grid-template-columns:repeat(3,minmax(0,1fr))" });
				for (const [key, label] of GO_WINDOW_LABELS) {
					const percent = Number(pool.averages[key]);
					const tone = toneForPercent(percent);
					grid.appendChild(
						el("div", {}, [
							el("div", { class: "dsh-q-mini-label" }, [
								el("span", { text: label }),
								el("span", { text: "平均" }),
							]),
							el("div", { class: "dsh-q-mini-value", text: `${fmtPercent(percent)} 已用` }),
							el("div", { class: "dsh-q-mini-bar" }, [
								el("i", {
									style: `width:${Math.min(100, Number.isFinite(percent) ? percent : 0)}%;${
										tone === "critical" ? "background:#f87171" : tone === "warn" ? "background:#f0b429" : ""
									}`,
								}),
							]),
						]),
					);
				}
				card.appendChild(grid);
				const details = [`按 ${pool.total} 个启用且不同的 Key 等权平均`];
				if (pool.duplicateAccounts > 0) details.push(`忽略 ${pool.duplicateAccounts} 个重复 Key`);
				if (pool.disabledAccounts > 0) details.push(`${pool.disabledAccounts} 个账号已停用`);
				card.appendChild(
					el("div", { class: "dsh-q-subline", style: "margin-top:8px;display:block" }, [
						el("span", { text: details.join(" · ") }),
					]),
				);
			} else {
				card.appendChild(
					el("div", { class: "dsh-q-warning", dataset: { tone: "warn" } }, [
						el("span", {
							text: `仅 ${pool.readable ?? 0}/${pool.total ?? 0} 个启用且不同的 Key 可读，暂不计算平均值。`,
						}),
					]),
				);
			}
			return card;
		}

		function buildGoAccountCard(account, index, compact) {
			const name =
				typeof account?.name === "string" && account.name.trim() !== "" ? account.name.trim() : `账号 ${index + 1}`;
			const card = el("section", {
				class: "dsh-q-card",
				dataset: { goAccount: account?.id || `account-${index}` },
			});
			const title = el("div", { class: "dsh-q-go-account-title" }, [
				el("span", { class: "dsh-q-go-account-name", text: name }),
				account?.duplicate ? el("span", { class: "dsh-q-source", text: "同一 Key" }) : null,
			]);
			const head = el("div", { class: "dsh-q-card-head" }, [title]);
			card.appendChild(head);
			if (account?.enabled === false) {
				head.appendChild(el("span", { class: "dsh-q-pill", text: "已停用" }));
				card.appendChild(
					el("div", {
						class: "dsh-q-note",
						text: "该账号已停用，不参与综合平均与告警。",
					}),
				);
				return card;
			}
			const status = account?.status;
			if (status?.ok) {
				const meters = GO_WINDOW_LABELS.map(([key]) => status.meters?.[key]).filter(Boolean);
				if (meters.length > 0) {
					const maxPercent = meters.reduce((max, meter) => Math.max(max, Number(meter.percent) || 0), 0);
					const limited = meters.some(
						(meter) => meter.status === "rate-limited" || Number(meter.percent) >= 100,
					);
					const tone = limited ? "critical" : toneForPercent(maxPercent);
					head.appendChild(
						el("span", {
							class: "dsh-q-pill",
							dataset: { tone: tone === "ok" ? "accent" : tone },
							text: limited ? "已限流" : maxPercent >= 90 ? "即将用尽" : "生效中",
						}),
					);
					const grid = buildGoAccountMeters(status, compact);
					if (grid) card.appendChild(grid);
					return card;
				}
			}
			head.appendChild(el("span", { class: "dsh-q-pill", dataset: { tone: "critical" }, text: "读取失败" }));
			card.appendChild(
				el("div", { class: "dsh-q-warning" }, [
					el("span", { text: status?.error ?? "Go 额度读取失败" }),
				]),
			);
			return card;
		}

		function buildGoAccountsPlan(go) {
			const accounts = Array.isArray(go?.accounts) ? go.accounts : [];
			const activeCount = accounts.filter((account) => account?.enabled !== false).length;
			const wrap = el("div", { class: "dsh-q-provider-list", style: "gap:8px" });
			if (activeCount > 1) wrap.appendChild(buildGoPoolSummaryCard(go));
			accounts.forEach((account, index) => wrap.appendChild(buildGoAccountCard(account, index, activeCount > 1)));
			if (activeCount <= 1) {
				wrap.appendChild(
					el("div", {
						class: "dsh-q-note",
						text: "额度来自 OpenCode Go 官方 usage 接口，仅提供百分比，不折算金额。",
					}),
				);
			}
			return wrap;
		}

		function buildGoPlan(go) {
			if (Array.isArray(go?.accounts) && go.accounts.length > 0) return buildGoAccountsPlan(go);
			const card = el("section", { class: "dsh-q-card" });
			const status = go?.status;
			if (status?.source === "usage-api") return buildGoUsagePlan(status);
			if (!status || status.ok === false) {
				card.appendChild(
					el("div", { class: "dsh-q-card-head" }, [
						el("div", { class: "dsh-q-card-title" }, [el("span", { text: "OpenCode Go" })]),
					]),
				);
				card.appendChild(el("div", { class: "dsh-q-warning" }, [el("span", { text: status?.error ?? "Go 额度读取失败" })]));
				return card;
			}

			const month = status.month;
			if (!status.access || !month) {
				card.appendChild(
					el("div", { class: "dsh-q-card-head" }, [
						el("div", { class: "dsh-q-card-title" }, [
							el("span", { text: `${status.productLabel ?? "Go"}${status.priceLabel ? " · " + status.priceLabel : ""}` }),
						]),
					]),
				);
				card.appendChild(
					el("div", { class: "dsh-q-warning" }, [
						el("span", { text: "当前没有有效的 Go 订阅额度窗口（可能已暂停、到期或支付失败）。" }),
					]),
				);
				return card;
			}
			const percent = month.percent ?? 0;
			const tone = toneForPercent(percent);
			const remaining = month?.remaining ?? 0;
			const limit = month?.limit ?? 0;

			card.appendChild(
				el("div", { class: "dsh-q-card-head" }, [
					el("div", { class: "dsh-q-card-title" }, [
						el("span", { text: `${status.productLabel ?? "Go"}${status.priceLabel ? " · " + status.priceLabel : ""}` }),
					]),
					el("span", {
						class: "dsh-q-pill",
						dataset: { tone: tone === "ok" ? "accent" : tone },
						text: status.cancelAtPeriodEnd ? "到期取消" : percent >= 90 ? "即将用尽" : "生效中",
					}),
				]),
			);

			const poolTitle = `订阅价 ${status.priceLabel || "月费"}；本期用量池 ${fmtMoney(limit, "USD")}。各模型额度是同一池按标价折算的单模型上限，不能相加。`;
			card.appendChild(
				el("div", { class: "dsh-q-amount", dataset: { tone }, title: poolTitle }, [
					fmtMoney(remaining, "USD"),
					el("small", { text: "剩余" }),
				]),
			);

			const meter = el("div", { class: "dsh-q-meter", dataset: { tone } });
			meter.appendChild(el("div", { class: "dsh-q-meter-fill", style: `width:${Math.min(100, percent)}%` }));
			card.appendChild(meter);
			card.appendChild(
				el("div", { class: "dsh-q-subline", title: poolTitle }, [
					el("span", { text: `用量池 ${fmtMoney(limit, "USD")}` }),
					el("span", { text: "·" }),
					el("span", { text: `${fmtPercent(percent)} 已用` }),
					month?.resetsAt ? el("span", { text: "·" }) : null,
					month?.resetsAt ? el("span", { text: `${fmtDateTime(month.resetsAt)} 重置` }) : null,
				]),
			);

			const mini = el("div", { class: "dsh-q-mini" });
			for (const [key, label] of [
				["rolling", "5 小时"],
				["weekly", "本周"],
			]) {
				const meterInfo = status.meters?.[key];
				if (!meterInfo) continue;
				const miniTone = toneForPercent(meterInfo.percent);
				mini.appendChild(
					el("div", {}, [
						el("div", { class: "dsh-q-mini-label" }, [
							el("span", { text: label }),
							el("span", { text: fmtPercent(meterInfo.percent) }),
						]),
						el("div", { class: "dsh-q-mini-value", text: `${fmtMoney(meterInfo.used, "USD")} / ${fmtMoney(meterInfo.limit, "USD")}` }),
						el("div", { class: "dsh-q-mini-bar" }, [
							el("i", {
								style: `width:${Math.min(100, meterInfo.percent)}%;${
									miniTone === "critical" ? "background:#f87171" : miniTone === "warn" ? "background:#f0b429" : ""
								}`,
							}),
						]),
					]),
				);
			}
			if (mini.childNodes.length > 0) card.appendChild(mini);
			return card;
		}

		function buildGoUsagePlan(status) {
			const card = el("section", { class: "dsh-q-card" });
			const windows = [
				["rolling", "5 小时"],
				["weekly", "本周"],
				["monthly", "本月"],
			];
			const present = windows.filter(([key]) => status.meters?.[key]);
			const maxPercent = present.reduce(
				(max, [key]) => Math.max(max, Number(status.meters[key].percent) || 0),
				0,
			);
			const limited = present.some(
				([key]) => status.meters[key].status === "rate-limited" || Number(status.meters[key].percent) >= 100,
			);
			const tone = limited ? "critical" : toneForPercent(maxPercent);
			card.appendChild(
				el("div", { class: "dsh-q-card-head" }, [
					el("div", { class: "dsh-q-card-title" }, [
						el("span", { text: status.productLabel ?? "OpenCode Go" }),
					]),
					el("span", {
						class: "dsh-q-pill",
						dataset: { tone: tone === "ok" ? "accent" : tone },
						text: limited ? "已限流" : maxPercent >= 90 ? "即将用尽" : "生效中",
					}),
				]),
			);
			const grid = el("div", { class: "dsh-q-mini", style: "grid-template-columns:1fr" });
			for (const [key, label] of windows) {
				const meter = status.meters?.[key];
				if (!meter) continue;
				const meterTone = toneForPercent(meter.percent);
				grid.appendChild(
					el("div", {}, [
						el("div", { class: "dsh-q-mini-label" }, [
							el("span", { text: label }),
							el("span", {
								text: `${fmtPercent(meter.percent)} 已用${meter.status === "rate-limited" ? " · 已限流" : ""}`,
							}),
						]),
						el("div", {
							class: "dsh-q-mini-value",
							text: meter.resetsAt ? `${fmtDateTime(meter.resetsAt)} 重置` : "重置时间未知",
						}),
						el("div", { class: "dsh-q-mini-bar" }, [
							el("i", {
								style: `width:${Math.min(100, Number(meter.percent) || 0)}%;${
									meterTone === "critical" ? "background:#f87171" : meterTone === "warn" ? "background:#f0b429" : ""
								}`,
							}),
						]),
					]),
				);
			}
			card.appendChild(grid);
			card.appendChild(
				el("div", { class: "dsh-q-subline" }, [
					el("span", { text: "来源：OpenCode Go 官方 usage 接口（仅提供百分比）" }),
				]),
			);
			return card;
		}

		function buildGoModels(go) {
			if (go?.models?.skipped) return null;
			const card = el("section", {
				class: "dsh-q-card",
				title: "各模型额度是同一 Go 用量池按标价折算的单模型上限，不能相加；最终以官方用量池为准。",
			});
			card.appendChild(
				el("div", { class: "dsh-q-card-head" }, [
					el("div", { class: "dsh-q-card-title", text: "分模型" }),
				]),
			);

			const models = go?.models;
			if (!models || models.ok === false) {
				card.appendChild(el("div", { class: "dsh-q-warning" }, [el("span", { text: models?.error ?? "分模型用量读取失败" })]));
				return card;
			}

			const focusIds = ["deepseek-v4.1-flash", "glm-5.3-flash", "mimo-v2.6-flash"];
			const focus = focusIds
				.map((id) => (models.rows ?? []).find((row) => row.id === id))
				.filter(Boolean);
			const current = models.current;
			if (current && !focus.some((row) => row.id === current.id)) focus.unshift(current);

			for (const row of focus) {
				card.appendChild(buildModelRow(row));
			}
			return card;
		}

		function buildModelRow(row) {
			const percent = row.percent ?? 0;
			const tone = row.over ? "critical" : toneForPercent(percent);
			const left = row.remaining === null ? `${fmtMoney(row.used, "USD")}` : fmtMoney(row.remaining, "USD");
			const usedText =
				row.limit === null
					? `已用 ${fmtMoney(row.used, "USD")}`
					: `已用 ${fmtMoney(row.used, "USD")} / ${fmtMoney(row.limit, "USD")}`;
			const sourceKind = row.source === "auto" ? "auto" : row.source === "manual" ? "manual" : "default";
			const sourceText = sourceKind === "auto" ? "自动校准" : sourceKind === "manual" ? "手动" : "";
			const limitTitle =
				sourceKind === "auto" && row.calibration
					? `自动校准：按标价用量反推额度约 ${fmtMoney(row.calibration.rawEstimate ?? row.limit, "USD")}；可在设置中手动覆盖`
					: sourceKind === "manual"
						? "手动设置的额度，不会被自动校准修改"
						: undefined;
			const node = el("div", {
				class: "dsh-q-model",
				dataset: { current: String(Boolean(row.current)), tone },
			});
			node.appendChild(
				el("div", { class: "dsh-q-model-head" }, [
					el("span", { class: "dsh-q-model-name", text: row.label ?? modelLabel(row.id), title: row.id }),
					row.current ? el("span", { class: "dsh-q-pill", dataset: { tone: "ok" }, text: "当前" }) : null,
					sourceText ? el("span", { class: "dsh-q-source", dataset: { kind: sourceKind }, text: sourceText }) : null,
				]),
			);
			node.appendChild(
				el("div", { class: "dsh-q-model-nums" }, [
					el("span", { class: "dsh-q-model-left", dataset: { tone }, text: left, title: limitTitle }),
					el("span", { class: "dsh-q-model-used", text: usedText }),
				]),
			);
			const bar = el("div", { class: "dsh-q-model-bar" });
			bar.appendChild(el("i", { style: `width:${Math.min(100, percent)}%` }));
			node.appendChild(bar);
			return node;
		}

		//#endregion

		//#region settings tab

		function buildGlmPanel(glm) {
			if (!glm?.configured) {
				return el("div", { class: "dsh-q-card" }, [el("div", { class: "dsh-q-note", text: "未配置 ZAI_API_KEY。" })]);
			}
			return el("div", { class: "dsh-q-provider-list" }, [
				buildGlmCard(glm),
				buildGlmUsageCard(glm),
				el("div", { class: "dsh-q-actions", style: "justify-content:flex-start" }, [
					el("a", { class: "dsh-q-link", href: glm.consoleUrl ?? "https://open.bigmodel.cn/", target: "_blank", rel: "noreferrer", text: "智谱控制台" }),
				]),
			]);
		}

		function buildMimoPanel(mimo) {
			if (!mimo?.configured) {
				return el("div", { class: "dsh-q-card" }, [el("div", { class: "dsh-q-note", text: "未配置 XIAOMI_API_KEY。" })]);
			}
			return el("div", { class: "dsh-q-provider-list" }, [
				buildMimoCard(mimo),
				buildMimoUsageCard(mimo),
				el("div", { class: "dsh-q-actions", style: "justify-content:flex-start" }, [
					el("a", {
						class: "dsh-q-link",
						href: mimo.consoleUrl ?? "https://platform.xiaomimimo.com/console/balance",
						target: "_blank",
						rel: "noreferrer",
						text: "MiMo 控制台",
					}),
				]),
			]);
		}

		function buildProviderUsageCard(title, usage, note, currency) {
			const card = el("section", { class: "dsh-q-card" });
			card.appendChild(
				el("div", { class: "dsh-q-toolbar" }, [
					el("div", { class: "dsh-q-card-title", text: title }),
					buildRangeControl(),
				]),
			);
			card.appendChild(
				el("div", { class: "dsh-q-toolbar", style: "margin-top:8px" }, [
					el("div", { class: "dsh-q-seg" }, [
						segButton("金额", state.metric === "cost", () => {
							state.metric = "cost";
							render();
						}),
						segButton("Tokens", state.metric === "tokens", () => {
							state.metric = "tokens";
							render();
						}),
					]),
				]),
			);
			if (state.range === "custom") card.appendChild(buildCustomRange());
			if (!usage || usage.ok !== true) {
				card.appendChild(el("div", { class: "dsh-q-warning" }, [el("span", { text: usage?.error ?? "用量读取失败" })]));
				return card;
			}
			const cur = currency ?? usage.currency ?? "CNY";
			card.appendChild(
				el("div", { class: "dsh-q-stats" }, [
					el("div", { class: "dsh-q-stat" }, [
						el("div", { class: "dsh-q-stat-value", text: fmtMoney(usage.cost, cur) }),
						el("div", { class: "dsh-q-stat-label", text: `${usage.days ?? 7} 天消费` }),
					]),
					el("div", { class: "dsh-q-stat" }, [
						el("div", { class: "dsh-q-stat-value", text: fmtTokens(usage.tokens) }),
						el("div", { class: "dsh-q-stat-label", text: "Tokens" }),
					]),
				]),
			);
			card.appendChild(buildChart(Array.isArray(usage.daily) ? usage.daily : [], state.metric, cur));
			card.appendChild(
				el("div", { class: "dsh-q-subline" }, [
					el("span", { text: `请求 ${fmtCount(usage.requests)}` }),
					el("span", { text: "·" }),
					el("span", { text: `日均 ${fmtMoney((usage.cost ?? 0) / Math.max(1, usage.days ?? 1), cur)}` }),
				]),
			);
			if (note) card.appendChild(el("div", { class: "dsh-q-note", text: note }));
			return card;
		}

		function buildGlmUsageCard(glm) {
			const note = glm?.usage?.sampling === true
				? "GLM 官方只提供累计消费，不提供按日用量；插件从本次运行起按天记录，历史会逐步积累。"
				: null;
			return buildProviderUsageCard("用量", glm?.usage, note, "CNY");
		}

		function buildMimoUsageCard(mimo) {
			return buildProviderUsageCard("用量", mimo?.usage, null, mimo?.usage?.currency ?? "CNY");
		}

		function buildProviderWindow(item) {
			const tone = toneForPercent(item.percent);
			return el("div", {}, [
				el("div", { class: "dsh-q-mini-label" }, [
					el("span", { text: item.label }),
					el("span", { text: fmtPercent(item.percent) }),
				]),
				el("div", { class: "dsh-q-mini-value", text: `${fmtTokens(item.used)} / ${fmtTokens(item.limit)}` }),
				el("div", { class: "dsh-q-mini-bar" }, [
					el("i", {
						style: `width:${Math.min(100, item.percent)}%;${
							tone === "critical" ? "background:#f87171" : tone === "warn" ? "background:#f0b429" : ""
						}`,
					}),
				]),
			]);
		}

		function buildGlmCard(glm) {
			const card = el("section", { class: "dsh-q-card" });
			const balance = glm?.balance;
			if (!balance || balance.ok !== true) {
				card.appendChild(
					el("div", { class: "dsh-q-card-head" }, [
						el("div", { class: "dsh-q-card-title", text: "GLM / 智谱" }),
					]),
				);
				card.appendChild(el("div", { class: "dsh-q-warning" }, [el("span", { text: balance?.error ?? "GLM 余额读取失败" })]));
				return card;
			}

			const available = Number(balance.available) || 0;
			const tone = available > 0 ? "ok" : "critical";
			card.appendChild(
				el("div", { class: "dsh-q-card-head" }, [
					el("div", { class: "dsh-q-card-title", text: "GLM / 智谱" }),
					el("span", { class: "dsh-q-pill", dataset: { tone: available > 0 ? "ok" : "critical" }, text: available > 0 ? "可用" : "不可用" }),
				]),
			);
			card.appendChild(
				el("div", { class: "dsh-q-balance-grid" }, [
					el("div", { class: "dsh-q-balance-col" }, [
						el("div", { class: "dsh-q-balance-label", text: "余额" }),
						el("div", { class: "dsh-q-balance-value", dataset: { tone }, text: fmtMoney(available, "CNY") }),
					]),
					el("div", { class: "dsh-q-balance-col", dataset: { align: "right" } }, [
						el("div", { class: "dsh-q-balance-label", text: "累计消费" }),
						el("div", { class: "dsh-q-balance-value", text: fmtMoney(balance.spent, "CNY") }),
					]),
				]),
			);

			const meta = el("div", { class: "dsh-q-balance-meta" });
			meta.appendChild(el("span", {}, [el("span", { text: "充值" }), el("b", { text: fmtMoney(balance.recharge, "CNY") })]));
			meta.appendChild(el("span", {}, [el("span", { text: "赠金" }), el("b", { text: fmtMoney(balance.gift, "CNY") })]));
			if (balance.frozen > 0) {
				meta.appendChild(el("span", {}, [el("span", { text: "冻结" }), el("b", { text: fmtMoney(balance.frozen, "CNY") })]));
			}
			card.appendChild(meta);

			if (glm.quota?.hasPlan === true && Array.isArray(glm.quota.windows) && glm.quota.windows.length > 0) {
				const mini = el("div", { class: "dsh-q-mini" });
				for (const window of glm.quota.windows) mini.appendChild(buildProviderWindow(window));
				card.appendChild(mini);
			} else {
				card.appendChild(el("div", { class: "dsh-q-note", text: "未开通 Coding Plan" }));
			}
			return card;
		}

		function buildMimoCard(mimo) {
			const card = el("section", { class: "dsh-q-card" });
			const balance = mimo?.balance;
			if (!balance || balance.ok !== true) {
				card.appendChild(
					el("div", { class: "dsh-q-card-head" }, [
						el("div", { class: "dsh-q-card-title", text: "小米 MiMo" }),
					]),
				);
				card.appendChild(el("div", { class: "dsh-q-warning" }, [el("span", { text: balance?.error ?? "MiMo 余额读取失败" })]));
				return card;
			}

			const available = Number(balance.total) || 0;
			const tone = available > 0 ? "ok" : "critical";
			const usage = mimo.usage?.ok === true ? mimo.usage : null;
			card.appendChild(
				el("div", { class: "dsh-q-card-head" }, [
					el("div", { class: "dsh-q-card-title", text: "小米 MiMo" }),
					el("span", { class: "dsh-q-pill", dataset: { tone: available > 0 ? "ok" : "critical" }, text: available > 0 ? "可用" : "不可用" }),
				]),
			);
			card.appendChild(
				el("div", { class: "dsh-q-balance-grid" }, [
					el("div", { class: "dsh-q-balance-col" }, [
						el("div", { class: "dsh-q-balance-label", text: "余额" }),
						el("div", { class: "dsh-q-balance-value", dataset: { tone }, text: fmtMoney(available, balance.currency ?? "CNY") }),
					]),
					el("div", { class: "dsh-q-balance-col", dataset: { align: "right" } }, [
						el("div", { class: "dsh-q-balance-label", text: "近 7 天" }),
						el("div", {
							class: "dsh-q-balance-value",
							text: usage ? fmtMoney(usage.cost, usage.currency ?? "CNY") : "—",
						}),
					]),
				]),
			);

			const meta = el("div", { class: "dsh-q-balance-meta" });
			meta.appendChild(el("span", {}, [el("span", { text: "现金" }), el("b", { text: fmtMoney(balance.cash, balance.currency ?? "CNY") })]));
			meta.appendChild(el("span", {}, [el("span", { text: "赠金" }), el("b", { text: fmtMoney(balance.gift, balance.currency ?? "CNY") })]));
			if (balance.frozen > 0) {
				meta.appendChild(el("span", {}, [el("span", { text: "冻结" }), el("b", { text: fmtMoney(balance.frozen, balance.currency ?? "CNY") })]));
			}
			card.appendChild(meta);

			if (mimo.plan?.ok === true) {
				const plan = mimo.plan;
				const meter = el("div", { class: "dsh-q-meter" });
				meter.appendChild(el("div", { class: "dsh-q-meter-fill", style: `width:${Math.min(100, plan.percent)}%` }));
				card.appendChild(meter);
				card.appendChild(
					el("div", { class: "dsh-q-subline" }, [
						el("span", { text: `Token Plan${plan.planCode ? " · " + plan.planCode : ""}` }),
						el("span", { text: "·" }),
						el("span", { text: `剩 ${fmtCount(plan.remaining)} / ${fmtCount(plan.total)} credits` }),
					]),
				);
			}
			return card;
		}

		async function requestGoAccountChange(body, successMessage) {
			try {
				await api("/go-accounts", { method: "POST", body: JSON.stringify(body) });
				toast(successMessage);
				await loadOverview(true);
				return true;
			} catch (error) {
				toast(error?.message ?? "账号操作失败", "error");
				return false;
			}
		}

		function buildManagedGoAccountRow(account) {
			const row = el("div", { class: "dsh-q-go-account-admin", dataset: { managedAccount: account.id } });
			const nameInput = el("input", {
				type: "text",
				maxlength: "80",
				value: account.name ?? "",
				"aria-label": "账号名称",
				dataset: { field: "go-name" },
			});
			const rename = el("button", {
				class: "dsh-q-btn",
				type: "button",
				text: "保存名称",
				dataset: { action: "go-rename", goId: account.id },
				onClick: async () => {
					rename.disabled = true;
					await requestGoAccountChange(
						{ action: "rename", id: account.id, name: nameInput.value.trim() },
						"账号名称已保存",
					);
				},
			});
			row.appendChild(el("div", { class: "dsh-q-go-admin-row" }, [nameInput, rename]));

			const statusTone = account.enabled === false ? null : account.hasKey === true ? "ok" : "warn";
			const statusText =
				account.enabled === false ? "已停用" : account.hasKey === true ? "已启用" : "未配置 Key";
			const statusPill = el("span", {
				class: "dsh-q-pill",
				...(statusTone ? { dataset: { tone: statusTone } } : {}),
				text: statusText,
			});
			const toggle = el("button", {
				class: "dsh-q-btn",
				type: "button",
				text: account.enabled === false ? "启用" : "停用",
				dataset: { action: "go-toggle", goId: account.id },
				onClick: async () => {
					toggle.disabled = true;
					await requestGoAccountChange(
						{ action: "set-enabled", id: account.id, enabled: account.enabled === false },
						account.enabled === false ? "账号已启用" : "账号已停用",
					);
				},
			});
			const remove = el("button", {
				class: "dsh-q-btn",
				type: "button",
				text: "删除",
				dataset: { kind: "danger", action: "go-remove", goId: account.id },
				onClick: async () => {
					remove.disabled = true;
					await requestGoAccountChange({ action: "remove", id: account.id }, "账号已删除");
				},
			});
			row.appendChild(el("div", { class: "dsh-q-go-admin-status" }, [statusPill, toggle, remove]));

			const keyInput = el("input", {
				type: "password",
				placeholder: "输入新的 API Key",
				autocomplete: "new-password",
				spellcheck: "false",
				"aria-label": `${account.name ?? "账号"} 的新 API Key`,
				dataset: { field: "go-replace-key" },
			});
			const replace = el("button", {
				class: "dsh-q-btn",
				type: "button",
				text: "替换 Key",
				dataset: { action: "go-replace-key", goId: account.id },
				onClick: async () => {
					const key = keyInput.value.trim();
					if (key === "") {
						toast("请填写新的 API Key", "error");
						return;
					}
					replace.disabled = true;
					try {
						await requestGoAccountChange({ action: "replace-key", id: account.id, key }, "API Key 已替换");
					} finally {
						keyInput.value = "";
					}
				},
			});
			row.appendChild(el("div", { class: "dsh-q-go-admin-row" }, [keyInput, replace]));
			return row;
		}

		function buildGoAccountSettings(view) {
			const goAccounts = Array.isArray(view?.go?.accounts) ? view.go.accounts : [];
			const managed = goAccounts.filter((account) => account?.managed === true);
			const envFallback = goAccounts.filter((account) => account?.managed !== true);
			const section = el("div", { class: "dsh-q-go-admin", dataset: { goAdmin: "accounts" } });
			section.appendChild(el("div", { class: "dsh-q-subhead", text: "OpenCode Go 账号" }));
			section.appendChild(
				el("div", {
					class: "dsh-q-note",
					text: "每个账号的额度分别读取。API Key 只保存在 DSH 凭据存储中，不会回显到界面。",
				}),
			);
			if (managed.length === 0 && envFallback.length > 0) {
				section.appendChild(
					el("div", {
						class: "dsh-q-note",
						text: "尚未添加账号，当前使用环境变量中的 OpenCode Go API Key。",
					}),
				);
			}
			for (const account of managed) section.appendChild(buildManagedGoAccountRow(account));

			const add = el("div", { class: "dsh-q-go-account-admin", dataset: { goAdd: "true" } });
			const addName = el("input", {
				type: "text",
				maxlength: "80",
				placeholder: "账号名称",
				"aria-label": "新账号名称",
				dataset: { field: "go-add-name" },
			});
			const addKey = el("input", {
				type: "password",
				placeholder: "输入 API Key",
				autocomplete: "new-password",
				spellcheck: "false",
				"aria-label": "新账号 API Key",
				dataset: { field: "go-add-key" },
			});
			const addButton = el("button", {
				class: "dsh-q-btn",
				type: "button",
				text: "添加账号",
				dataset: { kind: "primary", action: "go-add" },
				onClick: async () => {
					const key = addKey.value.trim();
					if (key === "") {
						toast("请填写 API Key", "error");
						return;
					}
					addButton.disabled = true;
					try {
						const saved = await requestGoAccountChange(
							{ action: "add", name: addName.value.trim(), key },
							"账号已添加",
						);
						if (saved) addName.value = "";
					} finally {
						addKey.value = "";
						addButton.disabled = false;
					}
				},
			});
			add.appendChild(el("div", { class: "dsh-q-go-admin-row" }, [addName, addKey]));
			add.appendChild(el("div", { class: "dsh-q-go-admin-row", style: "justify-content:flex-end" }, [addButton]));
			section.appendChild(add);
			return section;
		}

		function buildSettings(view) {
			const config = view?.config ?? state.config ?? {};
			const dsCred = view?.deepseek?.credentials ?? {};
			const goCred = view?.go?.credentials ?? {};
			const otherCred = view?.credentials ?? {
				glmKey: view?.other?.glm?.configured === true,
				mimoKey: view?.other?.mimo?.configured === true,
			};
			const pane = el("div", { class: "dsh-q-card" });

			const fields = el("div", { class: "dsh-q-fields" });
			const refresh = el("select", { "aria-label": "自动刷新" });
			for (const value of [1, 5, 15, 30, 60]) {
				const option = el("option", { value: String(value), text: `${value} 分钟` });
				if (Number(config.refreshMinutes ?? 5) === value) option.selected = true;
				refresh.appendChild(option);
			}
			fields.appendChild(el("div", { class: "dsh-q-field" }, [el("label", { text: "自动刷新" }), refresh]));

			const dsUsage = el("input", { type: "checkbox", "aria-label": "显示官网用量" });
			dsUsage.checked = config.deepseekUsage !== false;
			fields.appendChild(el("div", { class: "dsh-q-field" }, [el("label", { text: "显示 DeepSeek 官网用量" }), dsUsage]));

			const goUsage = el("input", { type: "checkbox", "aria-label": "显示分模型用量" });
			goUsage.checked = config.goUsage !== false;
			fields.appendChild(el("div", { class: "dsh-q-field" }, [el("label", { text: "显示 Go 分模型用量" }), goUsage]));

			const autoCalibrate = el("input", { type: "checkbox", "aria-label": "自动校准分模型额度" });
			autoCalibrate.checked = config.autoCalibrate !== false;
			fields.appendChild(
				el("div", { class: "dsh-q-field" }, [el("label", { text: "自动校准分模型额度" }), autoCalibrate]),
			);

			const baseUrl = el("input", {
				type: "text",
				value: config.deepseekBaseUrl ?? "https://api.deepseek.com",
				"aria-label": "DeepSeek API 地址",
				dataset: { field: "baseUrl" },
			});
			fields.appendChild(el("div", { class: "dsh-q-field" }, [el("label", { text: "DeepSeek API 地址" }), baseUrl]));

			fields.appendChild(el("div", { class: "dsh-q-subhead", text: "分模型月额度（USD，按官网标价）" }));
			const quotaInputs = {};
			for (const [id, label] of [
				["deepseek-v4.1-flash", "DeepSeek V4.1 Flash"],
				["glm-5.3-flash", "GLM-5.3 Flash"],
				["mimo-v2.6-flash", "MiMo V2.6 Flash"],
			]) {
				const input = el("input", {
					type: "number",
					min: "0",
					max: "10000",
					step: "1",
					value: String(config.modelQuotaOverrides?.[id] ?? ""),
					placeholder: "自动",
					"aria-label": `${label} 月额度`,
					dataset: { field: `quota-${id}` },
				});
				quotaInputs[id] = input;
				fields.appendChild(el("div", { class: "dsh-q-field" }, [el("label", { text: label }), input]));
			}
			fields.appendChild(
				el("div", { class: "dsh-q-note", text: "留空自动，填数字手动。" }),
			);
			pane.appendChild(fields);

			const actions = el("div", { class: "dsh-q-actions" });
			const save = el("button", {
				class: "dsh-q-btn",
				dataset: { kind: "primary" },
				text: "保存设置",
				onClick: async () => {
					save.disabled = true;
					try {
						const modelQuotas = {};
						for (const [id, input] of Object.entries(quotaInputs)) {
							if (input.value.trim() === "") continue;
							const n = Number(input.value);
							if (Number.isFinite(n) && n >= 0) modelQuotas[id] = n;
						}
						const body = await api("/config/save", {
							method: "POST",
							body: JSON.stringify({
								refreshMinutes: Number(refresh.value),
								deepseekUsage: dsUsage.checked,
								goUsage: goUsage.checked,
								autoCalibrate: autoCalibrate.checked,
								deepseekBaseUrl: baseUrl.value.trim(),
								modelQuotas,
							}),
						});
						state.config = body.config;
						toast("设置已保存");
						scheduleOverview();
						await loadOverview(true);
					} catch (error) {
						toast(error?.message ?? "保存失败", "error");
					} finally {
						save.disabled = false;
					}
				},
			});
			const refreshNow = el("button", {
				class: "dsh-q-btn",
				text: "立即刷新",
				onClick: async () => {
					toast("正在刷新…");
					await loadOverview(true);
				},
			});
			actions.append(refreshNow, save);
			pane.appendChild(actions);
			pane.appendChild(buildGoAccountSettings(view));

			const credentials = el("div", { class: "dsh-q-credentials" });
			credentials.appendChild(
				el("div", { class: "dsh-q-cred", dataset: { ok: String(dsCred.apiKey === true) } }, [
					el("i"),
					el("span", { text: "DeepSeek API Key" }),
				]),
			);
			credentials.appendChild(
				el("div", { class: "dsh-q-cred", dataset: { ok: String(dsCred.account === true) } }, [
					el("i"),
					el("span", { text: "DeepSeek 账号" }),
				]),
			);
			credentials.appendChild(
				el("div", { class: "dsh-q-cred", dataset: { ok: String(goCred.key === true) } }, [
					el("i"),
					el("span", { text: "OpenCode Go Key" }),
				]),
			);
			if (otherCred.glmKey === true) {
				credentials.appendChild(
					el("div", { class: "dsh-q-cred", dataset: { ok: "true" } }, [el("i"), el("span", { text: "GLM Key" })]),
				);
			}
			if (otherCred.mimoKey === true) {
				credentials.appendChild(
					el("div", { class: "dsh-q-cred", dataset: { ok: "true" } }, [el("i"), el("span", { text: "MiMo Key" })]),
				);
			}
			pane.appendChild(credentials);

			pane.appendChild(
				el("div", { class: "dsh-q-actions", style: "justify-content:flex-start;margin-top:8px" }, [
					el("a", {
						class: "dsh-q-link",
						href: "https://platform.deepseek.com/usage",
						target: "_blank",
						rel: "noreferrer",
						text: "DeepSeek 官网",
					}),
					el("a", {
						class: "dsh-q-link",
						href: "https://opencode.ai/console",
						target: "_blank",
						rel: "noreferrer",
						text: "OpenCode 控制台",
					}),
				]),
			);
			return pane;
		}

		//#endregion

		//#region shell

		function buildHeader() {
			const current = state.currentModel ?? state.view?.currentModel;
			const currentLabel = current
				? current.isGo
					? `当前 · ${current.label ?? modelLabel(current.model)}`
					: `当前 · ${current.provider === "deepseek-account" ? "DeepSeek 账号" : "DeepSeek API"}`
				: null;
			const refresh = el("button", {
				class: "dsh-q-iconbtn",
				title: "刷新额度",
				"aria-label": "刷新额度",
				dataset: { spin: String(state.loading || state.badgeLoading) },
				onClick: () => {
					void loadOverview(true);
				},
			});
			refresh.appendChild(svgIcon(ICONS.refresh, 14));
			const close = el("button", {
				class: "dsh-q-iconbtn",
				title: "关闭",
				"aria-label": "关闭",
				onClick: () => closePanel(),
			});
			close.appendChild(svgIcon(ICONS.close, 14));
			return el("header", { class: "dsh-q-head" }, [
				el("div", { class: "dsh-q-brand-mark", text: "¥" }),
				el("div", { class: "dsh-q-brand" }, [
					el("div", { class: "dsh-q-title", text: "额度总览" }),
					el("div", { class: "dsh-q-sub" }, [
						currentLabel ? el("span", { class: "dsh-q-current", text: currentLabel }) : el("span", { text: "DeepSeek · OpenCode Go" }),
					]),
				]),
				el("div", { class: "dsh-q-head-actions" }, [refresh, close]),
			]);
		}

		function buildTabs() {
			const tabs = el("nav", { class: "dsh-q-tabs" });
			const hasGlm = state.view?.other?.glm?.configured === true;
			const hasMimo = state.view?.other?.mimo?.configured === true;
			const items = [
				["deepseek", "DeepSeek", state.badge?.deepseekCritical === true],
				["go", "Go", state.badge?.goCritical === true],
				...(hasGlm ? [["glm", "GLM", false]] : []),
				...(hasMimo ? [["mimo", "MiMo", false]] : []),
				["settings", "设置", false],
			];
			for (const [key, label, alert] of items) {
				const button = el("button", {
					class: "dsh-q-tab",
					dataset: { active: String(state.tab === key), alert: String(alert) },
					onClick: () => {
						state.tab = key;
						render();
					},
				});
				button.appendChild(el("span", { text: label }));
				button.appendChild(el("span", { class: "dsh-q-tab-dot" }));
				tabs.appendChild(button);
			}
			return tabs;
		}

		function buildSkeleton() {
			const wrap = el("div", { class: "dsh-q-skeleton" });
			wrap.appendChild(el("div", { class: "dsh-q-sk", style: "height:92px" }));
			wrap.appendChild(el("div", { class: "dsh-q-sk", style: "height:150px" }));
			wrap.appendChild(el("div", { class: "dsh-q-sk", style: "height:110px" }));
			return wrap;
		}

		function buildBody() {
			if (state.tab === "settings") {
				if (!state.view) {
					return el("div", { class: "dsh-q-body" }, [
						el("div", { class: "dsh-q-card" }, [el("div", { class: "dsh-q-spinner" }), el("div", { class: "dsh-q-note", text: "正在读取设置…" })]),
					]);
				}
				return el("div", { class: "dsh-q-body" }, [buildSettings(state.view)]);
			}
			if (!state.view) {
				return el("div", { class: "dsh-q-body" }, [buildSkeleton()]);
			}
			const body = el("div", { class: "dsh-q-body" });
			if (state.error) {
				body.appendChild(
					el("div", { class: "dsh-q-warning" }, [
						el("div", { style: "flex:1" }, [el("b", { text: "刷新失败" }), el("div", { text: state.error })]),
						el("button", { class: "dsh-q-btn", text: "重试", onClick: () => loadOverview(true) }),
					]),
				);
			}
			if (state.tab === "glm") {
				body.appendChild(buildGlmPanel(state.view.other?.glm));
				return body;
			}
			if (state.tab === "mimo") {
				body.appendChild(buildMimoPanel(state.view.other?.mimo));
				return body;
			}
			if (state.tab === "deepseek") {
				body.appendChild(buildBalanceCard(state.view.deepseek));
				body.appendChild(buildDeepSeekUsage(state.view.deepseek));
			} else {
				body.appendChild(buildGoPlan(state.view.go));
				const goModels = buildGoModels(state.view.go);
				if (goModels) body.appendChild(goModels);
				body.appendChild(
					el("div", { class: "dsh-q-actions", style: "justify-content:flex-start" }, [
						el("a", {
							class: "dsh-q-link",
							href: state.view.go?.consoleUrl ?? "https://opencode.ai/console",
							target: "_blank",
							rel: "noreferrer",
							text: "OpenCode 控制台",
						}),
					]),
				);
			}
			return body;
		}

		function buildFooter() {
			const stamp = state.viewAt ? `更新于 ${fmtTime(state.viewAt)}` : state.loading ? "正在读取…" : "未更新";
			return el("footer", { class: "dsh-q-foot" }, [
				el("div", { class: "dsh-q-foot-left" }, [
					el("span", { text: stamp }),
					state.loading ? el("span", { class: "dsh-q-spinner", style: "width:10px;height:10px;border-width:1.5px;margin:0" }) : null,
				]),
			]);
		}

		function buildPanel() {
			const panel = el("section", {
				class: "dsh-q-panel",
				role: "dialog",
				"aria-modal": "false",
				"aria-label": "额度总览",
				tabindex: "-1",
			});
			panel.append(buildHeader(), buildTabs(), buildBody(), buildFooter());
			if (state.toast) {
				panel.appendChild(el("div", { class: "dsh-q-toast", dataset: { tone: state.toastTone }, text: state.toast }));
			}
			return panel;
		}

		function render() {
			updateFab();
			if (!state.open) {
				if (state.root) {
					state.root.remove();
					state.root = null;
				}
				return;
			}
			const active = document.activeElement;
			const field = active && active.dataset ? active.dataset.field : null;
			const scroll = state.root?.querySelector(".dsh-q-body")?.scrollTop ?? 0;
			const next = buildPanel();
			if (state.root) state.root.replaceWith(next);
			else document.body.appendChild(next);
			state.root = next;
			const nextBody = next.querySelector(".dsh-q-body");
			if (nextBody && scroll > 0) nextBody.scrollTop = scroll;
			if (field) {
				const restored = next.querySelector(`[data-field="${field}"]`);
				if (restored && typeof restored.focus === "function") restored.focus();
			}
		}

		function openPanel() {
			if (state.open) return;
			const key = currentProviderKey();
			if (key && state.badge?.[key]?.configured === true) state.tab = key;
			state.open = true;
			render();
			if (state.view === null || Date.now() - state.viewAt > 60_000) {
				void loadOverview(false);
			}
			window.setTimeout(() => {
				if (state.root) state.root.focus();
			}, 0);
			scheduleOverview();
		}

		function closePanel() {
			if (!state.open) return;
			state.open = false;
			if (state.overviewTimer) {
				window.clearTimeout(state.overviewTimer);
				state.overviewTimer = 0;
			}
			render();
			if (state.fab) state.fab.focus();
		}

		function togglePanel() {
			if (state.open) closePanel();
			else openPanel();
		}

		//#endregion

		//#region lifecycle

		function onOutside(event) {
			if (!state.open) return;
			const target = event.target;
			if (!(target instanceof Node)) return;
			if (state.root && state.root.contains(target)) return;
			if (state.fab && (target === state.fab || state.fab.contains(target))) return;
			closePanel();
		}

		function onKey(event) {
			if (event.key === "Escape" && state.open) {
				event.preventDefault();
				event.stopPropagation();
				closePanel();
			}
		}

		function onVisible() {
			if (document.hidden) return;
			void loadBadge(true);
			if (state.open) void loadOverview(false);
		}

		function mount() {
			ensureStyle();
			const fab = el(
				"button",
				{
					class: "dsh-q-fab",
					type: "button",
					title: "额度总览",
					"aria-label": "额度总览",
					"aria-haspopup": "dialog",
				},
				[
					el("span", { class: "dsh-q-fab-icon" }, [svgIcon(ICONS.wallet, 16)]),
					el("span", { class: "dsh-q-fab-text", text: "额度…" }),
					el("span", { class: "dsh-q-fab-spin" }),
					el("span", { class: "dsh-q-fab-dot" }),
				],
			);
			fab.addEventListener("click", () => togglePanel());
			state.fab = fab;
			document.body.appendChild(fab);

			state.onOutside = onOutside;
			state.onKey = onKey;
			state.onVisible = onVisible;
			document.addEventListener("pointerdown", state.onOutside, true);
			document.addEventListener("keydown", state.onKey, true);
			document.addEventListener("visibilitychange", state.onVisible);

			updateFab();
			void loadBadge(true);
			state.badgeTimer = window.setInterval(() => {
				if (!document.hidden) void loadBadge(false);
			}, BADGE_MS);
		}

		function unmount() {
			if (state.badgeTimer) window.clearInterval(state.badgeTimer);
			if (state.overviewTimer) window.clearTimeout(state.overviewTimer);
			if (state.toastTimer) window.clearTimeout(state.toastTimer);
			state.badgeTimer = 0;
			state.overviewTimer = 0;
			state.toastTimer = 0;
			if (state.onOutside) document.removeEventListener("pointerdown", state.onOutside, true);
			if (state.onKey) document.removeEventListener("keydown", state.onKey, true);
			if (state.onVisible) document.removeEventListener("visibilitychange", state.onVisible);
			if (state.root) state.root.remove();
			if (state.fab) state.fab.remove();
			const style = document.querySelector('style[data-plugin-css="' + NS + '"]');
			if (style) style.remove();
			state.root = null;
			state.fab = null;
			state.view = null;
			state.badge = null;
			state.open = false;
		}

		const inject = [];

		function apply(ctx) {
			if (globalThis.__DSH_QUOTA_DASHBOARD_APPLIED__ === true) return;
			globalThis.__DSH_QUOTA_DASHBOARD_APPLIED__ = true;
			state.applied = true;
			mount();
			ctx.effect(
				() => () => {
					globalThis.__DSH_QUOTA_DASHBOARD_APPLIED__ = false;
					unmount();
				},
				"quota: unmount surfaces",
			);
			console.info("[quota-dashboard] client bundle " + BUILD);
		}

		exports.apply = apply;
		exports.inject = inject;
		exports.BUILD = BUILD;
		return module.exports;
	},
});
