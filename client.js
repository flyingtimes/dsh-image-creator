/**
 * dsh-image-creator — client half.
 *
 * A GPT-Image2 prompt gallery over the awesome-gpt-image-2 dataset, modeled
 * on https://gpt-image2.canghe.ai/: hero metrics, featured strip,
 * search + category/style/scene filters, a lazy case grid with one-click
 * prompt copy, a fullscreen case preview (full prompt, source, GitHub,
 * prev/next), and the industrial template section with guidance/pitfalls.
 *
 * Data comes from the host half's routes under /image-gallery
 * (cases.json, style-library.json, images/*).
 *
 * Two surfaces, mirroring raiden-arcade's proven wiring:
 *   - a launcher badge in the sidebar footer (sidebar.footer.action)
 *   - a fullscreen overlay (shell.overlay)
 */
window.__ModuleLoader__.load({
  id: "dsh-image-creator",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

    var React = require("react");
    var jsx = require("react/jsx-runtime");

    var BASE = "/image-gallery";
    var PAGE_SIZE = 48;
    var FEATURED_STRIP = 8;

    // ───────────────────────── styles ─────────────────────────
    var CSS_TAG = "dsh-image-creator/gallery.css";
    var CSS = [
      ".igc-launch{width:100%;height:49px;color:var(--dsw-alias-label-primary,#e8ecf4);cursor:pointer;background:transparent;border:none;border-radius:12px;align-items:center;gap:8px;padding:0 8px 0 6px;font-family:inherit;font-size:14px;display:inline-flex;overflow:hidden}",
      ".igc-launch:hover{background:var(--dsw-alias-interactive-bg-hover-solid,rgba(255,255,255,.08))}",
      ".igc-launch[data-active]{background:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.12))}",
      ".igc-launch .igc-bolt{color:var(--dsw-alias-accent,#7ab8ff);flex:none;display:inline-flex}",
      ".igc-launch-label{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}",
      ".igc-overlay{position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:22px;background:rgba(4,7,15,.45);backdrop-filter:blur(6px);color:#e6ebf5;font-family:ui-sans-serif,system-ui,'PingFang SC','Microsoft YaHei',sans-serif}",
      ".igc-overlay[data-open]{display:flex}",
      ".igc-panel{width:min(1280px,96vw);height:min(840px,92vh);border-radius:16px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(159,208,255,.35) transparent;border:1px solid rgba(255,255,255,.14);background:linear-gradient(180deg,rgba(15,20,35,.985),rgba(9,13,24,.985));box-shadow:0 24px 80px rgba(0,0,0,.55),0 2px 10px rgba(0,0,0,.35)}",
      ".igc-topbar{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:12px;padding:12px 20px;border-bottom:1px solid rgba(255,255,255,.08);background:rgba(10,14,26,.94);backdrop-filter:blur(8px)}",
      ".igc-topbar-title{font-size:15px;font-weight:700;letter-spacing:.06em;color:#9fd0ff}",
      ".igc-topbar-sub{font-size:12px;color:#8291ad}",
      ".igc-topbar-close{margin-left:auto;width:30px;height:30px;border-radius:8px;border:1px solid rgba(159,208,255,.25);background:rgba(159,208,255,.08);color:#e6ebf5;cursor:pointer;font-size:14px;line-height:1;display:inline-flex;align-items:center;justify-content:center}",
      ".igc-topbar-close:hover{background:rgba(159,208,255,.18)}",
      ".igc-page{max-width:1280px;margin:0 auto;padding:28px 24px 60px}",
      ".igc-hero{display:flex;flex-direction:column;gap:10px;padding:26px 26px 24px;border:1px solid rgba(255,255,255,.09);border-radius:18px;background:linear-gradient(135deg,rgba(64,120,255,.14),rgba(140,80,255,.08) 55%,rgba(255,255,255,.02))}",
      ".igc-eyebrow{font-size:12px;letter-spacing:.18em;color:#8fb7ff;text-transform:uppercase}",
      ".igc-h1{margin:0;font-size:clamp(22px,3.2vw,34px);line-height:1.25;font-weight:800}",
      ".igc-hero p{margin:0;max-width:70ch;color:#a9b6cf;font-size:14px;line-height:1.7}",
      ".igc-hero-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:6px}",
      ".igc-btn{display:inline-flex;align-items:center;gap:7px;border-radius:10px;padding:8px 14px;font-size:13px;font-family:inherit;cursor:pointer;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#e6ebf5;text-decoration:none}",
      ".igc-btn:hover{background:rgba(255,255,255,.1)}",
      ".igc-btn-primary{background:linear-gradient(135deg,#3f7dff,#7a5cff);border-color:transparent;font-weight:600}",
      ".igc-btn-primary:hover{filter:brightness(1.12)}",
      ".igc-metrics{display:flex;flex-wrap:wrap;gap:22px;margin-top:14px}",
      ".igc-metric{display:flex;align-items:baseline;gap:6px}",
      ".igc-metric strong{font-size:22px;color:#9fd0ff}",
      ".igc-metric span{font-size:12px;color:#8291ad}",
      ".igc-section{margin-top:36px}",
      ".igc-section-head{display:flex;align-items:baseline;gap:10px;margin-bottom:14px}",
      ".igc-section-title{font-size:18px;font-weight:700}",
      ".igc-section-note{font-size:12px;color:#8291ad}",
      ".igc-strip{display:flex;gap:12px;overflow-x:auto;padding-bottom:8px;scrollbar-width:thin}",
      ".igc-strip-item{flex:none;width:190px;cursor:pointer;border:1px solid rgba(255,255,255,.1);border-radius:14px;overflow:hidden;background:rgba(255,255,255,.03);transition:transform .15s ease,border-color .15s ease}",
      ".igc-strip-item:hover{transform:translateY(-3px);border-color:rgba(122,184,255,.5)}",
      ".igc-strip-img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:linear-gradient(135deg,#1a2338,#101627)}",
      ".igc-strip-cap{padding:8px 10px;font-size:12px;line-height:1.5;min-height:44px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:#c6d0e4}",
      ".igc-strip-badge{position:absolute}",
      ".igc-filters{position:sticky;top:55px;z-index:10;display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 14px;border:1px solid rgba(255,255,255,.09);border-radius:14px;background:rgba(13,18,32,.95);backdrop-filter:blur(8px)}",
      ".igc-input,.igc-select{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);color:#e6ebf5;border-radius:9px;padding:8px 11px;font-size:13px;font-family:inherit;outline:none;min-width:0}",
      ".igc-input{flex:1 1 220px}",
      ".igc-input:focus,.igc-select:focus{border-color:rgba(122,184,255,.6)}",
      ".igc-select{max-width:220px}",
      ".igc-count{font-size:12px;color:#8291ad;white-space:nowrap}",
      ".igc-catchips{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}",
      ".igc-chip{border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:#c6d0e4;border-radius:999px;padding:4px 11px;font-size:12px;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:6px}",
      ".igc-chip:hover{border-color:rgba(122,184,255,.5)}",
      ".igc-chip[data-on]{background:rgba(63,125,255,.22);border-color:rgba(122,184,255,.7);color:#cfe4ff}",
      ".igc-chip em{font-style:normal;color:#8291ad;font-size:11px}",
      ".igc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(248px,1fr));gap:16px}",
      ".igc-card{display:flex;flex-direction:column;border:1px solid rgba(255,255,255,.1);border-radius:14px;overflow:hidden;background:rgba(255,255,255,.03);transition:transform .15s ease,border-color .15s ease}",
      ".igc-card:hover{transform:translateY(-3px);border-color:rgba(122,184,255,.45)}",
      ".igc-card-imgwrap{position:relative;cursor:pointer;background:linear-gradient(135deg,#1a2338,#101627)}",
      ".igc-card-img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block}",
      ".igc-card-meta{display:flex;align-items:center;gap:8px;padding:9px 12px 0;font-size:11px;color:#8291ad}",
      ".igc-cat{color:#9fd0ff;background:rgba(63,125,255,.14);border-radius:6px;padding:2px 7px;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".igc-src{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;text-align:right}",
      ".igc-card h3{margin:7px 12px 0;font-size:14px;line-height:1.5;font-weight:600;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:42px}",
      ".igc-card .igc-prompt{margin:6px 12px 0;font-size:12px;line-height:1.65;color:#98a5bf;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}",
      ".igc-tags{display:flex;flex-wrap:wrap;gap:6px;padding:9px 12px 0}",
      ".igc-tag{font-size:11px;color:#b9a8ff;background:rgba(140,110,255,.12);border-radius:6px;padding:2px 7px}",
      ".igc-card-actions{display:flex;gap:8px;align-items:center;padding:10px 12px 12px;margin-top:auto}",
      ".igc-act{display:inline-flex;align-items:center;gap:6px;border-radius:8px;padding:6px 10px;font-size:12px;cursor:pointer;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:#e6ebf5;font-family:inherit;text-decoration:none;white-space:nowrap}",
      ".igc-act:hover{background:rgba(255,255,255,.12)}",
      ".igc-act[data-done]{border-color:rgba(110,220,160,.55);color:#8fe6bb}",
      ".igc-act-primary{background:linear-gradient(135deg,rgba(63,125,255,.9),rgba(122,92,255,.9));border-color:transparent;font-weight:600}",
      ".igc-act-primary:hover{filter:brightness(1.12);background:linear-gradient(135deg,rgba(63,125,255,.9),rgba(122,92,255,.9))}",
      ".igc-act-ghost{margin-left:auto;padding:6px 8px}",
      ".igc-act[data-on]{border-color:rgba(122,184,255,.7);background:rgba(63,125,255,.22);color:#cfe4ff}",
      ".igc-guide{position:fixed;inset:0;z-index:10025;display:none;align-items:center;justify-content:center;padding:22px;background:rgba(4,7,15,.55);backdrop-filter:blur(4px);color:#e6ebf5;font-family:ui-sans-serif,system-ui,'PingFang SC','Microsoft YaHei',sans-serif}",
      ".igc-guide[data-open]{display:flex}",
      ".igc-guide-box{width:min(600px,94vw);max-height:min(600px,90vh);overflow-y:auto;border-radius:16px;border:1px solid rgba(255,255,255,.14);background:linear-gradient(180deg,rgba(15,20,35,.985),rgba(9,13,24,.985));box-shadow:0 24px 80px rgba(0,0,0,.55);padding:20px 22px}",
      ".igc-guide-head{display:flex;align-items:center;gap:10px;margin-bottom:14px}",
      ".igc-guide-title{font-size:15px;font-weight:700;color:#9fd0ff;margin:0}",
      ".igc-guide-close{margin-left:auto;width:30px;height:30px;border-radius:8px;border:1px solid rgba(159,208,255,.25);background:rgba(159,208,255,.08);color:#e6ecf5;cursor:pointer;font-size:14px;line-height:1;display:inline-flex;align-items:center;justify-content:center}",
      ".igc-guide-step{border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:13px 15px;margin-bottom:10px;background:rgba(255,255,255,.03)}",
      ".igc-guide-step h4{margin:0 0 8px;font-size:14px;color:#e6ebf5}",
      ".igc-guide-note{font-size:12.5px;color:#a9b6cf;line-height:1.7}",
      ".igc-guide-ok{color:#7ee2a8;font-weight:600}",
      ".igc-guide-bad{color:#ffb38a;font-weight:600}",
      ".igc-guide-cmd{font-family:ui-monospace,Menlo,monospace;font-size:12px;background:rgba(0,0,0,.35);border-radius:8px;padding:9px 11px;margin:9px 0;color:#cfe4ff;overflow-x:auto;white-space:pre}",
      ".igc-guide-tail{font-family:ui-monospace,Menlo,monospace;font-size:11px;color:#8291ad;background:rgba(0,0,0,.3);border-radius:8px;padding:8px 10px;max-height:110px;overflow:auto;white-space:pre-wrap;margin-top:9px}",
      ".igc-guide-bar{height:6px;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:10px}",
      ".igc-guide-bar i{display:block;height:100%;background:linear-gradient(90deg,#3f7dff,#7a5cff)}",
      ".igc-guide-actions{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}",
      ".igc-smart{display:flex;align-items:center;gap:10px;margin:0 0 14px;padding:9px 12px;border:1px solid rgba(122,184,255,.35);border-radius:10px;background:linear-gradient(135deg,rgba(63,125,255,.14),rgba(140,80,255,.10))}",
      ".igc-smart-badge{font-size:12px;font-weight:700;color:#9fd0ff;letter-spacing:.04em}",
      ".igc-smart-q{font-size:13px;color:#dfe7f5;min-width:0;flex:1}",
      ".igc-smart-clear{border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#e6ebf5;border-radius:8px;padding:4px 10px;font-size:12px;cursor:pointer;font-family:inherit}",
      ".igc-smart-clear:hover{background:rgba(255,255,255,.12)}",
      ".igc-smart-btn{flex:none;font-size:13px;padding:8px 12px}",
      ".igc-smart-btn[data-on]{border-color:rgba(122,184,255,.7);background:rgba(63,125,255,.22)}",
      ".igc-more{display:flex;justify-content:center;margin-top:22px}",
      ".igc-tpl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}",
      ".igc-tpl{border:1px solid rgba(255,255,255,.1);border-radius:14px;overflow:hidden;background:rgba(255,255,255,.03);display:flex;flex-direction:column}",
      ".igc-tpl-imgwrap{position:relative;cursor:inherit}",
      ".igc-tpl-img{width:100%;aspect-ratio:16/8;object-fit:cover;display:block;background:linear-gradient(135deg,#1a2338,#101627)}",
      ".igc-tpl-kind{position:absolute;left:10px;top:10px;font-size:11px;color:#0d1220;background:rgba(159,208,255,.85);border-radius:6px;padding:2px 8px;font-weight:700}",
      ".igc-tpl-body{padding:12px 14px 14px;display:flex;flex-direction:column;gap:8px}",
      ".igc-tpl h3{margin:0;font-size:15px;font-weight:700}",
      ".igc-tpl .igc-desc{margin:0;font-size:12.5px;line-height:1.65;color:#a9b6cf}",
      ".igc-tpl .igc-usewhen{margin:0;font-size:12px;line-height:1.6;color:#8fb7ff}",
      ".igc-tpl-list{margin:0;padding-left:18px;font-size:12px;line-height:1.7;color:#98a5bf}",
      ".igc-tpl-list.warn li{color:#e8b98a}",
      ".igc-examples{display:flex;flex-wrap:wrap;gap:6px}",
      ".igc-ex{font-size:11px;cursor:pointer;font-family:inherit;border-radius:6px;padding:3px 8px;border:1px dashed rgba(159,208,255,.4);color:#9fd0ff;background:transparent}",
      ".igc-ex:hover{background:rgba(63,125,255,.14)}",
      ".igc-preview{position:fixed;inset:0;z-index:10010;display:none;background:rgba(4,7,15,.82);backdrop-filter:blur(10px)}",
      ".igc-preview[data-open]{display:flex;align-items:center;justify-content:center;padding:26px}",
      ".igc-preview-box{display:flex;width:min(1180px,96vw);height:min(760px,90vh);border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,.12);background:#0d1220}",
      ".igc-preview-imgcol{flex:1.15 1 0;min-width:0;display:flex;align-items:center;justify-content:center;background:#080b14;position:relative}",
      ".igc-preview-img{max-width:100%;max-height:100%;object-fit:contain;display:block}",
      ".igc-preview-side{flex:1 1 0;min-width:0;display:flex;flex-direction:column;border-left:1px solid rgba(255,255,255,.1)}",
      ".igc-preview-head{flex:none;display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,.08)}",
      ".igc-preview-head h3{margin:0;font-size:16px;font-weight:700;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".igc-nav{width:30px;height:30px;border-radius:8px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.05);color:#e6ebf5;cursor:pointer;font-size:13px;display:inline-flex;align-items:center;justify-content:center}",
      ".igc-nav:hover{background:rgba(255,255,255,.12)}",
      ".igc-preview-info{flex:none;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 16px;border-bottom:1px solid rgba(255,255,255,.08);font-size:12px;color:#8291ad}",
      ".igc-preview-info a{color:#9fd0ff;text-decoration:none}",
      ".igc-preview-info a:hover{text-decoration:underline}",
      ".igc-preview-prompt{flex:1 1 auto;min-height:0;overflow:auto;padding:14px 16px;margin:0;white-space:pre-wrap;word-break:break-word;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;line-height:1.8;color:#c6d0e4}",
      ".igc-preview-foot{flex:none;display:flex;gap:10px;padding:12px 16px;border-top:1px solid rgba(255,255,255,.08)}",
      ".igc-empty{padding:60px 0;text-align:center;color:#8291ad;font-size:14px}",
      ".igc-loading{padding:80px 0;text-align:center;color:#8291ad;font-size:14px;letter-spacing:.1em}",
      ".igc-try{position:fixed;inset:0;z-index:10020;display:none;align-items:center;justify-content:center;padding:26px;background:rgba(4,7,15,.6);backdrop-filter:blur(8px);color:#e6ebf5;font-family:ui-sans-serif,system-ui,'PingFang SC','Microsoft YaHei',sans-serif}",
      ".igc-try[data-open]{display:flex}",
      ".igc-try-box{display:flex;width:min(1180px,95vw);height:min(720px,88vh);border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,.14);background:#0d1220;box-shadow:0 24px 80px rgba(0,0,0,.55)}",
      ".igc-try-left{flex:1 1 46%;min-width:0;display:flex;flex-direction:column;border-right:1px solid rgba(255,255,255,.1)}",
      ".igc-try-head{flex:none;display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.08);font-size:14px;font-weight:700}",
      ".igc-try-head span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".igc-try-close{width:30px;height:30px;border-radius:8px;border:1px solid rgba(159,208,255,.25);background:rgba(159,208,255,.08);color:#e6ebf5;cursor:pointer;font-size:13px;display:inline-flex;align-items:center;justify-content:center}",
      ".igc-try-close:hover{background:rgba(159,208,255,.18)}",
      ".igc-try-textarea{flex:1 1 auto;min-height:0;width:100%;resize:none;border:none;outline:none;background:transparent;color:#c6d0e4;padding:12px 14px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;line-height:1.8;scrollbar-width:thin}",
      ".igc-try-note{flex:none;padding:0 14px 8px;font-size:11.5px;line-height:1.7;color:#8291ad}",
      ".igc-try-actions{flex:none;display:flex;gap:10px;padding:10px 14px;border-top:1px solid rgba(255,255,255,.08)}",
      ".igc-try-right{flex:1 1 54%;min-width:0;display:flex;align-items:center;justify-content:center;background:#080b14;padding:14px}",
      ".igc-try-right img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px}",
      ".igc-try-placeholder{color:#5c6b85;font-size:13px;text-align:center;line-height:1.9;padding:0 30px}",
      ".igc-try-busy{color:#9fd0ff;animation:igcPulse 1.2s ease-in-out infinite}",
      "@keyframes igcPulse{0%,100%{opacity:.45}50%{opacity:1}}",
      ".igc-try-err{color:#ff9c9c;font-size:12px;line-height:1.7;word-break:break-all}",
      // ── template studio (shadcn-inspired: segmented controls, switches,
      //    swatches, soft cards, one accent) ──────────────────────────────
      ".igc-studio{position:fixed;inset:0;z-index:10040;display:none;align-items:center;justify-content:center;background:rgba(3,8,20,.66);backdrop-filter:blur(7px)}",
      ".igc-studio[data-open]{display:flex}",
      ".igc-st-card{width:min(1140px,95vw);height:min(780px,91vh);display:flex;flex-direction:column;border-radius:18px;border:1px solid rgba(159,208,255,.16);background:linear-gradient(180deg,#0d1626,#0a111e);box-shadow:0 24px 80px rgba(0,0,0,.55);overflow:hidden;animation:igcStIn .18s ease-out}",
      "@keyframes igcStIn{from{opacity:0;transform:translateY(10px) scale(.985)}to{opacity:1;transform:none}}",
      ".igc-st-head{display:flex;align-items:center;gap:12px;padding:13px 18px;border-bottom:1px solid rgba(159,208,255,.12)}",
      ".igc-st-title{font-size:15px;font-weight:700;color:#e8eefc;letter-spacing:.02em}",
      ".igc-st-sub{font-size:12px;color:#8291ad}",
      ".igc-st-x{margin-left:auto;width:30px;height:30px;border-radius:9px;border:1px solid rgba(159,208,255,.25);background:transparent;color:#9fd0ff;cursor:pointer;font-size:13px;line-height:1}",
      ".igc-st-x:hover{background:rgba(159,208,255,.15)}",
      ".igc-st-body{flex:1;min-height:0;display:flex}",
      ".igc-st-left{flex:0 0 344px;overflow-y:auto;padding:16px 16px 22px;border-right:1px solid rgba(159,208,255,.12)}",
      ".igc-st-right{flex:1;min-width:0;display:flex;flex-direction:column;padding:16px 18px;gap:10px;overflow:hidden}",
      ".igc-st-label{display:flex;align-items:center;gap:8px;font-size:10.5px;font-weight:700;letter-spacing:.1em;color:#7d8ca6;margin:0 0 8px;text-transform:uppercase}",
      ".igc-st-field{margin-bottom:15px}",
      ".igc-st-hint{font-size:11px;color:#5f6f8a;margin-top:5px}",
      ".igc-seg{display:inline-flex;padding:3px;gap:2px;border-radius:10px;background:rgba(148,163,184,.10);border:1px solid rgba(148,163,184,.14)}",
      ".igc-seg button{border:none;background:transparent;color:#9aa7bf;font-size:12px;padding:5px 12px;border-radius:8px;cursor:pointer;transition:all .15s;font-weight:500}",
      ".igc-seg button:hover{color:#dbe7ff}",
      ".igc-seg button[data-on]{background:var(--dsw-alias-interactive-bg-hover,#1f2c44);color:#fff;box-shadow:0 1px 5px rgba(0,0,0,.4)}",
      ".igc-swrow{display:flex;gap:9px;align-items:center}",
      ".igc-swatch{width:27px;height:27px;border-radius:50%;border:2px solid transparent;cursor:pointer;padding:0;transition:all .15s}",
      ".igc-swatch:hover{transform:scale(1.12)}",
      ".igc-swatch[data-on]{border-color:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.14)}",
      ".igc-swname{font-size:11.5px;color:#8291ad;margin-left:2px}",
      ".igc-switch{position:relative;width:38px;height:22px;border-radius:999px;background:rgba(148,163,184,.22);border:1px solid rgba(148,163,184,.18);cursor:pointer;transition:background .18s;flex:none}",
      ".igc-switch::after{content:'';position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#cbd5e1;transition:all .18s}",
      ".igc-switch[data-on]{background:var(--igc-sw,#3b82f6);border-color:transparent}",
      ".igc-switch[data-on]::after{left:17px;background:#fff}",
      ".igc-swrow .igc-swname{flex:1}",
      ".igc-st-left input[type=range]{width:100%;accent-color:#3b82f6;cursor:pointer}",
      ".igc-preset{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:6px}",
      ".igc-preset button{display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;border:1px solid rgba(159,208,255,.20);background:rgba(159,208,255,.06);color:#cfe3ff;font-size:12.5px;cursor:pointer;transition:all .15s}",
      ".igc-preset button:hover{background:rgba(159,208,255,.16);transform:translateY(-1px);box-shadow:0 4px 12px rgba(0,0,0,.3)}",
      ".igc-st-select{width:100%;padding:8px 10px;border-radius:10px;border:1px solid rgba(148,163,184,.22);background:rgba(148,163,184,.08);color:#dbe7ff;font-size:13px;outline:none}",
      ".igc-st-select:focus{border-color:#3b82f6;box-shadow:0 0 0 3px rgba(59,130,246,.22)}",
      ".igc-mockwrap{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;border-radius:14px;border:1px dashed rgba(159,208,255,.18);background:radial-gradient(120% 100% at 50% 0%,rgba(159,208,255,.07),rgba(2,8,20,.35));overflow:auto;padding:16px}",
      ".igc-promptbox{flex:none;height:148px;border-radius:12px;border:1px solid rgba(159,208,255,.14);background:rgba(2,8,20,.55);padding:11px 14px;font:12px/1.8 ui-monospace,Menlo,Consolas,monospace;color:#b9d1ef;overflow:auto;white-space:pre-wrap;word-break:break-word}",
      ".igc-st-actions{display:flex;gap:10px;align-items:center}",
      ".igc-st-primary{padding:9px 20px;border-radius:10px;border:none;background:linear-gradient(135deg,#3b82f6,#2563eb);color:#fff;font-weight:600;font-size:13px;cursor:pointer;box-shadow:0 4px 16px rgba(37,99,235,.42);transition:all .15s}",
      ".igc-st-primary:hover{filter:brightness(1.1);transform:translateY(-1px)}",
      ".igc-st-ghost{padding:9px 15px;border-radius:10px;border:1px solid rgba(159,208,255,.25);background:transparent;color:#9fd0ff;cursor:pointer;font-size:13px;transition:all .15s}",
      ".igc-st-ghost:hover{background:rgba(159,208,255,.12)}",
      ".igc-mframe{position:relative;background:var(--mb,#fff);border-radius:24px;border:1px solid rgba(148,163,184,.28);box-shadow:0 18px 55px rgba(0,0,0,.55);overflow:hidden;transition:all .25s ease}",
      ".igc-macbar{display:flex;align-items:center;gap:6px;padding:8px 12px;border-bottom:1px solid var(--mline);background:var(--mchrome)}",
      ".igc-macdot{width:9px;height:9px;border-radius:50%}",
      ".igc-macurl{flex:1;margin-left:8px;height:16px;border-radius:8px;background:var(--murl);font-size:8px;color:var(--msub);display:flex;align-items:center;justify-content:center}"
    ].join("");
    if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=\"" + CSS_TAG + "\"]") === null) {
      var styleTag = document.createElement("style");
      styleTag.dataset.plugin = "dsh-image-creator";
      styleTag.dataset.pluginCss = CSS_TAG;
      styleTag.textContent = CSS;
      document.head.appendChild(styleTag);
    }

    // ───────────────────────── shared open/close store ─────────────────────────
    var galleryStore = (function () {
      var open = false;
      var listeners = new Set();
      function emit() { for (var fn of Array.from(listeners)) fn(); }
      return {
        getSnapshot: function () { return open; },
        subscribe: function (fn) { listeners.add(fn); return function () { listeners.delete(fn); }; },
        open: function () { if (!open) { open = true; emit(); } },
        close: function () { if (open) { open = false; emit(); } },
        toggle: function () { open = !open; emit(); }
      };
    })();

    // ───────────────────────── data loading (cached module-level) ─────────────────────────
    var dataPromise = null;
    function loadData() {
      if (dataPromise === null) {
        // Prefer the translated dataset (cases_with_trans.json, produced by
        // scripts/translate-cases.mjs: every case gains prompt_zh); fall back
        // to the raw cases.json so the gallery works before translations exist.
        var pending = function (r) {
          var err = new Error("数据集准备中");
          err.pending = r.status === 503;
          return err;
        };
        dataPromise = Promise.all([
          fetch(BASE + "/cases_with_trans.json").then(function (r) {
            if (r.ok) return r.json();
            return fetch(BASE + "/cases.json").then(function (r2) {
              if (!r2.ok) { if (r2.status === 503) throw pending(r2); throw new Error("cases.json " + r2.status); }
              return r2.json();
            });
          }),
          fetch(BASE + "/style-library.json").then(function (r) {
            if (r.ok) return r.json();
            // during dataset provisioning every data route answers 503 — route
            // that to the download-progress UI instead of a hard error
            if (r.status === 503) throw pending(r);
            throw new Error("style-library.json " + r.status);
          })
        ]).catch(function (err) {
          dataPromise = null;
          throw err;
        });
      }
      return dataPromise;
    }

    function imgUrl(path) {
      // Only site-relative paths and inline data URLs are usable as img src;
      // anything else the dataset may carry is dropped (defense in depth).
      if (typeof path !== "string") return "";
      if (path.indexOf("/") === 0) return BASE + path;
      if (path.indexOf("data:image/") === 0) return path;
      return "";
    }
    // Anchor hrefs: allow https only — a poisoned dataset field carrying a
    // javascript:/data: URL must never become a clickable same-origin link.
    function safeUrl(u) { return typeof u === "string" && /^https:\/\//i.test(u) ? u : "#"; }
    function loc(value, lang) {
      if (value === null || value === undefined) return "";
      if (typeof value === "object") return value[lang] || value.zh || value.en || "";
      return value;
    }
    function copyText(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
      }
      return Promise.resolve(legacyCopy(text));
    }
    function legacyCopy(text) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      } catch (e) { /* best effort */ }
    }

    // ── persisted generation results (per case, newest 12) ──
    var GEN_KEY = "dsh-image-creator:generated:v1";
    function loadGenerated(caseId) {
      try {
        var m = JSON.parse(localStorage.getItem(GEN_KEY) || "{}");
        return m[String(caseId)] || null;
      } catch (e) { return null; }
    }
    function saveGenerated(caseId, rec) {
      try {
        var m = JSON.parse(localStorage.getItem(GEN_KEY) || "{}");
        m[String(caseId)] = rec;
        var keys = Object.keys(m);
        if (keys.length > 12) {
          keys.sort(function (a, b) { return new Date(m[a].updatedAt) - new Date(m[b].updatedAt); })
            .slice(0, keys.length - 12)
            .forEach(function (k) { delete m[k]; });
        }
        localStorage.setItem(GEN_KEY, JSON.stringify(m));
      } catch (e) { /* quota or private mode: skip */ }
    }

    function matchesQuery(c, q) {
      if (!q) return true;
      var hay = [c.title, c.promptPreview, c.sourceLabel, c.category, (c.styles || []).join(" "), (c.scenes || []).join(" ")].join(" ").toLowerCase();
      return q.toLowerCase().split(/\s+/).filter(Boolean).every(function (w) { return hay.indexOf(w) !== -1; });
    }

    // ───────────────────────── icons ─────────────────────────
    function GalleryIcon() {
      return jsx.jsxs("svg", { width: "17", height: "17", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", children: [
        jsx.jsx("rect", { x: "3", y: "3", width: "18", height: "18", rx: "3" }),
        jsx.jsx("circle", { cx: "9", cy: "9", r: "2" }),
        jsx.jsx("path", { d: "M21 15l-5-5L5 21" })
      ] });
    }

    // ───────────────────────── launcher + overlay shells ─────────────────────────
    function Launcher(props) {
      var open = React.useSyncExternalStore(galleryStore.subscribe, galleryStore.getSnapshot);
      var wide = !!props.wide;
      return jsx.jsx("button", {
        type: "button",
        className: "igc-launch",
        "data-active": open || undefined,
        "aria-label": open ? "关闭图片画廊" : "打开图片画廊",
        title: "GPT-Image2 提示词画廊",
        onClick: function () { galleryStore.toggle(); },
        children: wide
          ? [jsx.jsx("span", { className: "igc-bolt", key: "i", children: jsx.jsx(GalleryIcon, {}) }), jsx.jsx("span", { className: "igc-launch-label", key: "t", children: "图片画廊" })]
          : jsx.jsx("span", { className: "igc-bolt", children: jsx.jsx(GalleryIcon, {}) })
      });
    }

    function GalleryOverlay() {
      var open = React.useSyncExternalStore(galleryStore.subscribe, galleryStore.getSnapshot);
      React.useEffect(function () {
        if (!open) return undefined;
        function onKey(e) {
          if (e.key === "Escape") galleryStore.close();
        }
        window.addEventListener("keydown", onKey);
        return function () { window.removeEventListener("keydown", onKey); };
      }, [open]);
      // A floating layer over the DSH page, not a page takeover: translucent
      // backdrop (click to dismiss) + a centered panel with its own top bar and
      // scroll region; the page underneath stays visible around the panel.
      return jsx.jsx("div", {
        className: "igc-overlay",
        "data-open": open || undefined,
        onClick: function (e) { if (e.target === e.currentTarget) galleryStore.close(); },
        children: jsx.jsxs("div", {
          className: "igc-panel",
          onClick: function (e) { e.stopPropagation(); },
          children: [
            jsx.jsxs("div", { className: "igc-topbar", children: [
              jsx.jsx("span", { className: "igc-topbar-title", children: "GPT-Image2 提示词画廊" }),
              jsx.jsx("span", { className: "igc-topbar-sub", children: "awesome-gpt-image-2 · 仿 gpt-image2.canghe.ai" }),
              jsx.jsx("button", {
                type: "button", className: "igc-topbar-close",
                "aria-label": "关闭画廊", title: "关闭 (Esc)",
                onClick: function () { galleryStore.close(); },
                children: "✕"
              })
            ] }),
            jsx.jsx(GalleryBody, {})
          ]
        })
      });
    }

    // ───────────────────────── gallery body ─────────────────────────
    function GalleryBody() {
      var [data, setData] = React.useState(null);
      var [error, setError] = React.useState("");
      // dataset provisioning (npm installs): null | {phase, received, total, files, error}
      var [provision, setProvision] = React.useState(null);

      React.useEffect(function () {
        var alive = true;
        var poll = null;
        loadData().then(function (loaded) { if (alive) setData(loaded); })
          .catch(function (err) {
            if (!alive) return;
            if (err && err.pending) {
              // dataset is downloading on the host: poll /data-status until done
              setProvision({ phase: "downloading", received: 0, total: 0, files: 0, error: "" });
              poll = setInterval(function () {
                fetch(BASE + "/data-status").then(function (r) { return r.json(); }).then(function (s) {
                  if (!alive) return;
                  if (s.phase === "done") {
                    clearInterval(poll);
                    setProvision(null);
                    loadData().then(function (loaded) { if (alive) setData(loaded); })
                      .catch(function (e2) { if (alive) setError(String(e2 && e2.message || e2)); });
                  } else {
                    setProvision({ phase: s.phase, received: s.received, total: s.total, files: s.files, error: s.error || "" });
                  }
                }).catch(function () { /* transient poll failure: keep polling */ });
              }, 3000);
            } else {
              setError(String(err && err.message || err));
            }
          });
        return function () { alive = false; if (poll) clearInterval(poll); };
      }, []);

      var [query, setQuery] = React.useState("");
      var [cat, setCat] = React.useState("");
      var [sty, setSty] = React.useState("");
      var [sce, setSce] = React.useState("");
      // ── AI 语义筛选: {query, ids, provider, model} | null; ids are ranked ──
      var [smart, setSmart] = React.useState(null);
      var [smartBusy, setSmartBusy] = React.useState(false);
      var [smartError, setSmartError] = React.useState("");
      var [visible, setVisible] = React.useState(PAGE_SIZE);
      var [previewId, setPreviewId] = React.useState(null);
      var [tryId, setTryId] = React.useState(null);
      var [studioTpl, setStudioTpl] = React.useState(null);
      var [guideOpen, setGuideOpen] = React.useState(false);
      var gridRef = React.useRef(null);

      // ── ollama environment (试一试 gate): probe on mount, keep polling while
      // not ready or while the host half is pulling the draw model. ──
      var [ollama, setOllama] = React.useState(null);
      var ollamaRef = React.useRef(null);
      ollamaRef.current = ollama;
      var refreshOllama = function (force) {
        return fetch(BASE + "/ollama-status" + (force ? "?_=" + Date.now() : ""))
          .then(function (r) { return r.json(); })
          .then(function (j) { setOllama(j); return j; })
          .catch(function () { return null; });
      };
      React.useEffect(function () {
        var alive = true;
        refreshOllama(true);
        var timer = window.setInterval(function () {
          var s = ollamaRef.current;
          if (!s) return;
          var pulling = s.ensure && s.ensure.active;
          if (!s.running || !s.drawReady || pulling) refreshOllama(false);
        }, 2500);
        return function () { alive = false; window.clearInterval(timer); };
      }, []);

      var cases = data ? data[0].cases : [];
      var lib = data ? data[1] : null;
      var featured = React.useMemo(function () { return cases.filter(function (c) { return c.featured; }).slice(0, FEATURED_STRIP); }, [cases]);

      var byId = React.useMemo(function () {
        var m = {};
        cases.forEach(function (c) { m[c.id] = c; });
        return m;
      }, [cases]);

      var runSmart = function () {
        var q = query.trim();
        if (!q || smartBusy) { if (!q) setSmartError("请先在搜索框输入查询内容"); return; }
        setSmartBusy(true);
        setSmartError("");
        fetch(BASE + "/smart-search", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ query: q })
        }).then(function (r) { return r.text().then(function (t) {
          var p = null;
          try { p = t ? JSON.parse(t) : null; } catch (e) { p = null; }
          if (!r.ok || !p) throw new Error("HTTP " + r.status + (t ? "：" + t.slice(0, 200) : "：空响应"));
          return p;
        }); }).then(function (p) {
          setSmartBusy(false);
          if (p.ok) {
            setSmart({ query: p.query, ids: p.ids || [], provider: p.provider, model: p.model, routeSource: p.routeSource, rawTail: p.rawTail });
            setVisible(PAGE_SIZE);
            if (gridRef.current) gridRef.current.scrollIntoView({ behavior: "smooth" });
          } else {
            setSmartError(String(p.error || "AI 筛选失败"));
          }
        }).catch(function (e) {
          setSmartBusy(false);
          setSmartError(String(e && e.message || e));
        });
      };

      var filtered = React.useMemo(function () {
        if (smart) {
          return smart.ids.map(function (id) { return byId[id]; }).filter(Boolean).filter(function (c) {
            return (!cat || c.category === cat)
              && (!sty || (c.styles || []).indexOf(sty) !== -1)
              && (!sce || (c.scenes || []).indexOf(sce) !== -1);
          });
        }
        return cases.filter(function (c) {
          return matchesQuery(c, query)
            && (!cat || c.category === cat)
            && (!sty || (c.styles || []).indexOf(sty) !== -1)
            && (!sce || (c.scenes || []).indexOf(sce) !== -1);
        });
      }, [cases, byId, smart, query, cat, sty, sce]);

      var resetPaging = function () { setVisible(PAGE_SIZE); };
      var selectCat = function (value) { setCat(value); resetPaging(); };
      var openCase = function (id) { setPreviewId(id); };
      var genReady = !!(ollama && ollama.running && ollama.drawReady);
      // 试一试 requires ollama + the draw model; until then the click opens
      // the environment guide instead of the generate panel.
      var openTry = function (id) { if (genReady) setTryId(id); else setGuideOpen(true); };
      var previewCase = previewId === null ? null : (cases.filter(function (c) { return c.id === previewId; })[0] || null);
      // tryId is either a dataset case id OR a synthetic studio case object
      // (launched from the template studio, not present in cases)
      var tryCase = tryId === null ? null : (typeof tryId === "object" ? tryId : (cases.filter(function (c) { return c.id === tryId; })[0] || null));

      React.useEffect(function () {
        function onKey(e) {
          if (previewId === null || !filtered.length) return;
          var idx = filtered.findIndex(function (c) { return c.id === previewId; });
          if (idx === -1) return;
          if (e.key === "ArrowLeft" && idx > 0) { e.preventDefault(); setPreviewId(filtered[idx - 1].id); }
          if (e.key === "ArrowRight" && idx < filtered.length - 1) { e.preventDefault(); setPreviewId(filtered[idx + 1].id); }
        }
        window.addEventListener("keydown", onKey);
        return function () { window.removeEventListener("keydown", onKey); };
      }, [previewId, filtered]);

      if (error && !provision) {
        return jsx.jsx("div", { className: "igc-page", children: jsx.jsx("div", { className: "igc-empty", children: ["数据加载失败：", error, "（宿主路由 ", BASE, " 未就绪？）"] }) });
      }
      if (provision) {
        var pct = provision.total ? Math.min(100, Math.round(provision.received / provision.total * 100)) : 0;
        var mb = function (n) { return (n / 1048576).toFixed(1) + " MB"; };
        var phaseText = {
          downloading: "下载中 " + pct + "%（" + mb(provision.received) + (provision.total ? " / " + mb(provision.total) : "") + "）",
          extracting: "解压中…（已写入 " + provision.files + " 个文件）",
          installing: "安装到本地缓存…",
          error: "下载失败：" + (provision.error || "未知错误")
        }[provision.phase] || provision.phase;
        return jsx.jsxs("div", { className: "igc-page", children: [
          jsx.jsx("div", { className: "igc-empty", children: ["首次运行：正在准备数据集（约 154 MB，来自 GitHub，仅此一次）", jsx.jsx("br"), jsx.jsx("b", { children: phaseText })] }),
          provision.phase === "downloading"
            ? jsx.jsx("div", { style: { width: "320px", height: "8px", background: "#e5e7eb", borderRadius: "4px", margin: "12px auto", overflow: "hidden" }, children: jsx.jsx("div", { style: { width: pct + "%", height: "100%", background: "#2563eb", transition: "width .3s" } }) })
            : null,
          provision.phase === "error"
            ? jsx.jsx("button", { type: "button", className: "igc-btn", style: { marginTop: "8px" }, onClick: function () {
                fetch(BASE + "/data-ensure", { method: "POST" }).catch(function () {});
              }, children: "重试下载" })
            : null
        ] });
      }
      if (!data) {
        return jsx.jsx("div", { className: "igc-loading", children: "正在加载 529 个案例…" });
      }

      var catCounts = {};
      cases.forEach(function (c) { catCounts[c.category] = (catCounts[c.category] || 0) + 1; });
      var catList = Object.keys(catCounts).sort();

      return jsx.jsxs("div", { className: "igc-page", children: [
        // hero
        jsx.jsxs("section", { className: "igc-hero", children: [
          jsx.jsx("span", { className: "igc-eyebrow", children: "GPT-IMAGE2 PROMPT GALLERY" }),
          jsx.jsx("h1", { className: "igc-h1", children: "从爆款图片，到可复用 Prompt。" }),
          jsx.jsx("p", { children: "一个面向 GPT-Image2 创作的可视化工作台：浏览真实案例、按分类/风格/场景筛选、复制完整 Prompt、查看工业级模板。数据来自 awesome-gpt-image-2。" }),
          jsx.jsxs("div", { className: "igc-hero-actions", children: [
            jsx.jsx("button", { type: "button", className: "igc-btn igc-btn-primary", onClick: function () { if (gridRef.current) gridRef.current.scrollIntoView({ behavior: "smooth" }); }, children: "浏览案例" }),
            jsx.jsx("a", { className: "igc-btn", href: safeUrl((lib && lib.repository) || "https://github.com/freestylefly/awesome-gpt-image-2"), target: "_blank", rel: "noreferrer", children: "GitHub 项目" }),
            jsx.jsx("a", { className: "igc-btn", href: "https://gpt-image2.canghe.ai/", target: "_blank", rel: "noreferrer", children: "原站" })
          ] }),
          jsx.jsxs("div", { className: "igc-metrics", children: [
            jsx.jsxs("span", { className: "igc-metric", children: [jsx.jsx("strong", { children: cases.length }), jsx.jsx("span", { children: "个案例" })] }),
            jsx.jsxs("span", { className: "igc-metric", children: [jsx.jsx("strong", { children: lib.categories.length }), jsx.jsx("span", { children: "个分类" })] }),
            jsx.jsxs("span", { className: "igc-metric", children: [jsx.jsx("strong", { children: lib.templates.length }), jsx.jsx("span", { children: "套模板" })] }),
            jsx.jsxs("span", { className: "igc-metric", children: [jsx.jsx("strong", { children: lib.styles.length + lib.scenes.length }), jsx.jsx("span", { children: "个风格/场景标签" })] })
          ] })
        ] }),

        // featured strip
        featured.length > 0 ? jsx.jsxs("section", { className: "igc-section", children: [
          jsx.jsxs("div", { className: "igc-section-head", children: [
            jsx.jsx("span", { className: "igc-section-title", children: "🔥 精选案例" }),
            jsx.jsx("span", { className: "igc-section-note", children: "编辑部精选" })
          ] }),
          jsx.jsx("div", { className: "igc-strip", children: featured.map(function (c) {
            return jsx.jsxs("div", { className: "igc-strip-item", key: "f" + c.id, onClick: function () { openCase(c.id); }, children: [
              jsx.jsx("img", { className: "igc-strip-img", src: imgUrl(c.image), alt: c.imageAlt || c.title, loading: "lazy", decoding: "async" }),
              jsx.jsx("div", { className: "igc-strip-cap", children: c.title })
            ] });
          }) })
        ] }) : null,

        // filters + grid
        jsx.jsxs("section", { className: "igc-section", ref: gridRef, children: [
          jsx.jsxs("div", { className: "igc-filters", children: [
            jsx.jsx("input", {
              className: "igc-input", type: "search",
              placeholder: "搜索案例、来源、Prompt…（输入后点「✨ AI」做语义筛选）",
              value: query,
              onChange: function (e) { setQuery(e.target.value); resetPaging(); if (smart) setSmart(null); }
            }),
            jsx.jsxs("button", {
              type: "button",
              className: "igc-btn igc-smart-btn",
              "data-on": smart || undefined,
              disabled: smartBusy,
              title: "用 dsh 的 LLM 按语义相关性从案例库中筛选（理解意图，不只字面匹配）",
              onClick: runSmart,
              children: smartBusy ? "AI 筛选中…" : smart ? "✨ AI 筛选中（点击清除）" : "✨ AI"
            }),
            makeSelect("igc-select", "分类", catList, cat, selectCat),
            makeSelect("igc-select", "风格", data[0].styles, sty, function (v) { setSty(v); resetPaging(); }),
            makeSelect("igc-select", "场景", data[0].scenes, sce, function (v) { setSce(v); resetPaging(); }),
            jsx.jsx("span", { className: "igc-count", children: filtered.length + " 个匹配案例" })
          ] }),
          jsx.jsx("div", { className: "igc-catchips", children:
            [""].concat(catList).map(function (value) {
              return jsx.jsxs("button", { type: "button", key: "cat" + (value || "all"), className: "igc-chip", "data-on": cat === value || undefined, onClick: function () { selectCat(value); }, children: [
                value || "全部",
                value ? jsx.jsx("em", { children: catCounts[value] }) : jsx.jsx("em", { children: cases.length })
              ] });
            })
          }),
          smart
            ? jsx.jsxs("div", { className: "igc-smart", children: [
                jsx.jsx("span", { className: "igc-smart-badge", children: "✨ AI 语义筛选" }),
                jsx.jsxs("span", { className: "igc-smart-q", children: ["「", smart.query, "」匹配 ", filtered.length, " 条", (smart.provider || smart.model) ? "（模型 " + (smart.provider || "") + (smart.model ? " / " + smart.model : "") + (smart.routeSource === "active-session" ? " · 当前会话" : "") + "）" : ""] }),
                jsx.jsx("button", { type: "button", className: "igc-smart-clear", title: "清除 AI 筛选，回到普通搜索", onClick: function () { setSmart(null); resetPaging(); }, children: "✕ 清除" })
              ] })
            : null,
          smartError
            ? jsx.jsx("div", { className: "igc-try-note igc-try-err", children: smartError })
            : null,
          smart && smart.ids && smart.ids.length === 0 && smart.rawTail
            ? jsx.jsxs("div", { className: "igc-try-note igc-try-err", children: ["模型没有返回可解析的 id 列表，原始输出开头：", smart.rawTail] })
            : null,
          filtered.length === 0
            ? jsx.jsx("div", { className: "igc-empty", children: smart ? "AI 没有找到相关案例，换个说法再试。" : "没有匹配的案例，换个条件试试。" })
            : jsx.jsx("div", { className: "igc-grid", children: filtered.slice(0, visible).map(function (c) {
                return jsx.jsx(CaseCard, { caseItem: c, onOpen: openCase, onTry: openTry, genReady: genReady }, c.id);
              }) }),
          visible < filtered.length
            ? jsx.jsx("div", { className: "igc-more", children: jsx.jsx("button", { type: "button", className: "igc-btn", onClick: function () { setVisible(visible + PAGE_SIZE); }, children: "加载更多（剩 " + (filtered.length - visible) + " 个）" }) })
            : null
        ] }),

        // templates
        jsx.jsxs("section", { className: "igc-section", children: [
          jsx.jsxs("div", { className: "igc-section-head", children: [
            jsx.jsx("span", { className: "igc-section-title", children: "🧩 工业级提示词模板" }),
            jsx.jsx("span", { className: "igc-section-note", children: "从真实案例提炼，含结构、约束和防坑经验" })
          ] }),
          jsx.jsx("div", { className: "igc-tpl-grid", children: lib.templates.map(function (t) {
            return jsx.jsx(TemplateCard, { tpl: t, lib: lib, cases: cases, onOpenCase: openCase, onStudio: STUDIO_SCHEMA[t.id] ? function () { setStudioTpl(t); } : undefined }, t.id);
          }) })
        ] }),

        jsx.jsx(CasePreview, {
          caseItem: previewCase,
          filtered: filtered,
          onClose: function () { setPreviewId(null); },
          onTry: openTry,
          genReady: genReady,
          onNav: function (delta) {
            var idx = filtered.findIndex(function (c) { return c.id === previewId; });
            if (idx === -1) return;
            var next = idx + delta;
            if (next >= 0 && next < filtered.length) setPreviewId(filtered[next].id);
          }
        }),
        jsx.jsx(TryPanel, {
          caseItem: tryCase,
          onClose: function () { setTryId(null); }
        }),
        jsx.jsx(TemplateStudio, {
          tpl: studioTpl,
          onClose: function () { setStudioTpl(null); },
          onLaunch: function (synthetic) {
            setStudioTpl(null);
            if (genReady) setTryId(synthetic); else setGuideOpen(true);
          }
        }),
        jsx.jsx(GuidePanel, {
          open: guideOpen,
          status: ollama,
          onClose: function () { setGuideOpen(false); },
          onRefresh: function () { refreshOllama(true); }
        })
      ] });
    }

    function makeSelect(className, label, options, value, onChange) {
      return jsx.jsxs("select", {
        className: className, value: value,
        onChange: function (e) { onChange(e.target.value); },
        "aria-label": label,
        children: [jsx.jsx("option", { value: "", key: "all", children: label + "：全部" })].concat(
          (options || []).map(function (o) {
            return jsx.jsx("option", { value: o, key: o, children: o }, o);
          })
        )
      });
    }

    // ───────────────────────── case card ─────────────────────────
    function CaseCard(props) {
      var c = props.caseItem;

      var tags = [].concat(c.styles || []).concat(c.scenes || []).slice(0, 4);

      return jsx.jsxs("article", { className: "igc-card", children: [
        jsx.jsx("div", { className: "igc-card-imgwrap", onClick: function () { props.onOpen(c.id); }, title: "查看大图与完整 Prompt", children:
          jsx.jsx("img", { className: "igc-card-img", src: imgUrl(c.image), alt: c.imageAlt || c.title, loading: "lazy", decoding: "async" })
        }),
        jsx.jsxs("div", { className: "igc-card-meta", children: [
          jsx.jsx("span", { className: "igc-cat", children: c.category }),
          jsx.jsx("span", { className: "igc-src", children: c.sourceLabel || "Community" })
        ] }),
        jsx.jsx("h3", { children: c.title }),
        jsx.jsx("p", { className: "igc-prompt", children: c.promptPreview }),
        tags.length > 0 ? jsx.jsx("div", { className: "igc-tags", children: tags.map(function (t) { return jsx.jsx("span", { className: "igc-tag", key: t }, t); }) }) : null,
        jsx.jsxs("div", { className: "igc-card-actions", children: [
          jsx.jsxs("button", { type: "button", className: "igc-act igc-act-primary", onClick: function () { props.onTry(c.id); }, title: props.genReady ? "编辑提示词并生成" : "需要先准备 ollama 与 draw 模型 — 点击查看引导", children: ["⚡ 试一试"] }),
          jsx.jsx("button", { type: "button", className: "igc-act", onClick: function () { props.onOpen(c.id); }, children: "详情" }),
          jsx.jsx("a", { className: "igc-act igc-act-ghost", href: safeUrl(c.githubUrl), target: "_blank", rel: "noreferrer", title: "在 GitHub 查看", children: "↗" })
        ] })
      ] });
    }

    // ───────────────────────── template card ─────────────────────────
    function TemplateCard(props) {
      var t = props.tpl;
      var lib = props.lib;
      var [expanded, setExpanded] = React.useState(false);
      var byId = React.useMemo(function () {
        var m = {};
        props.cases.forEach(function (c) { m[c.id] = c; });
        return m;
      }, [props.cases]);
      var docUrl = (lib.repository || "https://github.com/freestylefly/awesome-gpt-image-2")
        + "/blob/main/" + (lib.templateDocument || "docs/templates.md") + "#" + t.anchor;

      return jsx.jsxs("article", { className: "igc-tpl", children: [
        jsx.jsxs("div", { className: "igc-tpl-imgwrap", children: [
          jsx.jsx("img", { className: "igc-tpl-img", src: imgUrl(t.cover), alt: loc(t.title), loading: "lazy", decoding: "async" }),
          jsx.jsx("span", { className: "igc-tpl-kind", children: "提示词模板" })
        ] }),
        jsx.jsxs("div", { className: "igc-tpl-body", children: [
          jsx.jsx("h3", { children: loc(t.title) }),
          jsx.jsx("p", { className: "igc-desc", children: loc(t.description) }),
          jsx.jsx("p", { className: "igc-usewhen", children: "适用：" + loc(t.useWhen) }),
          jsx.jsxs("ul", { className: "igc-tpl-list", children: (t.guidance ? t.guidance.zh || t.guidance.en : []).slice(0, expanded ? 99 : 2).map(function (g, i) { return jsx.jsx("li", { children: g }, i); }) }),
          expanded && t.pitfalls ? jsx.jsxs("ul", { className: "igc-tpl-list warn", children: (t.pitfalls.zh || t.pitfalls.en).map(function (p, i) { return jsx.jsx("li", { children: "⚠ " + p }, i); }) }) : null,
          (t.exampleCases || []).length > 0 ? jsx.jsxs("div", { className: "igc-examples", children: [
            jsx.jsx("span", { style: { fontSize: "11px", color: "#8291ad", alignSelf: "center" }, children: "示例案例：" }),
            t.exampleCases.map(function (id) {
              var c = byId[id];
              return jsx.jsx("button", { type: "button", className: "igc-ex", key: id, onClick: function () { if (c) props.onOpenCase(c.id); }, title: c ? c.title : "案例 " + id, children: "#" + id }, id);
            })
          ] }) : null,
          jsx.jsxs("div", { className: "igc-card-actions", children: [
            jsx.jsx("button", { type: "button", className: "igc-act", onClick: function () { setExpanded(!expanded); }, children: expanded ? "收起" : "展开防坑指南" }),
            props.onStudio ? jsx.jsx("button", { type: "button", className: "igc-act", style: { borderColor: "rgba(159,208,255,.5)", color: "#9fd0ff", background: "rgba(159,208,255,.10)" }, onClick: props.onStudio, children: "⚙ 配置生成" }) : null,
            jsx.jsx("a", { className: "igc-act igc-act-ghost", href: safeUrl(docUrl), target: "_blank", rel: "noreferrer", title: "打开模板文档", children: "打开模板 ↗" })
          ] })
        ] })
      ] });
    }

    // ───────────────────────── template studio ─────────────────────────

    // Configurable prompt playground for industrial templates. Starts with the
    // UI-screenshot template: left = shadcn-style form + presets, right = a
    // live pure-CSS device mock + the composed bilingual prompt.
    var STUDIO_SCHEMA = {
      "ui-screenshot-system": {
        controls: [
          { key: "platform", label: "设备平台", type: "select", options: ["iPhone", "Android 手机", "iPad", "Mac 浏览器"] },
          { key: "appType", label: "界面类型", type: "select", options: ["音乐播放器", "银行理财", "社交信息流", "数据看板", "天气", "电商商品页", "聊天"] },
          { key: "theme", label: "主题", type: "segment", options: ["浅色", "深色"] },
          { key: "accent", label: "强调色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "玫红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["9:16", "1:1", "4:3", "16:9"] },
          { key: "density", label: "信息密度", type: "range", min: 1, max: 3, step: 1, ticks: ["留白", "均衡", "紧凑"] },
          { key: "textLang", label: "画面文字语言", type: "select", options: ["简体中文", "English", "中英混排"] },
          { key: "statusBar", label: "状态栏（时间/信号/电量）", type: "switch" },
          { key: "tabBar", label: "底部 Tab 导航", type: "switch" },
          { key: "search", label: "顶部搜索框", type: "switch" },
          { key: "comments", label: "评论/互动层", type: "switch" }
        ],
        defaults: { platform: "iPhone", appType: "音乐播放器", theme: "深色", accent: "blue", ratio: "9:16", density: 2, textLang: "简体中文", statusBar: true, tabBar: true, search: false, comments: false },
        presets: [
          { name: "深夜音乐", icon: "🎧", patch: { appType: "音乐播放器", platform: "iPhone", theme: "深色", accent: "violet", ratio: "9:16", statusBar: true, tabBar: true, search: false, comments: false, density: 2 } },
          { name: "极简银行", icon: "🏦", patch: { appType: "银行理财", platform: "iPhone", theme: "浅色", accent: "emerald", density: 1, ratio: "9:16", statusBar: true, tabBar: true, search: false, comments: false } },
          { name: "社媒信息流", icon: "📱", patch: { appType: "社交信息流", platform: "iPhone", theme: "浅色", accent: "rose", comments: true, search: true, statusBar: true, tabBar: true, density: 3 } },
          { name: "SaaS 数据看板", icon: "📊", patch: { appType: "数据看板", platform: "Mac 浏览器", theme: "深色", accent: "blue", ratio: "16:9", density: 3, statusBar: false, tabBar: false, search: false, comments: false } },
          { name: "天气一屏", icon: "⛅", patch: { appType: "天气", platform: "iPhone", theme: "深色", accent: "amber", density: 1, ratio: "9:16", statusBar: true, tabBar: false, search: false, comments: false } },
          { name: "电商商品页", icon: "🛍️", patch: { appType: "电商商品页", platform: "iPhone", theme: "浅色", accent: "rose", density: 3, comments: true, statusBar: true, tabBar: true, search: false } },
          { name: "Mac 网页应用", icon: "🖥️", patch: { appType: "数据看板", platform: "Mac 浏览器", theme: "浅色", accent: "violet", ratio: "16:9", density: 2, statusBar: false, tabBar: false, search: true, comments: false } }
        ]
      }
    };
    var ACCENTS = { blue: "#3b82f6", violet: "#8b5cf6", emerald: "#10b981", rose: "#f43f5e", amber: "#f59e0b" };
    var APP_EN = { "音乐播放器": "music player app", "银行理财": "personal banking app", "社交信息流": "social media feed app", "数据看板": "SaaS analytics dashboard", "天气": "weather app", "电商商品页": "e-commerce product detail page", "聊天": "messaging app" };
    var PLAT_EN = { "iPhone": "an iPhone", "Android 手机": "an Android phone", "iPad": "an iPad", "Mac 浏览器": "a macOS Safari browser window" };
    var DENSITY_EN = { 1: "airy spacious layout with generous whitespace", 2: "balanced layout", 3: "dense information-rich layout" };

    function studioCompose(v) {
      var chrome = [];
      if (v.statusBar) chrome.push("system status bar (time, signal, battery)");
      if (v.search) chrome.push("top search bar");
      if (v.tabBar) chrome.push("bottom tab navigation with icons");
      if (v.comments) chrome.push("comment/interaction layer with avatars and like counts");
      var langEn = v.textLang === "简体中文" ? "Simplified Chinese" : v.textLang === "English" ? "English" : "mixed Chinese and English";
      var en = "High-fidelity UI screenshot of a " + (APP_EN[v.appType] || "mobile app") + " running on " + (PLAT_EN[v.platform] || "a phone")
        + ", " + (v.theme === "深色" ? "dark" : "light") + " mode, " + v.accent + " accent color, " + (DENSITY_EN[v.density] || "balanced layout")
        + ", " + v.ratio + " aspect ratio. Visible UI chrome: " + (chrome.length ? chrome.join("; ") : "minimal chrome, content-first")
        + ". All on-screen text in " + langEn + ". Photorealistic screen rendering, crisp legible typography, pixel-perfect grid alignment, modern flat design with subtle depth and shadows, production-quality UI polish.";
      var chromeZh = [];
      if (v.statusBar) chromeZh.push("系统状态栏（时间/信号/电量）");
      if (v.search) chromeZh.push("顶部搜索框");
      if (v.tabBar) chromeZh.push("底部 Tab 图标导航");
      if (v.comments) chromeZh.push("评论互动层（头像/点赞数）");
      var zh = (v.platform === "Mac 浏览器" ? "macOS 浏览器窗口中的" : v.platform + "上的") + "高保真 UI 截图："
        + v.appType + "，" + v.theme + "模式，" + v.accent + "强调色，" + (v.density === 1 ? "大量留白" : v.density === 3 ? "信息密集" : "均衡") + "布局，" + v.ratio + " 画幅。"
        + "可见 UI 元素：" + (chromeZh.length ? chromeZh.join("；") : "极简，内容优先") + "。画面文字为" + v.textLang
        + "。真实感屏幕渲染、清晰可读的排版、像素级对齐、现代扁平设计、生产级界面质感。";
      return { en: en, zh: zh };
    }

    // ── shared studio preview helpers (used by all template schemas) ──
    var RATIO_DIMS = { "9:16": [224, 400], "3:4": [294, 392], "1:1": [330, 330], "4:3": [392, 294], "16:9": [428, 241], "3:2": [420, 280] };
    function stPal(dark) {
      return dark
        ? { bg: "#0d1424", card: "rgba(255,255,255,.06)", text: "#e6edf7", sub: "#8b97ad", line: "rgba(148,163,184,.18)" }
        : { bg: "#f6f8fb", card: "#ffffff", text: "#101828", sub: "#66738c", line: "#e5e9f1" };
    }
    function stBx(style, children) { return jsx.jsxs("div", { style: style, children: children || [] }); }
    function stBar(w, h, c, o) { return jsx.jsx("i", { style: { width: w, height: h, background: c, opacity: o == null ? 1 : o, borderRadius: 2, display: "block" } }); }
    function stTxt(s, size, c, weight, extra) { return jsx.jsx("span", { style: Object.assign({ fontSize: size, color: c, fontWeight: weight || 500, lineHeight: 1.35 }, extra || {}), children: s }); }
    function stChip(s, ac, filled) {
      return jsx.jsx("span", { style: { fontSize: "6.5px", padding: "2px 7px", borderRadius: 999, color: filled ? "#fff" : ac, background: filled ? ac : "transparent", border: "1px solid " + ac, whiteSpace: "nowrap" }, children: s });
    }
    function stCanvas(w, h, bg, children, radius) {
      return jsx.jsx("div", { className: "igc-mframe", style: { width: w, height: h, "--mb": bg, borderRadius: radius == null ? 14 : radius }, children: children });
    }
    var STUDIO_AC = ["blue", "violet", "emerald", "rose", "amber"];
    // ── studio template registry: one Object.assign block per template ──
    Object.assign(STUDIO_SCHEMA, {
      // ── 科学尺度缩放图 scientific-scale-diagram ──
      "scientific-scale-diagram": {
        controls: [
          { key: "domain", label: "尺度领域", type: "select", options: ["宇宙尺度", "微观生物", "地质年代", "纳米材料"] },
          { key: "levels", label: "层级数量", type: "range", min: 4, max: 8, step: 1, ticks: ["4", "5", "6", "7", "8"] },
          { key: "direction", label: "缩放方向", type: "segment", options: ["从大到小", "从小到大"] },
          { key: "unitNote", label: "单位/倍率标注", type: "switch" },
          { key: "grid", label: "网格背景", type: "switch" },
          { key: "accent", label: "强调色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "玫红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["16:9", "4:3", "1:1"] }
        ],
        defaults: { domain: "宇宙尺度", levels: 6, direction: "从大到小", unitNote: true, grid: true, accent: "violet", ratio: "16:9" },
        presets: [
          { name: "从星系到行星", icon: "🌌", patch: { domain: "宇宙尺度", levels: 7, direction: "从大到小", accent: "violet" } },
          { name: "从器官到 DNA", icon: "🧬", patch: { domain: "微观生物", levels: 6, direction: "从大到小", accent: "emerald" } },
          { name: "46 亿年时间线", icon: "🏔️", patch: { domain: "地质年代", levels: 8, direction: "从小到大", accent: "amber" } },
          { name: "纳米材料探秘", icon: "🔬", patch: { domain: "纳米材料", levels: 5, direction: "从大到小", accent: "blue" } }
        ],
        synopsis: function (v) { return v.domain + " · " + v.levels + " 级"; },
        compose: function (v) {
          var LADDER = {
            "宇宙尺度": ["星系团", "银河系", "太阳系", "行星", "大陆", "城市", "建筑物"],
            "微观生物": ["人体", "器官", "组织", "细胞", "细胞核", "DNA 分子", "原子"],
            "地质年代": ["冥古宙", "太古宙", "元古宙", "古生代", "中生代", "新生代", "第四纪"],
            "纳米材料": ["米", "毫米", "微米", "纳米", "分子", "原子核", "质子"]
          };
          var steps = (LADDER[v.domain] || []).slice(0, v.levels);
          if (v.direction === "从小到大") steps = steps.slice().reverse();
          var DOM_EN = { "宇宙尺度": "cosmic scales", "微观生物": "biological scales", "地质年代": "geological eons", "纳米材料": "nanomaterial scales" };
          var en = "Scientific scale-comparison diagram of " + (DOM_EN[v.domain] || v.domain) + " with " + v.levels + " nested zoom levels (" + v.direction + "): " + steps.join(" → ")
            + ". Each level in its own framed box with a short label" + (v.unitNote ? ", plus scale bar and order-of-magnitude annotation (10^n)" : "")
            + (v.grid ? ", aligned to a subtle measurement grid background" : "")
            + ", " + v.accent + " accent highlighting the innermost level, museum-exhibit clean style with precise thin lines, " + v.ratio + " canvas, labels in Simplified Chinese.";
          var zh = "科学尺度对比图：「" + v.domain + "」" + v.levels + " 个嵌套缩放层级（" + v.direction + "）：" + steps.join(" → ")
            + "。每级一个独立边框盒 + 短标签" + (v.unitNote ? "，附比例尺与数量级标注（10^n）" : "")
            + (v.grid ? "，对齐浅色测量网格背景" : "")
            + "，" + v.accent + "强调最内层，博物馆展陈级干净风格、精确细线、" + v.ratio + " 画幅，文字为简体中文。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["16:9"];
          var P = stPal(false);
          var ac = ACCENTS[v.accent];
          var LADDER = {
            "宇宙尺度": ["星系团", "银河系", "太阳系", "行星", "大陆", "城市", "建筑物"],
            "微观生物": ["人体", "器官", "组织", "细胞", "细胞核", "DNA 分子", "原子"],
            "地质年代": ["冥古宙", "太古宙", "元古宙", "古生代", "中生代", "新生代", "第四纪"],
            "纳米材料": ["米", "毫米", "微米", "纳米", "分子", "原子核", "质子"]
          };
          var steps = (LADDER[v.domain] || []).slice(0, v.levels);
          if (v.direction === "从小到大") steps = steps.slice().reverse();
          var n = steps.length;
          var boxes = [];
          for (var i = 0; i < n; i++) {
            var step = (Math.min(d[0], d[1] * 1.2) - 44) / (2 * (n - 1));
            var inset = 18 + i * step;
            var last = i === n - 1;
            boxes.push(stBx({ position: "absolute", left: inset, top: inset + 10, right: inset, bottom: Math.max(8, inset - 4), border: "1px solid " + (last ? ac : P.line), borderRadius: 4, background: last ? "rgba(0,0,0,.028)" : "transparent" }, [
              stBx({ position: "absolute", top: -1, left: 5, background: last ? ac : P.bg, padding: "0 4px", fontSize: "6px", fontWeight: 700, color: last ? "#fff" : P.sub, whiteSpace: "nowrap" }, [steps[i] + (v.unitNote ? " · 10^" + (n - i) : "")])
            ]));
          }
          var head = stBx({ position: "relative", zIndex: 2, padding: "8px 12px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }, [
            stTxt(v.domain + " · 尺度对比", "10px", P.text, 800),
            stTxt(v.direction + " · " + v.levels + " 级", "6px", P.sub)
          ]);
          var gridBg = v.grid
            ? "repeating-linear-gradient(0deg,#f6f8fb 0 15px,#edf1f7 15px 16px),repeating-linear-gradient(90deg,#f6f8fb 0 15px,#edf1f7 15px 16px)"
            : P.bg;
          return stCanvas(d[0], d[1], gridBg, [head].concat(boxes));
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 海报排版系统 poster-layout-system ──
      "poster-layout-system": {
        controls: [
          { key: "subject", label: "主视觉主体", type: "select", options: ["人物肖像", "产品静物", "建筑风景", "抽象图形", "美食"] },
          { key: "headline", label: "主标题文案", type: "text", placeholder: "例如：城市之声" },
          { key: "subline", label: "副标题文案", type: "text", placeholder: "例如：2026 夏季展览" },
          { key: "layout", label: "版式结构", type: "segment", options: ["居中对称", "上图下文", "左右分栏", "满版出血"] },
          { key: "colorMood", label: "配色情绪", type: "segment", options: ["单色大胆", "双色撞色", "柔和莫兰迪", "黑白点缀"] },
          { key: "accent", label: "点缀色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "玫红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "titleScale", label: "标题层级", type: "range", min: 1, max: 3, step: 1, ticks: ["常规", "醒目", "爆炸"] },
          { key: "texture", label: "纸张纹理", type: "switch" },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["3:4", "1:1", "9:16", "4:3"] }
        ],
        defaults: { subject: "人物肖像", headline: "城市之声", subline: "2026 夏季展览", layout: "居中对称", colorMood: "黑白点缀", accent: "rose", titleScale: 2, texture: true, ratio: "3:4" },
        presets: [
          { name: "展览主视觉", icon: "🎭", patch: { subject: "人物肖像", headline: "独白", subline: "话剧演出季", layout: "居中对称", colorMood: "黑白点缀", accent: "rose", titleScale: 3, ratio: "3:4" } },
          { name: "饮品新品", icon: "🥤", patch: { subject: "美食", headline: "夏日冰饮", subline: "第二杯半价", layout: "上图下文", colorMood: "双色撞色", accent: "emerald", titleScale: 2, ratio: "4:3" } },
          { name: "城市影展", icon: "🏙️", patch: { subject: "建筑风景", headline: "垂直之城", subline: "建筑摄影十年", layout: "满版出血", colorMood: "单色大胆", accent: "amber", titleScale: 3, ratio: "9:16" } },
          { name: "文学朗读会", icon: "📖", patch: { subject: "抽象图形", headline: "词语的形状", subline: "周五晚八点", layout: "左右分栏", colorMood: "柔和莫兰迪", accent: "violet", titleScale: 1, ratio: "3:4" } },
          { name: "极简产品", icon: "📦", patch: { subject: "产品静物", headline: "一件", subline: "手工陶瓷系列", layout: "居中对称", colorMood: "单色大胆", accent: "blue", titleScale: 2, texture: false, ratio: "1:1" } }
        ],
        synopsis: function (v) { return (v.headline || "海报") + " · " + v.layout; },
        compose: function (v) {
          var SUB_EN = { "人物肖像": "a portrait photo subject", "产品静物": "a product still-life subject", "建筑风景": "an architectural landscape", "抽象图形": "an abstract geometric motif", "美食": "a food styling subject" };
          var LAY_EN = { "居中对称": "centered symmetrical composition", "上图下文": "top image with text below", "左右分栏": "split left-right columns", "满版出血": "full-bleed edge-to-edge layout" };
          var MOOD_EN = { "单色大胆": "one bold dominant color", "双色撞色": "two clashing complementary colors", "柔和莫兰迪": "soft muted Morandi tones", "黑白点缀": "black and white with one accent" };
          var TS_EN = { 1: "moderate headline weight", 2: "strong dominant headline", 3: "oversized poster-scale headline" };
          var en = "Graphic design poster: " + (SUB_EN[v.subject] || "a subject") + ", " + (LAY_EN[v.layout] || "centered layout")
            + ", " + (MOOD_EN[v.colorMood] || "bold color") + " palette with " + v.accent + " accent, " + (TS_EN[v.titleScale] || "strong headline")
            + (v.texture ? ", subtle paper grain texture" : ", clean flat digital finish")
            + ". Headline reads \"" + (v.headline || "标题") + "\" and subline \"" + (v.subline || "") + "\" in Simplified Chinese, crisp typographic hierarchy, generous margins, professional print-poster quality, " + v.ratio + " format.";
          var zh = "平面设计海报：" + v.subject + "主视觉，" + v.layout + "，" + v.colorMood + "、" + v.accent + "点缀"
            + "，" + (v.titleScale === 1 ? "常规" : v.titleScale === 3 ? "超大爆炸式" : "醒目") + "标题层级"
            + (v.texture ? "，带纸张肌理" : "，干净数字扁平")
            + "。主标题「" + (v.headline || "标题") + "」副标题「" + (v.subline || "") + "」，清晰字级层级、充足留白、专业印刷海报质感，" + v.ratio + " 竖版。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["3:4"];
          var ac = ACCENTS[v.accent];
          var P;
          if (v.colorMood === "黑白点缀") P = { bg: "#111114", text: "#f4f4f6", sub: "#9a9aa2", block: "#1d1d22", vblock: ac };
          else if (v.colorMood === "柔和莫兰迪") P = { bg: "#e8e2da", text: "#5b564e", sub: "#948d81", block: "#d6cfc4", vblock: ac };
          else if (v.colorMood === "双色撞色") P = { bg: ac, text: "#ffffff", sub: "rgba(255,255,255,.75)", block: "rgba(255,255,255,.16)", vblock: "#0f172a" };
          else P = { bg: "#f2f3f5", text: "#101828", sub: "#66738c", block: "#dfe3ea", vblock: ac };
          var hs = v.titleScale === 1 ? "13px" : v.titleScale === 3 ? "26px" : "19px";
          var head = v.headline || "标题";
          var sub = v.subline || "";
          var grain = v.texture ? "url()" : "";
          var visual = function (h, radius) {
            return stBx({ height: h, borderRadius: radius == null ? 8 : radius, background: "linear-gradient(135deg," + P.vblock + "55," + P.block + ")", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }, [
              stTxt({ "人物肖像": "👤", "产品静物": "📦", "建筑风景": "🏙️", "抽象图形": "◈", "美食": "🍹" }[v.subject] || "◈", "26px", P.text, 400)
            ]);
          };
          var title = stBx({ display: "flex", flexDirection: "column", gap: 3 }, [
            stTxt(head, hs, P.text, 900, { letterSpacing: ".04em" }),
            sub ? stTxt(sub, "7px", P.sub, 600, { letterSpacing: ".22em" }) : null
          ]);
          var inner = null;
          if (v.layout === "居中对称") {
            inner = stBx({ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: 16 }, [
              stTxt("EXHIBITION", "6px", P.sub, 700, { letterSpacing: ".3em" }),
              visual("46%", 10),
              stBx({ textAlign: "center" }, [title]),
              stBx({ width: 26, height: 2, background: ac })
            ]);
          } else if (v.layout === "上图下文") {
            inner = stBx({ height: "100%", display: "flex", flexDirection: "column", padding: 12, gap: 10 }, [
              visual("58%", 8),
              title,
              stBx({ marginTop: "auto", display: "flex", justifyContent: "space-between" }, [stTxt("扫码了解更多", "6px", P.sub), stTxt(v.ratio, "6px", P.sub)])
            ]);
          } else if (v.layout === "左右分栏") {
            inner = stBx({ height: "100%", display: "flex", padding: 14, gap: 12 }, [
              stBx({ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 8 }, [title, stBx({ width: 22, height: 2, background: ac }), stTxt("与文字共处的静默空间", "6.5px", P.sub, 500, { lineHeight: 1.8 })]),
              visual("100%", 8)
            ]);
          } else {
            inner = stBx({ position: "relative", height: "100%", overflow: "hidden" }, [
              stBx({ position: "absolute", right: -20, top: "12%", width: "68%", height: "62%", background: "linear-gradient(135deg," + P.vblock + "," + P.block + ")", borderRadius: "50% 40% 55% 45%", opacity: .85 }),
              stBx({ position: "absolute", left: 14, bottom: 18, right: 14 }, [title]),
              stBx({ position: "absolute", left: 14, top: 14 }, [stTxt("FULL BLEED", "5.5px", P.sub, 700, { letterSpacing: ".28em" })])
            ]);
          }
          return stCanvas(d[0], d[1], P.bg, [inner], 10);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 运动商业 Campaign sports-campaign-poster ──
      "sports-campaign-poster": {
        controls: [
          { key: "sport", label: "运动项目", type: "select", options: ["篮球", "足球", "网球", "滑板", "游泳", "田径"] },
          { key: "pose", label: "运动员姿态", type: "segment", options: ["起跳瞬间", "冲刺", "扣杀", "静立凝视"] },
          { key: "headline", label: "Campaign 标语", type: "text", placeholder: "例如：无惧重力" },
          { key: "brandColor", label: "品牌主色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "玫红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "lighting", label: "光影风格", type: "segment", options: ["硬朗棚拍", "黄昏逆光", "场馆顶光"] },
          { key: "dataLayer", label: "数据可读层", type: "switch" },
          { key: "logoPos", label: "品牌标识位置", type: "segment", options: ["左上", "右下", "居中底部"] },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["3:4", "9:16", "16:9"] }
        ],
        defaults: { sport: "篮球", pose: "起跳瞬间", headline: "无惧重力", brandColor: "blue", lighting: "硬朗棚拍", dataLayer: true, logoPos: "右下", ratio: "3:4" },
        presets: [
          { name: "季后赛冲刺", icon: "🏀", patch: { sport: "篮球", pose: "起跳瞬间", headline: "无惧重力", brandColor: "blue", lighting: "场馆顶光" } },
          { name: "草地决战", icon: "⚽", patch: { sport: "足球", pose: "冲刺", headline: "九十分钟", brandColor: "emerald", lighting: "黄昏逆光", ratio: "16:9" } },
          { name: "夜光滑板", icon: "🛹", patch: { sport: "滑板", pose: "扣杀", headline: "城市即场地", brandColor: "violet", lighting: "黄昏逆光", ratio: "9:16" } },
          { name: "白金网球", icon: "🎾", patch: { sport: "网球", pose: "扣杀", headline: "一击制胜", brandColor: "amber", lighting: "硬朗棚拍" } },
          { name: "破浪之泳", icon: "🏊", patch: { sport: "游泳", pose: "冲刺", headline: "切开水面", brandColor: "rose", lighting: "场馆顶光", dataLayer: false } }
        ],
        synopsis: function (v) { return (v.headline || "Campaign") + " · " + v.sport; },
        compose: function (v) {
          var S_EN = { "篮球": "basketball", "足球": "soccer", "网球": "tennis", "滑板": "skateboarding", "游泳": "swimming", "田径": "track and field" };
          var PO_EN = { "起跳瞬间": "frozen mid-air at the peak of a jump", "冲刺": "exploding into a sprint", "扣杀": "a decisive power smash", "静立凝视": "standing still, locked-in stare" };
          var LI_EN = { "硬朗棚拍": "hard studio strobes with crisp rim light", "黄昏逆光": "golden-hour backlight with long shadows", "场馆顶光": "dramatic arena top light" };
          var LO_EN = { "左上": "top-left", "右下": "bottom-right", "居中底部": "centered bottom" };
          var en = "Commercial sports campaign poster: a " + (S_EN[v.sport] || "sports") + " athlete " + (PO_EN[v.pose] || "mid-action")
            + ", " + (LI_EN[v.lighting] || "studio lighting") + ", " + v.brandColor + " brand color scheme, clean composition with strong negative space"
            + (v.dataLayer ? ", a readable stats layer (name + number + one metric)" : "")
            + ". Bold headline reads \"" + (v.headline || "标语") + "\" in Simplified Chinese, brand logo placed " + (LO_EN[v.logoPos] || "bottom-right")
            + ", advertising-grade retouch, high contrast, sweat and fabric detail, " + v.ratio + " format.";
          var zh = "商业运动 Campaign 海报：" + v.sport + "运动员" + v.pose + "，" + v.lighting + "，" + v.brandColor + "品牌主色，干净构图与强负空间"
            + (v.dataLayer ? "，含可读数据层（姓名+号码+一项数据）" : "")
            + "。大标语「" + (v.headline || "标语") + "」，品牌标识位于" + v.logoPos
            + "，广告级修图、高对比、汗珠与布料细节，" + v.ratio + " 画幅。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["3:4"];
          var ac = ACCENTS[v.brandColor];
          var P = stPal(v.lighting === "场馆顶光");
          var ICON = { "篮球": "🏀", "足球": "⚽", "网球": "🎾", "滑板": "🛹", "游泳": "🏊", "田径": "🏃" }[v.sport] || "🏃";
          var lightBg = v.lighting === "黄昏逆光"
            ? "linear-gradient(180deg,#2b1a3d 0%,#f59e0b66 60%," + ac + "55 100%)"
            : v.lighting === "场馆顶光"
              ? "radial-gradient(80% 55% at 50% 8%," + ac + "44,transparent 70%),#0c1220"
              : "linear-gradient(160deg," + ac + "22,#0e1424)";
          var poseTilt = v.pose === "起跳瞬间" ? -8 : v.pose === "冲刺" ? 14 : v.pose === "扣杀" ? -18 : 0;
          var logo = stBx({ display: "flex", alignItems: "center", gap: 4 }, [
            stBx({ width: 9, height: 9, borderRadius: 2, background: ac }),
            stTxt("BRAND", "5.5px", P.text, 800, { letterSpacing: ".18em" })
          ]);
          var logoPos = v.logoPos === "左上" ? { position: "absolute", left: 12, top: 12 } : v.logoPos === "居中底部" ? { position: "absolute", left: "50%", transform: "translateX(-50%)", bottom: 12 } : { position: "absolute", right: 12, bottom: 12 };
          var stats = v.dataLayer ? stBx({ position: "absolute", left: 12, bottom: 12, display: "flex", gap: 8, alignItems: "center" }, [
            stBx({ padding: "3px 7px", borderRadius: 4, background: ac, color: "#fff", fontSize: "6px", fontWeight: 800 }, ["#23"]),
            stBx({ display: "flex", flexDirection: "column" }, [stTxt("李 · 前锋", "6px", P.text, 700), stTxt("赛季得分 28.4", "5.5px", P.sub)])
          ]) : null;
          var inner = stBx({ position: "relative", height: "100%", overflow: "hidden" }, [
            stBx(Object.assign({ position: "absolute", left: "50%", top: "42%" }, { transform: "translate(-50%,-50%) rotate(" + poseTilt + "deg)", fontSize: "54px", filter: "drop-shadow(0 10px 18px rgba(0,0,0,.45))" }), [ICON]),
            stBx({ position: "absolute", left: 14, top: "58%" }, [
              stTxt(v.headline || "标语", v.ratio === "9:16" ? "21px" : "17px", "#fff", 900, { letterSpacing: ".06em", textShadow: "0 2px 12px rgba(0,0,0,.5)" })
            ].concat(v.dataLayer ? [stTxt("CAMPAIGN 2026", "5.5px", P.sub, 700, { letterSpacing: ".3em" })] : [])),
            stBx(logoPos, [logo]),
            stats
          ]);
          return stCanvas(d[0], d[1], lightBg, [inner], 12);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 概念字体海报 conceptual-typography-poster ──
      "conceptual-typography-poster": {
        controls: [
          { key: "word", label: "主字（1-4 字）", type: "text", placeholder: "例如：山" },
          { key: "fusion", label: "字义融合元素", type: "select", options: ["山峦云雾", "水流波纹", "火焰火星", "森林枝叶", "城市楼宇", "电流线路"] },
          { key: "typeStyle", label: "字体气质", type: "segment", options: ["粗黑体", "宋体衬线", "手写书法", "几何无衬线"] },
          { key: "fillMode", label: "字内填充", type: "segment", options: ["实景融合", "纯色", "渐变", "描边空心"] },
          { key: "accent", label: "强调色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "玫红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "bg", label: "背景", type: "segment", options: ["留白纸感", "深色聚光", "纹理拼贴"] },
          { key: "subline", label: "小注文案", type: "text", placeholder: "例如：一字一世界" },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["1:1", "3:4", "16:9"] }
        ],
        defaults: { word: "山", fusion: "山峦云雾", typeStyle: "粗黑体", fillMode: "实景融合", accent: "emerald", bg: "留白纸感", subline: "一字一世界", ratio: "1:1" },
        presets: [
          { name: "云山一字", icon: "⛰️", patch: { word: "山", fusion: "山峦云雾", typeStyle: "手写书法", fillMode: "实景融合", bg: "留白纸感", accent: "emerald" } },
          { name: "水书", icon: "💧", patch: { word: "水", fusion: "水流波纹", typeStyle: "宋体衬线", fillMode: "渐变", accent: "blue", bg: "深色聚光" } },
          { name: "燃", icon: "🔥", patch: { word: "燃", fusion: "火焰火星", typeStyle: "粗黑体", fillMode: "实景融合", accent: "rose", bg: "深色聚光" } },
          { name: "林间宋", icon: "🌲", patch: { word: "林", fusion: "森林枝叶", typeStyle: "宋体衬线", fillMode: "实景融合", bg: "留白纸感", accent: "emerald" } },
          { name: "电城市", icon: "⚡", patch: { word: "城", fusion: "城市楼宇", typeStyle: "几何无衬线", fillMode: "描边空心", accent: "violet", bg: "纹理拼贴" } }
        ],
        synopsis: function (v) { return "「" + (v.word || "字") + "」· " + v.fusion; },
        compose: function (v) {
          var F_EN = { "山峦云雾": "mountain ridges and drifting clouds", "水流波纹": "flowing water ripples", "火焰火星": "flames and flying sparks", "森林枝叶": "forest branches and leaves", "城市楼宇": "city towers and windows", "电流线路": "electric currents and circuit lines" };
          var T_EN = { "粗黑体": "heavy gothic sans", "宋体衬线": "Song-style serif", "手写书法": "expressive calligraphy brushwork", "几何无衬线": "geometric sans-serif" };
          var FI_EN = { "实景融合": "filled with photographic scenery of the motif", "纯色": "solid color fill", "渐变": "smooth gradient fill", "描边空心": "hollow outline stroke" };
          var B_EN = { "留白纸感": "generous off-white paper background", "深色聚光": "dark spotlight background", "纹理拼贴": "textured collage background" };
          var en = "Conceptual typography poster where the giant Chinese character \"" + (v.word || "字") + "\" IS the artwork: " + (T_EN[v.typeStyle] || "gothic")
            + ", its strokes " + (FI_EN[v.fillMode] || "filled") + " of " + (F_EN[v.fusion] || "natural elements")
            + ", " + v.accent + " accent, on a " + (B_EN[v.bg] || "paper background")
            + ". The character must be spelled EXACTLY \"" + (v.word || "字") + "\" and stay perfectly legible"
            + (v.subline ? "; small caption reads \"" + v.subline + "\"" : "")
            + ", dramatic scale contrast, museum-grade print quality, " + v.ratio + " format.";
          var zh = "概念字体海报：巨幅汉字「" + (v.word || "字") + "」即画面主角，" + v.typeStyle + "笔画以" + v.fusion + (v.fillMode === "实景融合" ? "实景填充" : v.fillMode === "纯色" ? "纯色填充" : v.fillMode === "渐变" ? "渐变填充" : "描边空心")
            + "，" + v.accent + "强调色，" + v.bg + "背景。字形必须准确拼写为「" + (v.word || "字") + "」且清晰可读"
            + (v.subline ? "，小注「" + v.subline + "」" : "")
            + "，强烈尺度对比、美术馆级印刷质感、" + v.ratio + " 画幅。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["1:1"];
          var ac = ACCENTS[v.accent];
          var word = (v.word || "字").slice(0, 4);
          var size = word.length === 1 ? 84 : word.length === 2 ? 54 : word.length === 3 ? 36 : 27;
          var font = { "粗黑体": 900, "宋体衬线": 600, "手写书法": 700, "几何无衬线": 500 }[v.typeStyle] || 700;
          var fill = v.fillMode === "纯色" ? ac
            : v.fillMode === "渐变" ? "linear-gradient(135deg," + ac + ",#0ea5e9)"
            : v.fillMode === "描边空心" ? "transparent"
            : "linear-gradient(160deg," + ac + "cc,#0f2b1d88,#85b8a0aa)";
          var stroke = v.fillMode === "描边空心" ? { WebkitTextStroke: "2px " + ac, color: "transparent" } : {};
          var bgStyle = v.bg === "深色聚光"
            ? "radial-gradient(70% 60% at 50% 42%," + ac + "33,transparent 70%),#0b0f18"
            : v.bg === "纹理拼贴"
              ? "repeating-linear-gradient(45deg,#ece7dd 0 7px,#e3ddd1 7px 9px)"
              : "#f4f1ea";
          var P = v.bg === "深色聚光" ? { text: "#e9edf5", sub: "#7e8899" } : { text: "#2b2a26", sub: "#8d887c" };
          var deco = v.bg === "纹理拼贴" ? [stBx({ position: "absolute", right: 14, top: 14, width: 30, height: 30, borderRadius: 4, background: ac + "22", border: "1px solid " + ac + "55" }), stBx({ position: "absolute", left: 16, bottom: 40, width: 44, height: 3, background: ac })] : [];
          var inner = stBx({ position: "relative", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10 }, deco.concat([
            stBx(Object.assign({ fontSize: size + "px", fontWeight: font, background: fill, lineHeight: 1.05, padding: "2px 8px", borderRadius: 6, WebkitBackgroundClip: "text", WebkitTextFillColor: v.fillMode === "描边空心" ? undefined : "transparent", filter: "drop-shadow(0 6px 16px rgba(0,0,0,.18))" }, stroke), [word]),
            v.subline ? stTxt(v.subline, "8px", P.sub, 600, { letterSpacing: ".5em", textIndent: ".5em" }) : null
          ]));
          return stCanvas(d[0], d[1], bgStyle, [inner], 8);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 水墨双重曝光海报 ink-double-exposure-poster ──
      "ink-double-exposure-poster": {
        controls: [
          { key: "portrait", label: "人像剪影", type: "select", options: ["侧脸女像", "侧脸男像", "正脸凝视", "背影"] },
          { key: "inkScene", label: "墨内景观", type: "select", options: ["远山云海", "松枝飞鸟", "荷塘游鱼", "暴雨江面", "竹林"] },
          { key: "inkFlow", label: "墨的形态", type: "segment", options: ["泼墨飞溅", "晕染渐变", "细线勾勒"] },
          { key: "tone", label: "色调", type: "segment", options: ["黑白", "黛青", "暖赭", "留白淡彩"] },
          { key: "accent", label: "点睛色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "朱砂红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "seal", label: "印章落款", type: "switch" },
          { key: "poem", label: "诗句小注", type: "text", placeholder: "例如：山水之间" },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["3:4", "1:1", "9:16"] }
        ],
        defaults: { portrait: "侧脸女像", inkScene: "远山云海", inkFlow: "晕染渐变", tone: "黑白", accent: "rose", seal: true, poem: "山水之间", ratio: "3:4" },
        presets: [
          { name: "远山她影", icon: "🏔️", patch: { portrait: "侧脸女像", inkScene: "远山云海", inkFlow: "晕染渐变", tone: "黑白", accent: "rose" } },
          { name: "松鹤", icon: "🌲", patch: { portrait: "侧脸男像", inkScene: "松枝飞鸟", inkFlow: "细线勾勒", tone: "黛青", accent: "amber" } },
          { name: "鱼戏荷", icon: "🐟", patch: { portrait: "正脸凝视", inkScene: "荷塘游鱼", inkFlow: "泼墨飞溅", tone: "留白淡彩", accent: "emerald" } },
          { name: "雨夜行舟", icon: "🌧️", patch: { portrait: "背影", inkScene: "暴雨江面", inkFlow: "晕染渐变", tone: "黛青", accent: "blue", ratio: "9:16" } },
          { name: "竹影", icon: "🎍", patch: { portrait: "侧脸女像", inkScene: "竹林", inkFlow: "细线勾勒", tone: "暖赭", accent: "violet" } }
        ],
        synopsis: function (v) { return v.portrait + " · " + v.inkScene; },
        compose: function (v) {
          var PO_EN = { "侧脸女像": "a female profile silhouette", "侧脸男像": "a male profile silhouette", "正脸凝视": "a frontal gazing face", "背影": "a figure seen from behind" };
          var SC_EN = { "远山云海": "distant mountains above a sea of clouds", "松枝飞鸟": "pine branches with birds in flight", "荷塘游鱼": "lotus pond with swimming fish", "暴雨江面": "rain-swept river surface", "竹林": "a bamboo grove" };
          var FL_EN = { "泼墨飞溅": "explosive splashed-ink", "晕染渐变": "soft bleeding ink washes", "细线勾勒": "fine linear brushwork" };
          var TO_EN = { "黑白": "pure black and white", "黛青": "indigo-blue ink", "暖赭": "warm ochre", "留白淡彩": "pale color on vast negative space" };
          var en = "Ink double-exposure poster: " + (PO_EN[v.portrait] || "a profile silhouette") + " filled with " + (SC_EN[v.inkScene] || "mountain scenery")
            + ", " + (FL_EN[v.inkFlow] || "ink washes") + " in " + (TO_EN[v.tone] || "black and white") + " with a " + v.accent + " accent seal-red touch"
            + (v.seal ? ", traditional red seal stamp in the corner" : "")
            + (v.poem ? ", vertical calligraphy caption reading \"" + v.poem + "\"" : "")
            + ", restrained elegant composition, generous whitespace, museum print quality, " + v.ratio + " format. All text in Simplified Chinese.";
          var zh = "水墨双重曝光海报：" + v.portrait + "内填充" + v.inkScene + "，" + v.inkFlow + "，" + v.tone + "、" + v.accent + "点睛"
            + (v.seal ? "，角落朱红印章" : "")
            + (v.poem ? "，竖排小注「" + v.poem + "」" : "")
            + "，克制高级的构图、大量留白、美术馆印刷质感、" + v.ratio + " 画幅，文字为简体中文。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["3:4"];
          var ac = ACCENTS[v.accent];
          var tones = {
            "黑白": { bg: "#f7f5f0", ink: "#15181d", soft: "rgba(21,24,29,.35)", faint: "rgba(21,24,29,.12)" },
            "黛青": { bg: "#f2f4f3", ink: "#1e3a4c", soft: "rgba(30,58,76,.4)", faint: "rgba(30,58,76,.14)" },
            "暖赭": { bg: "#f8f3ec", ink: "#4a3524", soft: "rgba(74,53,36,.4)", faint: "rgba(74,53,36,.14)" },
            "留白淡彩": { bg: "#fafafa", ink: "#3a4148", soft: "rgba(58,65,72,.3)", faint: "rgba(58,65,72,.1)" }
          };
          var T = tones[v.tone] || tones["黑白"];
          var flowStyle = v.inkFlow === "泼墨飞溅"
            ? { borderRadius: "62% 38% 55% 45% / 55% 48% 52% 45%", filter: "blur(.4px)" }
            : v.inkFlow === "细线勾勒"
              ? { borderRadius: "50%", border: "1.5px solid " + T.ink, background: "transparent" }
              : { borderRadius: "50%", filter: "blur(6px)" };
          var sceneBits = {
            "远山云海": ["🏔", "☁", "☁"],
            "松枝飞鸟": ["🌲", "🕊", "🕊"],
            "荷塘游鱼": ["🪷", "🐟", "🐟"],
            "暴雨江面": ["🌧", "〰", "〰"],
            "竹林": ["🎋", "🎋", "🎋"]
          }[v.inkScene] || ["🏔", "☁"];
          var portraitShape = v.portrait === "背影" ? "58% 42% 50% 50% / 65% 65% 35% 35%" : v.portrait === "正脸凝视" ? "50%" : "62% 38% 55% 45% / 42% 42% 58% 58%";
          var inner = stBx({ position: "relative", height: "100%", background: T.bg, overflow: "hidden" }, [
            stBx({ position: "absolute", left: "50%", top: "46%", transform: "translate(-50%,-50%)", width: "56%", aspectRatio: "3/4", borderRadius: portraitShape, background: v.inkFlow === "细线勾勒" ? "transparent" : T.faint, border: v.inkFlow === "细线勾勒" ? "1.5px solid " + T.ink : "none", overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4 }, sceneBits.map(function (s, i) {
              return stBx({ fontSize: i === 0 ? "20px" : "13px", opacity: .85 }, [s]);
            })),
            stBx({ position: "absolute", left: "18%", top: "20%", width: 90, height: 60, background: T.soft, opacity: .5, transform: "rotate(-14deg)" }, []),
            stBx({ position: "absolute", right: "12%", bottom: "16%", width: 70, height: 90, background: T.soft, opacity: .35, transform: "rotate(10deg)" }, []),
            v.poem ? stBx({ position: "absolute", right: 14, top: 18, display: "flex", flexDirection: "column", gap: 5 }, (v.poem || "").split("").map(function (ch, i) { return stTxt(ch, "10px", T.ink, 600, { lineHeight: 1 }, i); })) : null,
            v.seal ? stBx({ position: "absolute", left: 14, bottom: 14, width: 16, height: 16, borderRadius: 2, background: ac, display: "flex", alignItems: "center", justifyContent: "center" }, [stTxt("印", "7px", "#fff", 700)]) : null
          ]);
          return stCanvas(d[0], d[1], T.bg, [inner], 6);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 自然科普海报 nature-science-poster ──
      "nature-science-poster": {
        controls: [
          { key: "subject", label: "科普主体", type: "select", options: ["蜂鸟悬停", "深海发光鱼", "蝴蝶蜕变", "红杉年轮", "蜂巢结构", "极光成因"] },
          { key: "styleNote", label: "图注风格", type: "segment", options: ["手绘博物志", "精确插画", "摄影特写"] },
          { key: "labels", label: "标注箭头", type: "switch" },
          { key: "funFact", label: "冷知识框", type: "switch" },
          { key: "latinName", label: "拉丁学名", type: "switch" },
          { key: "accent", label: "强调色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "玫红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "bgMode", label: "背景", type: "segment", options: ["米白纸面", "深色标本卡"] },
          { key: "title", label: "海报标题", type: "text", placeholder: "例如：会飞的宝石" },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["3:4", "1:1", "4:3"] }
        ],
        defaults: { subject: "蜂鸟悬停", styleNote: "手绘博物志", labels: true, funFact: true, latinName: true, accent: "emerald", bgMode: "米白纸面", title: "会飞的宝石", ratio: "3:4" },
        presets: [
          { name: "蜂鸟志", icon: "🐦", patch: { subject: "蜂鸟悬停", styleNote: "手绘博物志", accent: "emerald", title: "会飞的宝石" } },
          { name: "深海关灯人", icon: "🐠", patch: { subject: "深海发光鱼", styleNote: "精确插画", accent: "blue", bgMode: "深色标本卡", title: "自带光源" } },
          { name: "蜕变四幕", icon: "🦋", patch: { subject: "蝴蝶蜕变", styleNote: "手绘博物志", accent: "amber", title: "完整的重生" } },
          { name: "千年年轮", icon: "🌳", patch: { subject: "红杉年轮", styleNote: "摄影特写", accent: "rose", title: "时间的圆", ratio: "1:1" } },
          { name: "极光解密", icon: "🌌", patch: { subject: "极光成因", styleNote: "精确插画", accent: "violet", bgMode: "深色标本卡", title: "天空的电路", ratio: "4:3" } }
        ],
        synopsis: function (v) { return (v.title || v.subject) + " · " + v.subject; },
        compose: function (v) {
          var SUB = {
            "蜂鸟悬停": { en: "a hovering hummingbird", la: "Trochilidae" },
            "深海发光鱼": { en: "a bioluminescent deep-sea fish", la: "Melanocetus johnsonii" },
            "蝴蝶蜕变": { en: "butterfly metamorphosis stages", la: "Lepidoptera" },
            "红杉年轮": { en: "redwood tree rings close-up", la: "Sequoiadendron giganteum" },
            "蜂巢结构": { en: "honeycomb hexagon structure", la: "Apis mellifera" },
            "极光成因": { en: "aurora formation diagram", la: "Aurora borealis" }
          }[v.subject] || { en: "a nature subject", la: "Naturalis" };
          var ST_EN = { "手绘博物志": "vintage naturalist hand-drawn illustration", "精确插画": "precise scientific illustration", "摄影特写": "macro photography" };
          var en = "Nature science education poster: " + SUB.en + " as the clear single hero subject, " + (ST_EN[v.styleNote] || "naturalist illustration")
            + (v.bgMode === "深色标本卡" ? " on a dark specimen card" : " on warm off-white paper")
            + ", soft shadows and generous whitespace" + (v.labels ? ", thin annotation arrows with short labels" : "")
            + (v.latinName ? ", italic Latin name \"" + SUB.la + "\"" : "")
            + (v.funFact ? ", a small did-you-know fact box" : "")
            + ", " + v.accent + " accent, " + v.ratio + " format. Title reads \"" + (v.title || v.subject) + "\" in Simplified Chinese; every label short and legible.";
          var zh = "自然科普海报：" + v.subject + "作为唯一清晰主体，" + v.styleNote + "风格，" + (v.bgMode === "深色标本卡" ? "深色标本卡背景" : "米白纸面背景") + "，柔和阴影与充足留白"
            + (v.labels ? "，细箭头标注 + 短标签" : "")
            + (v.latinName ? "，斜体拉丁学名「" + SUB.la + "」" : "")
            + (v.funFact ? "，小型冷知识框" : "")
            + "，" + v.accent + "强调色，" + v.ratio + " 画幅。标题「" + (v.title || v.subject) + "」，所有标签短而清晰。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["3:4"];
          var ac = ACCENTS[v.accent];
          var dark = v.bgMode === "深色标本卡";
          var P = dark ? { bg: "#101823", card: "rgba(255,255,255,.05)", text: "#e7edf4", sub: "#8fa0b3", line: "rgba(143,160,179,.28)" } : { bg: "#f7f3ea", card: "#fffdf7", text: "#2c2a24", sub: "#8b8577", line: "#e0d9c8" };
          var ICONS = { "蜂鸟悬停": "🐦", "深海发光鱼": "🐠", "蝴蝶蜕变": "🦋", "红杉年轮": "🌳", "蜂巢结构": "🍯", "极光成因": "🌌" };
          var LA = { "蜂鸟悬停": "Trochilidae", "深海发光鱼": "M. johnsonii", "蝴蝶蜕变": "Lepidoptera", "红杉年轮": "S. giganteum", "蜂巢结构": "A. mellifera", "极光成因": "A. borealis" };
          var inner = stBx({ height: "100%", background: P.bg, display: "flex", flexDirection: "column", padding: 14, gap: 8 }, [
            stBx({ display: "flex", justifyContent: "space-between", alignItems: "baseline" }, [
              stTxt(v.title || v.subject, "13px", P.text, 800),
              stTxt("NATURE SCIENCE", "5.5px", P.sub, 700, { letterSpacing: ".2em" })
            ]),
            stBx({ flex: 1, borderRadius: 8, background: P.card, border: "1px solid " + P.line, position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }, [
              stTxt(ICONS[v.subject] || "🌿", "52px"),
              v.labels ? [0, 1].map(function (i) {
                return stBx({ position: "absolute", left: i ? null : 10, right: i ? 10 : null, top: 20 + i * 46, display: "flex", alignItems: "center", gap: 3 }, [
                  stBx({ width: 14, height: 1, background: ac }),
                  stTxt(i ? "翅 60 次/秒" : "倒飞能力", "6px", P.text, 600)
                ], "lb" + i);
              }) : null,
              v.latinName ? stTxt(LA[v.subject] || "", "7.5px", P.sub, 500, { position: "absolute", bottom: 8, fontStyle: "italic" }) : null
            ]),
            v.funFact ? stBx({ borderRadius: 7, border: "1px dashed " + ac, padding: "5px 8px", display: "flex", gap: 5, alignItems: "center" }, [
              stTxt("💡", "10px"),
              stTxt("冷知识：蜂鸟的心率可超过 1200 次/分钟。", "6.5px", P.text, 500, { lineHeight: 1.6 })
            ]) : null,
            stBx({ display: "flex", justifyContent: "space-between" }, [stTxt("图 1 · " + v.subject, "6px", P.sub), stTxt(v.ratio, "6px", P.sub)])
          ]);
          return stCanvas(d[0], d[1], P.bg, [inner], 8);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 商品商业视觉 product-commerce-visual ──
      "product-commerce-visual": {
        controls: [
          { key: "product", label: "商品类目", type: "select", options: ["护肤精华", "运动鞋", "咖啡豆", "无线耳机", "香薰蜡烛", "腕表"] },
          { key: "scene", label: "场景布景", type: "segment", options: ["纯色棚拍", "生活场景", "材质台面", "悬浮特效"] },
          { key: "material", label: "材质焦点", type: "segment", options: ["玻璃通透", "金属高光", "织物质感", "哑光陶瓷"] },
          { key: "light", label: "光线", type: "segment", options: ["柔光窗光", "硬光束", "轮廓逆光"] },
          { key: "selling", label: "卖点标签数", type: "range", min: 2, max: 5, step: 1, ticks: ["2", "3", "4", "5"] },
          { key: "badge", label: "促销角标", type: "switch" },
          { key: "priceTag", label: "价格展示", type: "switch" },
          { key: "accent", label: "品牌强调色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "玫红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["1:1", "4:3", "3:4"] }
        ],
        defaults: { product: "护肤精华", scene: "材质台面", material: "玻璃通透", light: "柔光窗光", selling: 3, badge: true, priceTag: true, accent: "emerald", ratio: "1:1" },
        presets: [
          { name: "精华实验室", icon: "🧪", patch: { product: "护肤精华", scene: "材质台面", material: "玻璃通透", light: "柔光窗光", accent: "emerald", selling: 3 } },
          { name: "街头球鞋", icon: "👟", patch: { product: "运动鞋", scene: "生活场景", material: "织物质感", light: "硬光束", accent: "amber", selling: 4, ratio: "4:3" } },
          { name: "咖啡晨光", icon: "☕", patch: { product: "咖啡豆", scene: "生活场景", material: "哑光陶瓷", light: "柔光窗光", accent: "rose", selling: 2 } },
          { name: "耳机悬浮", icon: "🎧", patch: { product: "无线耳机", scene: "悬浮特效", material: "金属高光", light: "轮廓逆光", accent: "blue", selling: 3 } },
          { name: "腕表橱窗", icon: "⌚", patch: { product: "腕表", scene: "纯色棚拍", material: "金属高光", light: "轮廓逆光", accent: "violet", selling: 5, ratio: "3:4" } }
        ],
        synopsis: function (v) { return v.product + " · " + v.scene; },
        compose: function (v) {
          var PR_EN = { "护肤精华": "a skincare serum bottle", "运动鞋": "a sneaker", "咖啡豆": "a coffee bean bag with beans", "无线耳机": "wireless earbuds with case", "香薰蜡烛": "a scented candle", "腕表": "a wristwatch" };
          var SC_EN = { "纯色棚拍": "a clean seamless studio backdrop", "生活场景": "an authentic lifestyle scene", "材质台面": "a styled material surface (stone/wood/marble)", "悬浮特效": "a floating levitation effect" };
          var MA_EN = { "玻璃通透": "crisp glass transparency and refraction", "金属高光": "polished metal highlights", "织物质感": "rich fabric texture", "哑光陶瓷": "matte ceramic finish" };
          var LI_EN = { "柔光窗光": "soft window light", "硬光束": "a hard directional beam", "轮廓逆光": "rim backlight glow" };
          var en = "Commercial product visual of " + (PR_EN[v.product] || "a product") + " on " + (SC_EN[v.scene] || "a studio set")
            + ", hero product clearly separated from props, " + (MA_EN[v.material] || "material focus") + ", " + (LI_EN[v.light] || "soft light")
            + ", " + v.accent + " brand accent. " + v.selling + " short selling-point labels around the product"
            + (v.badge ? ", a corner promo badge" : "") + (v.priceTag ? ", a clean price tag" : "")
            + ", e-commerce ready composition with copy space, commercial retouch quality, " + v.ratio + " format. Labels in Simplified Chinese.";
          var zh = "商品商业视觉图：" + v.product + "，" + v.scene + "布景，主商品与道具明确分离，" + v.material + "材质焦点，" + v.light + "，" + v.accent + "品牌强调色。"
            + v.selling + " 条环绕商品的短卖点标签"
            + (v.badge ? "，角落促销角标" : "") + (v.priceTag ? "，清晰价格签" : "")
            + "，电商可用构图并预留文案空间，商业修图级质感，" + v.ratio + " 画幅，标签为简体中文。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["1:1"];
          var ac = ACCENTS[v.accent];
          var P = stPal(false);
          var ICON = { "护肤精华": "🧴", "运动鞋": "👟", "咖啡豆": "☕", "无线耳机": "🎧", "香薰蜡烛": "🕯️", "腕表": "⌚" }[v.product] || "📦";
          var SELLS = ["72h 保湿", "0 酒精", "敏感肌适用", "皮肤科测试", "买 2 送 1"].slice(0, v.selling);
          var bgStyle = v.scene === "纯色棚拍" ? ac + "14"
            : v.scene === "生活场景" ? "linear-gradient(135deg,#f2ede6,#e7e0d4)"
            : v.scene === "材质台面" ? "repeating-linear-gradient(90deg,#ece9e4 0 14px,#e4e0d9 14px 16px)"
            : "radial-gradient(70% 60% at 50% 38%," + ac + "30,transparent 65%),#f4f6f9";
          var heroShadow = v.scene === "悬浮特效" ? "0 22px 26px rgba(15,23,42,.28)" : "0 10px 18px rgba(15,23,42,.18)";
          var glow = v.light === "轮廓逆光" ? "0 0 0 3px " + ac + "55, 0 22px 26px rgba(15,23,42,.22)" : heroShadow;
          var inner = stBx({ position: "relative", height: "100%", background: bgStyle, overflow: "hidden" }, [
            v.badge ? stBx({ position: "absolute", right: 0, top: 12, background: ac, color: "#fff", fontSize: "7px", fontWeight: 800, padding: "4px 10px", borderBottomLeftRadius: 8, borderTopLeftRadius: 8 }, ["新品首发"]) : null,
            stBx({ position: "absolute", left: "50%", top: "42%", transform: "translate(-50%,-50%)", fontSize: "56px", filter: "drop-shadow(" + glow + ")", transition: "all .25s" }, [ICON]),
            SELLS.map(function (s, i) {
              var ang = -70 + i * (140 / Math.max(1, SELLS.length - 1));
              var r = 105;
              var x = 50 + (r * Math.cos(ang * Math.PI / 180)) / (d[0] / 100);
              var y = 42 + (r * Math.sin(ang * Math.PI / 180)) / (d[1] / 100);
              return stBx({ position: "absolute", left: x + "%", top: y + "%", transform: "translate(-50%,-50%)", background: "#ffffffee", border: "1px solid " + P.line, borderRadius: 999, padding: "3px 8px", fontSize: "6.5px", color: P.text, fontWeight: 600, whiteSpace: "nowrap", boxShadow: "0 2px 8px rgba(15,23,42,.08)" }, [s], "sp" + i);
            }),
            v.priceTag ? stBx({ position: "absolute", left: 12, bottom: 12, display: "flex", alignItems: "baseline", gap: 5, background: "#ffffffee", borderRadius: 8, padding: "5px 9px", border: "1px solid " + P.line }, [
              stTxt("¥", "8px", ac, 800),
              stTxt("299", "13px", P.text, 800),
              stTxt("¥399", "7px", P.sub, 500, { textDecoration: "line-through" })
            ]) : null,
            stBx({ position: "absolute", right: 12, bottom: 12 }, [stTxt(v.scene + " · " + v.light, "6px", P.sub)])
          ]);
          return stCanvas(d[0], d[1], bgStyle, [inner], 10);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 个性化美妆报告 personalized-beauty-report ──
      "personalized-beauty-report": {
        controls: [
          { key: "reportKind", label: "报告类型", type: "select", options: ["肌肤检测报告", "发质诊断", "口红色号匹配", "香水人格"] },
          { key: "sections", label: "报告模块", type: "segment", options: ["三段式", "四段式", "单页长图"] },
          { key: "persona", label: "用户人格标签", type: "select", options: ["敏感肌·谨慎派", "油皮·效率派", "干皮·滋养派", "混合肌·平衡派"] },
          { key: "score", label: "诊断评分", type: "range", min: 40, max: 98, step: 1 },
          { key: "productCards", label: "推荐商品卡数", type: "range", min: 2, max: 4, step: 1, ticks: ["2", "3", "4"] },
          { key: "radar", label: "雷达图", type: "switch" },
          { key: "beforeAfter", label: "前后对比", type: "switch" },
          { key: "accent", label: "主题色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "粉" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["3:4", "9:16", "1:1"] }
        ],
        defaults: { reportKind: "肌肤检测报告", sections: "四段式", persona: "敏感肌·谨慎派", score: 72, productCards: 3, radar: true, beforeAfter: true, accent: "rose", ratio: "3:4" },
        presets: [
          { name: "敏感肌档案", icon: "🧴", patch: { reportKind: "肌肤检测报告", persona: "敏感肌·谨慎派", score: 66, accent: "rose", sections: "四段式" } },
          { name: "油皮快诊", icon: "⚡", patch: { reportKind: "肌肤检测报告", persona: "油皮·效率派", score: 74, accent: "emerald", sections: "三段式", beforeAfter: false } },
          { name: "发质长图", icon: "💇", patch: { reportKind: "发质诊断", persona: "干皮·滋养派", score: 58, accent: "amber", sections: "单页长图", ratio: "9:16" } },
          { name: "色号匹配", icon: "💄", patch: { reportKind: "口红色号匹配", persona: "混合肌·平衡派", score: 88, accent: "violet", productCards: 4 } },
          { name: "香水人格", icon: "🌸", patch: { reportKind: "香水人格", persona: "混合肌·平衡派", score: 92, accent: "blue", radar: false, productCards: 2 } }
        ],
        synopsis: function (v) { return v.reportKind + " · " + v.score + " 分"; },
        compose: function (v) {
          var K_EN = { "肌肤检测报告": "a skin-analysis report", "发质诊断": "a hair-quality diagnosis", "口红色号匹配": "a lipstick shade match report", "香水人格": "a fragrance personality profile" };
          var SE_EN = { "三段式": "three sections (diagnosis, routine, products)", "四段式": "four sections (diagnosis, radar scores, routine, products)", "单页长图": "one continuous long-scroll page" };
          var en = "Personalized beauty " + (K_EN[v.reportKind] || "report") + " layout: " + (SE_EN[v.sections] || "sections")
            + ", user persona tag \"" + v.persona + "\" in Simplified Chinese, overall diagnostic score " + v.score + "/100 shown as a big number"
            + (v.radar ? ", a hexagon radar chart of five skin dimensions" : "")
            + (v.beforeAfter ? ", a before/after comparison strip" : "")
            + ", " + v.productCards + " aligned product recommendation cards with image, name, rating stars and matched concern tags"
            + ", " + v.accent + " theme, clean clinical-luxury aesthetic, generous line spacing, " + v.ratio + " format. All text in Simplified Chinese, perfectly aligned.";
          var zh = "个性化美妆" + v.reportKind + "版式：" + v.sections + "结构，用户人格标签「" + v.persona + "」，总诊断分 " + v.score + "/100 以大数字呈现"
            + (v.radar ? "，五维肌肤雷达图" : "")
            + (v.beforeAfter ? "，前后对比条" : "")
            + "，" + v.productCards + " 张对齐的商品推荐卡（商品图/名称/星级/匹配标签）"
            + "，" + v.accent + "主题色，干净的临床轻奢审美、行距充裕，" + v.ratio + " 画幅。文字为简体中文且完全对齐。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["3:4"];
          var ac = ACCENTS[v.accent];
          var P = stPal(false);
          var inner = stBx({ height: "100%", background: "#fdfcfa", display: "flex", flexDirection: "column", padding: 14, gap: 8 }, [
            stBx({ display: "flex", justifyContent: "space-between", alignItems: "center" }, [
              stBx({ display: "flex", flexDirection: "column" }, [
                stTxt(v.reportKind, "11px", P.text, 800),
                stTxt(v.persona, "6.5px", P.sub)
              ]),
              stBx({ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 44, height: 44, borderRadius: "50%", border: "3px solid " + ac }, [
                stTxt(String(v.score), "13px", ac, 900),
                stTxt("分", "5.5px", P.sub)
              ])
            ]),
            v.radar ? stBx({ display: "flex", gap: 10, padding: "4px 2px", alignItems: "center" }, [
              stBx({ width: 72, height: 72, position: "relative", flex: "none" }, [
                stBx({ position: "absolute", inset: 0, border: "1px solid " + P.line, transform: "rotate(0deg)" }),
                stBx({ position: "absolute", inset: 11, border: "1px solid " + P.line }),
                stBx({ position: "absolute", inset: 22, border: "1px solid " + P.line }),
                stBx({ position: "absolute", left: "50%", top: 0, bottom: 0, width: 1, background: P.line }),
                stBx({ position: "absolute", top: "50%", left: 0, right: 0, height: 1, background: P.line }),
                stBx({ position: "absolute", left: "50%", top: "50%", width: 52, height: 40, transform: "translate(-50%,-50%)", background: ac + "33", border: "1.5px solid " + ac, borderRadius: "48% 52% 44% 56% / 60% 42% 58% 40%" })
              ]),
              stBx({ display: "flex", flexDirection: "column", gap: 4 }, [
                [["保湿", 62], ["屏障", v.score], ["油水平衡", 55], ["细腻度", 70]].map(function (row) {
                  return stBx({ display: "flex", alignItems: "center", gap: 5 }, [
                    stTxt(row[0], "6px", P.sub, 600),
                    stBx({ flex: 1, height: 3, borderRadius: 2, background: P.line, overflow: "hidden" }, [stBx({ width: row[1] + "%", height: "100%", background: ac })])
                  ], row[0]);
                })
              ])
            ]) : null,
            v.beforeAfter ? stBx({ display: "flex", gap: 6, alignItems: "center", padding: "4px 0" }, [
              stBx({ flex: 1, height: 34, borderRadius: 6, background: "linear-gradient(135deg,#e8d5cd,#d9c2b8)", display: "flex", alignItems: "center", justifyContent: "center" }, [stTxt("前 · 第 0 天", "6px", "#8a7568")]),
              stTxt("→", "10px", ac, 800),
              stBx({ flex: 1, height: 34, borderRadius: 6, background: "linear-gradient(135deg," + ac + "33," + ac + "55)", display: "flex", alignItems: "center", justifyContent: "center" }, [stTxt("后 · 第 28 天", "6px", ac, 700)])
            ]) : null,
            stBx({ display: "flex", gap: 6, flex: 1 }, [0, 1, 2, 3].slice(0, v.productCards).map(function (i) {
              return stBx({ flex: 1, borderRadius: 8, border: "1px solid " + P.line, background: "#fff", padding: 6, display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }, [
                stBx({ width: "80%", aspectRatio: "1", borderRadius: 6, background: ["linear-gradient(135deg,#f6d9d3,#efc3ba)", "linear-gradient(135deg,#d8e8f6,#c3d8ef)", "linear-gradient(135deg,#e8f0dc,#d5e5c4)", "linear-gradient(135deg,#f3e6d4,#e8d5b8)"][i] }),
                stTxt("★ " + (4.9 - i * 0.3).toFixed(1), "6.5px", ac, 800),
                stBar("80%", 3, P.line),
                stBar("55%", 3, P.line)
              ], "pc" + i);
            })),
            stBx({ display: "flex", justifyContent: "space-between" }, [stTxt("个性化美妆报告 · 示意", "5.5px", P.sub), stTxt(v.sections + " · " + v.ratio, "5.5px", P.sub)])
          ]);
          return stCanvas(d[0], d[1], "#fdfcfa", [inner], 10);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 品牌身份包 brand-identity-package ──
      "brand-identity-package": {
        controls: [
          { key: "brandName", label: "品牌名", type: "text", placeholder: "例如：山屿咖啡" },
          { key: "industry", label: "行业", type: "select", options: ["精品咖啡", "户外装备", "科技 SaaS", "花艺工作室", "精酿啤酒", "独立书店"] },
          { key: "positioning", label: "品牌定位", type: "segment", options: ["极简克制", "温暖手作", "先锋实验", "自然有机"] },
          { key: "logoType", label: "Logo 形态", type: "segment", options: ["字标", "图形+字标", "徽章圆形", "抽象符号"] },
          { key: "accent", label: "主品牌色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "玫红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "touchpoints", label: "触点展示数", type: "range", min: 3, max: 6, step: 1, ticks: ["3", "4", "5", "6"] },
          { key: "typeSpecimen", label: "字体样张", type: "switch" },
          { key: "colorSystem", label: "色彩系统", type: "switch" },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["16:9", "4:3", "1:1"] }
        ],
        defaults: { brandName: "山屿咖啡", industry: "精品咖啡", positioning: "自然有机", logoType: "图形+字标", accent: "emerald", touchpoints: 4, typeSpecimen: true, colorSystem: true, ratio: "16:9" },
        presets: [
          { name: "山屿咖啡", icon: "⛰️", patch: { brandName: "山屿咖啡", industry: "精品咖啡", positioning: "自然有机", accent: "emerald", touchpoints: 4 } },
          { name: "旷野装备", icon: "🎒", patch: { brandName: "旷野", industry: "户外装备", positioning: "先锋实验", accent: "amber", logoType: "徽章圆形", touchpoints: 5 } },
          { name: "云枢 SaaS", icon: "☁️", patch: { brandName: "云枢", industry: "科技 SaaS", positioning: "极简克制", accent: "blue", logoType: "字标", touchpoints: 6 } },
          { name: "花时工作室", icon: "💐", patch: { brandName: "花时", industry: "花艺工作室", positioning: "温暖手作", accent: "rose", logoType: "图形+字标", touchpoints: 3 } },
          { name: "暗涌精酿", icon: "🍺", patch: { brandName: "暗涌", industry: "精酿啤酒", positioning: "先锋实验", accent: "violet", logoType: "抽象符号", touchpoints: 4 } }
        ],
        synopsis: function (v) { return (v.brandName || "品牌") + " · " + v.positioning; },
        compose: function (v) {
          var IN_EN = { "精品咖啡": "specialty coffee", "户外装备": "outdoor gear", "科技 SaaS": "tech SaaS", "花艺工作室": "floral studio", "精酿啤酒": "craft beer", "独立书店": "indie bookstore" };
          var PO_EN = { "极简克制": "minimal restrained", "温暖手作": "warm handmade", "先锋实验": "avant-garde experimental", "自然有机": "natural organic" };
          var LO_EN = { "字标": "a wordmark", "图形+字标": "a symbol plus wordmark", "徽章圆形": "a circular badge emblem", "抽象符号": "an abstract mark" };
          var TP = ["business card", "cup sleeve", "tote bag", "storefront sign", "app icon", "packaging box"].slice(0, v.touchpoints);
          var en = "Brand identity package presentation for \"" + (v.brandName || "BRAND") + "\", a " + (IN_EN[v.industry] || "brand") + " brand with a " + (PO_EN[v.positioning] || "minimal") + " personality: "
            + (LO_EN[v.logoType] || "wordmark") + " logo, " + v.accent + " primary brand color"
            + (v.colorSystem ? ", a color system strip (primary/secondary/neutrals)" : "")
            + (v.typeSpecimen ? ", type specimen row showing headline and body font pairing" : "")
            + ", " + v.touchpoints + " mockup touchpoints: " + TP.join(", ")
            + ". All panels share one grid and visual logic, brand name spelled exactly \"" + (v.brandName || "BRAND") + "\" in Simplified Chinese, " + v.ratio + " board.";
          var zh = "品牌身份包展示板：「" + (v.brandName || "品牌名") + "」，" + v.industry + "行业，" + v.positioning + "品牌人格，"
            + v.logoType + "形态 Logo，" + v.accent + "主品牌色"
            + (v.colorSystem ? "，色彩系统条（主色/辅色/中性色）" : "")
            + (v.typeSpecimen ? "，字体样张行（标题字体+正文字体搭配）" : "")
            + "，" + v.touchpoints + " 个触点样机：名片、杯套、帆布袋、门头、应用图标、包装盒中选取。"
            + "所有面板共享同一网格与视觉逻辑，品牌名严格拼写为「" + (v.brandName || "品牌名") + "」，" + v.ratio + " 展板。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["16:9"];
          var ac = ACCENTS[v.accent];
          var P = stPal(false);
          var name = v.brandName || "品牌名";
          var initial = name.slice(0, 1);
          var mark = null;
          if (v.logoType === "字标") mark = stTxt(name, "15px", ac, 900, { letterSpacing: ".12em" });
          else if (v.logoType === "徽章圆形") mark = stBx({ width: 56, height: 56, borderRadius: "50%", border: "2px solid " + ac, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }, [stTxt(initial, "15px", ac, 900), stTxt(name, "5.5px", P.text, 700)]);
          else if (v.logoType === "抽象符号") mark = stBx({ display: "flex", gap: 3 }, [stBx({ width: 13, height: 13, borderRadius: "50% 0 50% 50%", background: ac }), stBx({ width: 13, height: 13, borderRadius: "50% 50% 0 50%", background: ac + "77" }), stBx({ width: 13, height: 13, borderRadius: 3, border: "2px solid " + ac })]);
          else mark = stBx({ display: "flex", alignItems: "center", gap: 7 }, [stBx({ width: 26, height: 26, borderRadius: 6, background: ac, display: "flex", alignItems: "center", justifyContent: "center" }, [stTxt(initial, "13px", "#fff", 900)]), stTxt(name, "13px", P.text, 900, { letterSpacing: ".1em" })]);
          var TP_ICONS = ["💳 名片", "🥤 杯套", "👜 帆布袋", "🏪 门头", "📱 应用图标", "📦 包装盒"].slice(0, v.touchpoints);
          var inner = stBx({ height: "100%", background: "#fafaf8", display: "flex", flexDirection: "column", padding: 12, gap: 8 }, [
            stBx({ display: "flex", justifyContent: "space-between", alignItems: "center" }, [
              stTxt("BRAND IDENTITY", "5.5px", P.sub, 700, { letterSpacing: ".24em" }),
              stTxt(v.positioning + " · " + v.industry, "6px", P.sub)
            ]),
            stBx({ display: "flex", gap: 12, alignItems: "center", padding: "4px 0" }, [
              stBx({ flex: "0 0 auto" }, [mark]),
              stBx({ flex: 1, display: "flex", flexDirection: "column", gap: 3 }, [
                stTxt(name + " 品牌身份系统", "10px", P.text, 800),
                stBar("76%", 3, ac),
                stBar("50%", 3, P.line)
              ])
            ]),
            v.colorSystem ? stBx({ display: "flex", gap: 4, height: 16 }, [
              stBx({ flex: 3, background: ac, borderRadius: "3px 0 0 3px" }),
              stBx({ flex: 2, background: ac + "66" }),
              stBx({ flex: 2, background: "#d8d4cb" }),
              stBx({ flex: 3, background: "#f2efe9", borderRadius: "0 3px 3px 0", border: "1px solid " + P.line })
            ]) : null,
            v.typeSpecimen ? stBx({ display: "flex", alignItems: "baseline", gap: 8, padding: "3px 0" }, [
              stTxt("山屿 Aa 咖啡", "13px", P.text, 900),
              stTxt("正文样张：每一杯都来自单一庄园。Body specimen line.", "6.5px", P.sub)
            ]) : null,
            stBx({ flex: 1, display: "flex", gap: 6, alignItems: "stretch" }, TP_ICONS.map(function (t, i) {
              return stBx({ flex: 1, borderRadius: 7, border: "1px solid " + P.line, background: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4 }, [
                stTxt(t.split(" ")[0], "15px"),
                stTxt(t.split(" ")[1] || "", "6px", P.sub, 600)
              ], "tp" + i);
            })),
            stBx({ display: "flex", justifyContent: "space-between" }, [stTxt("v1.0 · 2026", "5.5px", P.sub), stTxt(v.touchpoints + " touchpoints", "5.5px", P.sub)])
          ]);
          return stCanvas(d[0], d[1], "#fafaf8", [inner], 10);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 品牌触点视觉板 brand-touchpoint-board ──
      "brand-touchpoint-board": {
        controls: [
          { key: "brandName", label: "品牌名", type: "text", placeholder: "例如：LUMEN 灯具" },
          { key: "grid", label: "面板排列", type: "segment", options: ["2×2 网格", "2×3 网格", "瀑布流"] },
          { key: "style", label: "视觉风格", type: "segment", options: ["摄影实拍", "三维渲染", "平面样机"] },
          { key: "paletteMode", label: "配色逻辑", type: "segment", options: ["单色贯穿", "双色交替", "场景渐变"] },
          { key: "accent", label: "贯穿主色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "玫红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "labels", label: "触点标签", type: "switch" },
          { key: "unifyNote", label: "规范注释", type: "switch" },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["16:9", "4:3", "1:1"] }
        ],
        defaults: { brandName: "LUMEN", grid: "2×3 网格", style: "摄影实拍", paletteMode: "单色贯穿", accent: "amber", labels: true, unifyNote: true, ratio: "16:9" },
        presets: [
          { name: "灯具矩阵", icon: "💡", patch: { brandName: "LUMEN", grid: "2×3 网格", style: "摄影实拍", paletteMode: "单色贯穿", accent: "amber" } },
          { name: "香氛空间", icon: "🕯️", patch: { brandName: "NOIR", grid: "2×2 网格", style: "三维渲染", paletteMode: "场景渐变", accent: "violet" } },
          { name: "户外快闪", icon: "🏕️", patch: { brandName: "WILD", grid: "瀑布流", style: "摄影实拍", paletteMode: "双色交替", accent: "emerald", ratio: "4:3" } },
          { name: "极简平面", icon: "◽", patch: { brandName: "OKTA", grid: "2×2 网格", style: "平面样机", paletteMode: "单色贯穿", accent: "blue", unifyNote: false } },
          { name: "咖啡全套", icon: "☕", patch: { brandName: "BEAN", grid: "2×3 网格", style: "摄影实拍", paletteMode: "双色交替", accent: "rose" } }
        ],
        synopsis: function (v) { return (v.brandName || "BRAND") + " · " + v.grid; },
        compose: function (v) {
          var G_EN = { "2×2 网格": "a clean 2x2 grid of four equal panels", "2×3 网格": "a 2x3 grid of six equal panels", "瀑布流": "a masonry waterfall layout" };
          var S_EN = { "摄影实拍": "photorealistic photography mockups", "三维渲染": "Cinema-4D-style 3D renders", "平面样机": "flat vector mockups" };
          var PA_EN = { "单色贯穿": "one color carried through every panel", "双色交替": "two colors alternating between panels", "场景渐变": "a scene-gradient shifting across panels" };
          var n = v.grid === "2×2 网格" ? 4 : v.grid === "2×3 网格" ? 6 : 5;
          var en = "Brand touchpoint board for \"" + (v.brandName || "BRAND") + "\": " + (G_EN[v.grid] || "grid layout") + " showing " + n + " branded touchpoints"
            + " (" + (S_EN[v.style] || "mockups") + ") — storefront, packaging, stationery, uniform, signage and social among them"
            + ", " + (PA_EN[v.paletteMode] || "unified color") + " with " + v.accent + " as the through-line"
            + (v.labels ? ", small caption label under each panel naming the touchpoint" : "")
            + (v.unifyNote ? ", margin notes describing the shared grid/typography rules" : "")
            + ", consistent lighting and camera logic across all panels, brand name \"" + (v.brandName || "BRAND") + "\" spelled exactly, " + v.ratio + " board.";
          var zh = "品牌触点视觉板：「" + (v.brandName || "BRAND") + "」，" + v.grid + "排列，" + n + " 个品牌触点（" + v.style + "）——门头、包装、文具、工服、标识与社媒等，"
            + v.paletteMode + "、" + v.accent + "贯穿主色"
            + (v.labels ? "，每格下方触点小标签" : "")
            + (v.unifyNote ? "，边注说明共享网格与字体规范" : "")
            + "，所有面板光照与镜头逻辑一致，品牌名严格拼写为「" + (v.brandName || "BRAND") + "」，" + v.ratio + " 展板。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["16:9"];
          var ac = ACCENTS[v.accent];
          var P = stPal(false);
          var cols = v.grid === "2×2 网格" ? 2 : 3;
          var rows = v.grid === "2×2 网格" ? 2 : 2;
          var TPS = [["🏪", "门头"], ["📦", "包装"], ["✉️", "文具"], ["👕", "工服"], ["🪧", "标识"], ["📱", "社媒"]];
          var cells = [];
          var count = cols * rows;
          for (var i = 0; i < count; i++) cells.push(i);
          var cellBg = function (i) {
            if (v.paletteMode === "单色贯穿") return "linear-gradient(135deg," + ac + "22,#ffffff)";
            if (v.paletteMode === "双色交替") return i % 2 === 0 ? "linear-gradient(135deg," + ac + "30,#ffffff)" : "linear-gradient(135deg,#ffffff," + ac + "18)";
            var a1 = (i / Math.max(1, count - 1)) * 100;
            return "linear-gradient(135deg," + ac + "44 " + a1 + "%,#ffffff)";
          };
          var styleFx = v.style === "三维渲染" ? { boxShadow: "inset 0 -14px 20px rgba(15,23,42,.12)" } : v.style === "平面样机" ? { boxShadow: "none" } : { boxShadow: "0 4px 10px rgba(15,23,42,.10)" };
          var grid = stBx({ flex: 1, display: "grid", gridTemplateColumns: "repeat(" + cols + ",1fr)", gridTemplateRows: "repeat(" + rows + ",1fr)", gap: 7, padding: "2px 0" }, cells.map(function (i) {
            var tp = TPS[i % TPS.length];
            return stBx(Object.assign({ borderRadius: 8, border: "1px solid " + P.line, background: cellBg(i), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 5, overflow: "hidden", position: "relative" }, styleFx), [
              stTxt(tp[0], "19px"),
              v.labels ? stTxt(tp[1], "6.5px", P.text, 700) : null,
              stTxt(v.brandName || "BRAND", "6px", ac, 900, { letterSpacing: ".16em" })
            ], "c" + i);
          }));
          var inner = stBx({ height: "100%", background: "#fbfaf8", display: "flex", flexDirection: "column", padding: 12, gap: 6 }, [
            stBx({ display: "flex", justifyContent: "space-between", alignItems: "baseline" }, [
              stTxt((v.brandName || "BRAND") + " · TOUCHPOINTS", "9px", P.text, 900, { letterSpacing: ".14em" }),
              stTxt(v.grid + " · " + v.paletteMode, "6px", P.sub)
            ]),
            grid,
            v.unifyNote ? stBx({ display: "flex", gap: 8, borderTop: "1px dashed " + P.line, paddingTop: 5 }, [
              stTxt("规范：", "6px", ac, 800),
              stTxt("统一网格 8pt · 字体 Fei/Inter · 圆角 8 · 留白 ≥ 12", "6px", P.sub)
            ]) : null
          ]);
          return stCanvas(d[0], d[1], "#fbfaf8", [inner], 10);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 建筑与空间 architecture-space ──
      "architecture-space": {
        controls: [
          { key: "space", label: "空间类型", type: "select", options: ["悬崖住宅", "美术馆", "图书馆", "滨水咖啡馆", "庭院茶室", "垂直中庭"] },
          { key: "view", label: "视角", type: "segment", options: ["广角室内", "室外全景", "鸟瞰轴测", "细节特写"] },
          { key: "material1", label: "主材质", type: "select", options: ["清水混凝土", "暖色木饰面", "黑钢框架", "夯土墙", "玻璃幕墙"] },
          { key: "material2", label: "辅材质", type: "select", options: ["米色石材", "金属网", "竹格栅", "水磨石", "木质百叶"] },
          { key: "lightMode", label: "光线时刻", type: "segment", options: ["晨光侧照", "正午强光", "黄昏暖光", "夜景灯光"] },
          { key: "people", label: "人物比例参考", type: "switch" },
          { key: "scaleNote", label: "尺度标注", type: "switch" },
          { key: "accent", label: "强调色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "玫红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["16:9", "3:2", "4:3"] }
        ],
        defaults: { space: "悬崖住宅", view: "广角室内", material1: "清水混凝土", material2: "米色石材", lightMode: "黄昏暖光", people: true, scaleNote: false, accent: "amber", ratio: "16:9" },
        presets: [
          { name: "悬崖之家", icon: "🏔️", patch: { space: "悬崖住宅", view: "广角室内", material1: "清水混凝土", material2: "米色石材", lightMode: "黄昏暖光", accent: "amber" } },
          { name: "白盒美术馆", icon: "🏛️", patch: { space: "美术馆", view: "室外全景", material1: "清水混凝土", material2: "玻璃幕墙", lightMode: "正午强光", accent: "blue", scaleNote: true } },
          { name: "书之峡谷", icon: "📚", patch: { space: "图书馆", view: "鸟瞰轴测", material1: "暖色木饰面", material2: "竹格栅", lightMode: "晨光侧照", accent: "emerald" } },
          { name: "滨水咖啡", icon: "🌊", patch: { space: "滨水咖啡馆", view: "广角室内", material1: "黑钢框架", material2: "木质百叶", lightMode: "黄昏暖光", accent: "rose", people: true } },
          { name: "庭院茶室", icon: "🍵", patch: { space: "庭院茶室", view: "细节特写", material1: "夯土墙", material2: "水磨石", lightMode: "晨光侧照", accent: "violet" } }
        ],
        synopsis: function (v) { return v.space + " · " + v.view; },
        compose: function (v) {
          var SP_EN = { "悬崖住宅": "a cliffside residence", "美术馆": "an art museum", "图书馆": "a library hall", "滨水咖啡馆": "a waterfront cafe", "庭院茶室": "a courtyard tea house", "垂直中庭": "a vertical atrium" };
          var VI_EN = { "广角室内": "wide-angle interior view", "室外全景": "exterior establishing panorama", "鸟瞰轴测": "bird's-eye axonometric", "细节特写": "close-up detail shot" };
          var M1_EN = { "清水混凝土": "board-formed concrete", "暖色木饰面": "warm wood paneling", "黑钢框架": "black steel frame", "夯土墙": "rammed-earth walls", "玻璃幕墙": "glass curtain wall" };
          var M2_EN = { "米色石材": "beige stonework", "金属网": "metal mesh", "竹格栅": "bamboo louvers", "水磨石": "terrazzo", "木质百叶": "timber shutters" };
          var LI_EN = { "晨光侧照": "morning side light", "正午强光": "harsh noon sun", "黄昏暖光": "golden dusk glow", "夜景灯光": "night architectural lighting" };
          var en = "Architectural visualization of " + (SP_EN[v.space] || "a space") + ", " + (VI_EN[v.view] || "interior view")
            + ", primary material " + (M1_EN[v.material1] || v.material1) + " paired with " + (M2_EN[v.material2] || v.material2)
            + ", " + (LI_EN[v.lightMode] || "natural light") + ", " + v.accent + " accent detail"
            + (v.people ? ", one or two human figures for scale" : "")
            + (v.scaleNote ? ", thin dimension/scale annotations" : "")
            + ", physically accurate lighting and reflections, ultra-sharp linework where structure meets material, professional archviz quality, " + v.ratio + " format.";
          var zh = "建筑空间可视化：" + v.space + "，" + v.view + "，主材质" + v.material1 + "搭配" + v.material2
            + "，" + v.lightMode + "，" + v.accent + "点缀细节"
            + (v.people ? "，一两个人物作比例参考" : "")
            + (v.scaleNote ? "，细线尺度标注" : "")
            + "，物理准确的光照与反射、结构与材质交界处锐利清晰、专业建筑表现级质量，" + v.ratio + " 画幅。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["16:9"];
          var ac = ACCENTS[v.accent];
          var M1 = { "清水混凝土": "#b8b4ac", "暖色木饰面": "#c99a6b", "黑钢框架": "#3a3f46", "夯土墙": "#c4a484", "玻璃幕墙": "#a8c4d4" }[v.material1] || "#b8b4ac";
          var M2 = { "米色石材": "#e6ded0", "金属网": "#9aa4ae", "竹格栅": "#d4b483", "水磨石": "#d8d4cc", "木质百叶": "#c9a06b" }[v.material2] || "#e6ded0";
          var skies = {
            "晨光侧照": "linear-gradient(180deg,#cfe0ec 0%,#f2e5cf 100%)",
            "正午强光": "linear-gradient(180deg,#9cc3e8 0%,#e8ecf0 100%)",
            "黄昏暖光": "linear-gradient(180deg,#e8b27a 0%,#8a6a8e 100%)",
            "夜景灯光": "linear-gradient(180deg,#0e1a30 0%,#1e3050 100%)"
          };
          var night = v.lightMode === "夜景灯光";
          var winGlow = night ? ac + "cc" : ac + "44";
          var isInterior = v.view === "广角室内" || v.view === "细节特写";
          var body = null;
          if (v.view === "鸟瞰轴测") {
            body = stBx({ flex: 1, display: "flex", alignItems: "flex-end", justifyContent: "center", padding: "8px 14px 14px" }, [
              stBx({ width: "86%", height: "82%", background: M1, borderRadius: "4px 4px 0 0", position: "relative", transform: "skewX(-14deg)", boxShadow: "6px 6px 0 " + M2 }, [
                [0, 1, 2].map(function (i) {
                  return stBx({ position: "absolute", left: 12 + i * 56, top: 10, width: 34, height: 22, background: winGlow, borderRadius: 2 }, [], "w" + i);
                })
              ])
            ]);
          } else if (isInterior) {
            body = stBx({ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }, [
              stBx({ height: "58%", background: skies[v.lightMode] || skies["黄昏暖光"], position: "relative", display: "flex", alignItems: "flex-end", justifyContent: "center" }, [
                stBx({ width: 120, height: "70%", background: winGlow, borderRadius: "40% 40% 0 0 / 22% 22% 0 0", opacity: .9 }),
                stBx({ position: "absolute", left: "8%", bottom: 0, width: 26, height: "78%", background: M2, opacity: .85, borderRadius: 2 })
              ]),
              stBx({ flex: 1, background: M1, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }, [
                stBx({ width: 70, height: 5, background: M2, borderRadius: 3 }),
                stBx({ width: 40, height: 5, background: M2, borderRadius: 3, opacity: .7 })
              ])
            ]);
          } else {
            body = stBx({ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }, [
              stBx({ height: "46%", background: skies[v.lightMode] || skies["黄昏暖光"] }),
              stBx({ flex: 1, background: M1, display: "flex", alignItems: "center", justifyContent: "center" }, [
                stBx({ width: "56%", height: "58%", background: winGlow, borderRadius: 3, border: v.material1 === "黑钢框架" ? "4px solid #2a2e34" : "2px solid " + M2 })
              ]),
              stBx({ height: 10, background: M2 })
            ]);
          }
          var inner = stBx({ height: "100%", display: "flex", flexDirection: "column", position: "relative", background: night ? "#101823" : "#eef0f2" }, [
            body,
            v.people ? stBx({ position: "absolute", right: 22, bottom: 16, display: "flex", alignItems: "flex-end", gap: 2 }, [
              stBx({ width: 5, height: 14, borderRadius: 3, background: "#2a3648" }),
              stBx({ width: 3, height: 3, borderRadius: "50%", background: "#2a3648", marginBottom: -1 })
            ]) : null,
            v.scaleNote ? stBx({ position: "absolute", left: 14, bottom: 14, display: "flex", alignItems: "center", gap: 4 }, [
              stBx({ width: 44, height: 1, background: "#2a3648" }),
              stBx({ width: 1, height: 6, background: "#2a3648" }),
              stTxt("6 m", "6px", "#2a3648", 700)
            ]) : null
          ]);
          return stCanvas(d[0], d[1], night ? "#101823" : "#eef0f2", [inner], 8);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 写实摄影 realistic-photography ──
      "realistic-photography": {
        controls: [
          { key: "genre", label: "摄影题材", type: "select", options: ["街头纪实", "人像特写", "自然风光", "静物小品", "运动瞬间", "夜生活"] },
          { key: "camera", label: "机位/镜头", type: "segment", options: ["眼平 35mm", "低角度 24mm", "长焦 85mm", "俯拍 50mm"] },
          { key: "lighting", label: "光源", type: "segment", options: ["自然日光", "窗边柔光", "街灯霓虹", "黄金时刻"] },
          { key: "motion", label: "动态表现", type: "segment", options: ["凝固瞬间", "轻微拖影", "追随摇拍"] },
          { key: "grain", label: "胶片颗粒", type: "switch" },
          { key: "flaws", label: "真实瑕疵", type: "switch" },
          { key: "depth", label: "景深", type: "segment", options: ["浅景深", "中等", "全景深"] },
          { key: "accent", label: "色调倾向", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "冷蓝" }, { v: "violet", c: "#8b5cf6", n: "紫调" },
            { v: "emerald", c: "#10b981", n: "青绿" }, { v: "rose", c: "#f43f5e", n: "暖红" },
            { v: "amber", c: "#f59e0b", n: "暖黄" }
          ] },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["3:2", "4:3", "16:9", "1:1"] }
        ],
        defaults: { genre: "街头纪实", camera: "眼平 35mm", lighting: "自然日光", motion: "凝固瞬间", grain: true, flaws: true, depth: "中等", accent: "amber", ratio: "3:2" },
        presets: [
          { name: "扫街日记", icon: "🚶", patch: { genre: "街头纪实", camera: "眼平 35mm", lighting: "自然日光", accent: "amber", grain: true } },
          { name: "霓虹雨夜", icon: "🌃", patch: { genre: "夜生活", camera: "眼平 35mm", lighting: "街灯霓虹", motion: "轻微拖影", accent: "violet", flaws: true } },
          { name: "窗边少女", icon: "🪟", patch: { genre: "人像特写", camera: "长焦 85mm", lighting: "窗边柔光", depth: "浅景深", accent: "rose" } },
          { name: "山野晨雾", icon: "🌄", patch: { genre: "自然风光", camera: "低角度 24mm", lighting: "黄金时刻", depth: "全景深", accent: "emerald", grain: false } },
          { name: "冲刺终点", icon: "🏁", patch: { genre: "运动瞬间", camera: "俯拍 50mm", motion: "追随摇拍", depth: "浅景深", accent: "blue" } }
        ],
        synopsis: function (v) { return v.genre + " · " + v.lighting; },
        compose: function (v) {
          var G_EN = { "街头纪实": "candid street photography", "人像特写": "an intimate portrait close-up", "自然风光": "a natural landscape", "静物小品": "a still-life vignette", "运动瞬间": "a frozen sports moment", "夜生活": "nightlife scene" };
          var C_EN = { "眼平 35mm": "eye-level 35mm lens", "低角度 24mm": "low-angle 24mm wide", "长焦 85mm": "85mm telephoto", "俯拍 50mm": "overhead 50mm" };
          var LI_EN = { "自然日光": "natural daylight", "窗边柔光": "soft window light", "街灯霓虹": "street-lamp neon", "黄金时刻": "golden hour glow" };
          var M_EN = { "凝固瞬间": "frozen crisp action", "轻微拖影": "slight motion blur", "追随摇拍": "panning motion streaks" };
          var D_EN = { "浅景深": "shallow depth of field with creamy bokeh", "中等": "moderate depth of field", "全景深": "deep focus throughout" };
          var en = "Photorealistic " + (G_EN[v.genre] || "photograph") + ", shot on a " + (C_EN[v.camera] || "35mm lens")
            + ", " + (LI_EN[v.lighting] || "natural light") + ", " + (M_EN[v.motion] || "crisp") + ", " + (D_EN[v.depth] || "moderate depth")
            + (v.grain ? ", subtle film grain" : ", clean digital rendering")
            + (v.flaws ? ", believable imperfections (skin texture, dust, asymmetric details) — nothing staged or glossy" : "")
            + ", " + v.accent + "-leaning color grade, documentary authenticity, " + v.ratio + " frame.";
          var zh = "写实摄影：" + v.genre + "，" + v.camera + "机位，" + v.lighting + "，" + v.motion + "，" + v.depth
            + (v.grain ? "，细腻胶片颗粒" : "，干净数字渲染")
            + (v.flaws ? "，可信小瑕疵（皮肤纹理/灰尘/不对称细节），避免摆拍与广告棚拍感" : "")
            + "，" + v.accent + "色倾向调色，纪实真实感，" + v.ratio + " 画幅。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["3:2"];
          var ac = ACCENTS[v.accent];
          var P = stPal(false);
          var SCENE = {
            "街头纪实": "linear-gradient(180deg,#c9d4e2 0%,#8d99ab 46%,#5d6675 47%,#3f4652 100%)",
            "人像特写": "linear-gradient(135deg," + ac + "44,#f0e2d8)",
            "自然风光": "linear-gradient(180deg,#bcd9e8 0%,#e8e0c8 55%,#7a8a6a 100%)",
            "静物小品": "linear-gradient(135deg,#e8e0d0,#c9b8a2)",
            "运动瞬间": "linear-gradient(180deg,#d8dbe2 0%,#8f979f 60%,#4a5158 100%)",
            "夜生活": "linear-gradient(160deg,#1a1430 0%,#2d1b4e 55%,#0e0a1e 100%)"
          };
          var ICON = { "街头纪实": "🚶", "人像特写": "🧑", "自然风光": "🏞️", "静物小品": "🏺", "运动瞬间": "🏃", "夜生活": "🌃" };
          var blur = v.motion === "轻微拖影" ? "blur(1.2px)" : v.motion === "追随摇拍" ? "blur(0.6px)" : "none";
          var focus = v.depth === "浅景深" ? { filter: blur + " blur(0px)" } : { filter: blur };
          var dof = v.depth === "浅景深" ? { boxShadow: "inset 0 0 42px 14px rgba(255,255,255,.16)" } : {};
          var grainBg = v.grain ? "repeating-conic-gradient(rgba(255,255,255,.05) 0% 25%,rgba(0,0,0,.05) 0% 50%) 0 0/3px 3px" : "none";
          var vignette = v.flaws ? "radial-gradient(120% 100% at 50% 45%,transparent 62%,rgba(10,12,18,.34) 100%)" : "none";
          var cam = v.camera.startsWith("低角度") ? { bottom: "-4%" } : v.camera.startsWith("俯拍") ? { top: "-4%" } : {};
          var inner = stBx({ height: "100%", position: "relative", background: SCENE[v.genre] || SCENE["街头纪实"], overflow: "hidden" }, [
            stBx(Object.assign({ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", fontSize: "44px", transition: "all .25s" }, focus, cam), [ICON[v.genre] || "📷"]),
            v.flaws ? stBx({ position: "absolute", inset: 0, background: vignette }) : null,
            v.grain ? stBx({ position: "absolute", inset: 0, background: grainBg, opacity: .5 }) : null,
            v.depth === "浅景深" ? stBx(Object.assign({ position: "absolute", inset: 0, pointerEvents: "none" }, dof)) : null,
            stBx({ position: "absolute", left: 10, top: 10, display: "flex", alignItems: "center", gap: 4 }, [
              stBx({ width: 14, height: 10, borderRadius: 2, border: "1.5px solid rgba(255,255,255,.85)" }, []),
              stTxt(v.camera.split(" ")[1] || "35mm", "6px", "#ffffffcc", 700)
            ]),
            stBx({ position: "absolute", right: 10, bottom: 8, display: "flex", gap: 6 }, [
              stTxt("f/1.8", "5.5px", "#ffffffaa"),
              stTxt("1/" + (v.motion === "凝固瞬间" ? 1000 : v.motion === "轻微拖影" ? 60 : 15), "5.5px", "#ffffffaa"),
              stTxt("ISO " + (v.grain ? 800 : 100), "5.5px", "#ffffffaa")
            ])
          ]);
          return stCanvas(d[0], d[1], SCENE[v.genre] || "#8d99ab", [inner], 4);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 街头意外瞬间摄影 street-accident-moment ──
      "street-accident-moment": {
        controls: [
          { key: "moment", label: "意外瞬间", type: "select", options: ["咖啡泼洒", "风吹裙摆", "气球飞走", "水洼溅起", "鸽子惊起", "纸片纷飞"] },
          { key: "camHeight", label: "机位高度", type: "segment", options: ["腰部平拍", "高角度俯拍", "贴地仰拍"] },
          { key: "lens", label: "镜头", type: "segment", options: ["28mm 广角", "50mm 标准", "135mm 长焦"] },
          { key: "streetBg", label: "街景环境", type: "select", options: ["清晨市场", "十字路口", "老城窄巷", "地铁站口", "雨天人行道"] },
          { key: "freeze", label: "瞬间凝固程度", type: "range", min: 1, max: 3, step: 1, ticks: ["高速凝固", "临界拖影", "长曝虚化"] },
          { key: "bystanders", label: "路人反应", type: "switch" },
          { key: "candidNote", label: "抓拍感约束", type: "switch" },
          { key: "accent", label: "色调倾向", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "冷蓝" }, { v: "violet", c: "#8b5cf6", n: "紫调" },
            { v: "emerald", c: "#10b981", n: "青绿" }, { v: "rose", c: "#f43f5e", n: "暖红" },
            { v: "amber", c: "#f59e0b", n: "暖黄" }
          ] },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["3:2", "4:3", "16:9"] }
        ],
        defaults: { moment: "咖啡泼洒", camHeight: "腰部平拍", lens: "50mm 标准", streetBg: "十字路口", freeze: 2, bystanders: true, candidNote: true, accent: "amber", ratio: "3:2" },
        presets: [
          { name: "泼洒的拿铁", icon: "☕", patch: { moment: "咖啡泼洒", streetBg: "清晨市场", freeze: 2, accent: "amber" } },
          { name: "狂风时刻", icon: "🍃", patch: { moment: "风吹裙摆", streetBg: "地铁站口", freeze: 3, accent: "blue", lens: "135mm 长焦" } },
          { name: "气球逃亡", icon: "🎈", patch: { moment: "气球飞走", streetBg: "老城窄巷", freeze: 1, accent: "rose", camHeight: "高角度俯拍" } },
          { name: "水洼爆裂", icon: "💧", patch: { moment: "水洼溅起", streetBg: "雨天人行道", freeze: 1, accent: "violet", lens: "28mm 广角" } },
          { name: "鸽群惊起", icon: "🕊️", patch: { moment: "鸽子惊起", streetBg: "十字路口", freeze: 2, accent: "emerald", bystanders: true } }
        ],
        synopsis: function (v) { return v.moment + " · " + v.streetBg; },
        compose: function (v) {
          var M_EN = { "咖啡泼洒": "coffee splashing mid-air from a dropped cup", "风吹裙摆": "a dress caught by a gust of wind", "气球逃亡": "a bunch of balloons escaping upward", "水洼溅起": "a puddle exploding under a footstep", "鸽子惊起": "pigeons bursting into flight", "纸片纷飞": "papers scattering in the air" };
          var C_EN = { "腰部平拍": "waist-level candid angle", "高角度俯拍": "high overlooking angle", "贴地仰拍": "ground-level low angle" };
          var L_EN = { "28mm 广角": "28mm wide", "50mm 标准": "50mm standard", "135mm 长焦": "135mm telephoto compression" };
          var S_EN = { "清晨市场": "an early-morning market", "十字路口": "a busy crossing", "老城窄巷": "an old-town alley", "地铁站口": "a subway exit", "雨天人行道": "a rainy sidewalk" };
          var F_EN = { 1: "high-speed frozen droplets", 2: "critical half-frozen motion with edge blur", 3: "long-exposure streaks" };
          var en = "Candid street photograph capturing " + (M_EN[v.moment] || "an unexpected street moment") + " in " + (S_EN[v.streetBg] || "a street")
            + ", " + (C_EN[v.camHeight] || "waist-level") + " on a " + (L_EN[v.lens] || "50mm") + ", " + (F_EN[v.freeze] || "half-frozen motion")
            + (v.bystanders ? ", blurred bystanders reacting at the edges" : "")
            + (v.candidNote ? ", strictly un-posed: no eye contact with camera, no studio gloss, imperfect framing like a snatched decisive moment" : "")
            + ", " + v.accent + " color lean, reportage authenticity, " + v.ratio + " frame.";
          var zh = "街头抓拍：在" + v.streetBg + "捕捉" + v.moment + "的瞬间，" + v.camHeight + "、" + v.lens + "，" + (v.freeze === 1 ? "高速凝固液滴" : v.freeze === 3 ? "长曝拖影" : "临界半凝固+边缘拖影")
            + (v.bystanders ? "，边缘虚化的路人反应" : "")
            + (v.candidNote ? "，严格非摆拍：无镜头对视、无广告棚拍光、构图略带缺陷的抓拍感" : "")
            + "，" + v.accent + "色调倾向、纪实真实感，" + v.ratio + " 画幅。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["3:2"];
          var ac = ACCENTS[v.accent];
          var BG = {
            "清晨市场": "linear-gradient(180deg,#e8dcc8 0%,#c9a97e 58%,#8f7452 100%)",
            "十字路口": "linear-gradient(180deg,#c4cfdd 0%,#8d99ab 55%,#4a5158 100%)",
            "老城窄巷": "linear-gradient(90deg,#d8cbb8 0%,#a89880 60%,#6b5d4a 100%)",
            "地铁站口": "linear-gradient(180deg,#9aa8b8 0%,#5d6b7d 60%,#2e3742 100%)",
            "雨天人行道": "linear-gradient(180deg,#8a94a4 0%,#5a6678 55%,#39424e 100%)"
          };
          var MOTION_ICON = { "咖啡泼洒": "☕", "风吹裙摆": "🍃", "气球逃亡": "🎈", "水洼溅起": "💧", "鸽子惊起": "🕊️", "纸片纷飞": "📄" };
          var fx = v.freeze === 1 ? { filter: "none" } : v.freeze === 2 ? { filter: "blur(.8px)" } : { filter: "blur(2.2px)" };
          var camY = v.camHeight === "高角度俯拍" ? "38%" : v.camHeight === "贴地仰拍" ? "66%" : "50%";
          var bits = (v.moment === "鸽子惊起" ? ["🕊️", "🕊️", "🕊️"] : [MOTION_ICON[v.moment], MOTION_ICON[v.moment]]).map(function (ic, i) {
            return stBx({ position: "absolute", left: 30 + i * 26 + "%", top: (28 + i * 16) + "%", fontSize: 20 - i * 3, transform: "rotate(" + (i % 2 ? 14 : -12) + "deg)" }, [ic], "m" + i);
          });
          var inner = stBx({ height: "100%", position: "relative", background: BG[v.streetBg] || BG["十字路口"], overflow: "hidden" }, [
            stBx(Object.assign({ position: "absolute", left: "44%", top: camY, transform: "translate(-50%,-50%)", fontSize: "34px" }, fx), ["🚶"]),
            stBx({ position: "absolute", inset: 0 }, bits),
            v.bystanders ? stBx({ position: "absolute", left: 12, bottom: 10, display: "flex", gap: 8, opacity: .55, filter: "blur(1.4px)" }, ["🧍", "🧍‍♀️"].map(function (b, i) { return stBx({ fontSize: "17px" }, [b], "b" + i); })) : null,
            v.candidNote ? stBx({ position: "absolute", right: 9, top: 9, border: "1px solid rgba(255,255,255,.5)", borderRadius: 3, padding: "2px 5px", transform: "rotate(3deg)" }, [stTxt("AF-C · 连拍", "5px", "#ffffffcc", 700)]) : null,
            stBx({ position: "absolute", inset: 0, background: "radial-gradient(110% 90% at 42% " + camY + ",transparent 55%,rgba(8,10,16,.4) 100%)" })
          ]);
          return stCanvas(d[0], d[1], BG[v.streetBg] || "#8d99ab", [inner], 4);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 插画与艺术风格 illustration-art-style ──
      "illustration-art-style": {
        controls: [
          { key: "medium", label: "画种媒介", type: "select", options: ["扁平矢量插画", "水彩绘本", "哥特钢笔线", "厚涂油画", "日式浮世绘", "蜡笔童趣"] },
          { key: "subject", label: "主体内容", type: "text", placeholder: "例如：屋顶上的猫与月亮" },
          { key: "composition", label: "构图", type: "segment", options: ["中心对称", "对角线动势", "环形包围"] },
          { key: "palette", label: "配色", type: "segment", options: ["高饱和撞色", "低饱和灰调", "同色系渐变", "黑金"] },
          { key: "accent", label: "主色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "玫红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "brush", label: "笔触质感", type: "switch" },
          { key: "textureBg", label: "纸质纹理", type: "switch" },
          { key: "mood", label: "情绪", type: "segment", options: ["宁静", "神秘", "活泼", "忧郁"] },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["1:1", "3:4", "16:9"] }
        ],
        defaults: { medium: "水彩绘本", subject: "屋顶上的猫与月亮", composition: "中心对称", palette: "同色系渐变", accent: "violet", brush: true, textureBg: true, mood: "宁静", ratio: "1:1" },
        presets: [
          { name: "月夜屋顶", icon: "🌙", patch: { medium: "水彩绘本", subject: "屋顶上的猫与月亮", mood: "宁静", accent: "violet", palette: "同色系渐变" } },
          { name: "霓虹街角", icon: "🎭", patch: { medium: "扁平矢量插画", subject: "雨天便利店的霓虹倒影", mood: "神秘", accent: "rose", palette: "高饱和撞色", composition: "对角线动势" } },
          { name: "墨线怪谈", icon: "🖋️", patch: { medium: "哥特钢笔线", subject: "荆棘丛生的废弃钟楼", mood: "忧郁", accent: "blue", palette: "黑金", brush: true } },
          { name: "浮世绘浪", icon: "🌊", patch: { medium: "日式浮世绘", subject: "巨浪下的渔船与富士山", mood: "宁静", accent: "blue", palette: "同色系渐变", ratio: "16:9" } },
          { name: "蜡笔午后", icon: "🖍️", patch: { medium: "蜡笔童趣", subject: "开满向日葵的后院", mood: "活泼", accent: "amber", palette: "高饱和撞色", textureBg: true } }
        ],
        synopsis: function (v) { return (v.subject || "插画") + " · " + v.medium; },
        compose: function (v) {
          var M_EN = { "扁平矢量插画": "flat vector illustration", "水彩绘本": "watercolor storybook illustration", "哥特钢笔线": "gothic pen-and-ink linework", "厚涂油画": "impasto oil painting", "日式浮世绘": "ukiyo-e woodblock style", "蜡笔童趣": "crayon children illustration" };
          var C_EN = { "中心对称": "centered symmetrical composition", "对角线动势": "dynamic diagonal composition", "环形包围": "circular framing composition" };
          var PA_EN = { "高饱和撞色": "high-saturation clashing colors", "低饱和灰调": "desaturated muted tones", "同色系渐变": "analogous gradient palette", "黑金": "black and gold" };
          var MO_EN = { "宁静": "serene", "神秘": "mysterious", "活泼": "playful", "忧郁": "melancholic" };
          var en = (M_EN[v.medium] || "illustration") + " of \"" + (v.subject || "a subject") + "\""
            + ", " + (C_EN[v.composition] || "centered composition") + ", " + (PA_EN[v.palette] || "palette") + " with " + v.accent + " as the lead color, " + (MO_EN[v.mood] || "serene") + " mood"
            + (v.brush ? ", visible brush/craft texture" : ", smooth flat finish")
            + (v.textureBg ? ", paper-grain background" : "")
            + ", coherent light logic, finished gallery-grade artwork with intentional edge treatment, " + v.ratio + " format. Subject must read clearly at first glance.";
          var zh = v.medium + "：「" + (v.subject || "主体") + "」，" + v.composition + "，" + v.palette + "、" + v.accent + "主色，" + v.mood + "情绪"
            + (v.brush ? "，可见笔触/手作质感" : "，平滑均匀收面")
            + (v.textureBg ? "，纸质纹理背景" : "")
            + "，统一光逻辑、画廊级完成度与考究的边缘处理，" + v.ratio + " 画幅。主体一眼可读。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["1:1"];
          var ac = ACCENTS[v.accent];
          var dark = v.palette === "黑金";
          var P = dark ? { bg: "#12100c", text: "#f0e6d2", sub: "#a89a7c", line: "rgba(240,230,210,.2)" } : stPal(false);
          var sat = v.palette === "高饱和撞色" ? ["#f43f5e", "#3b82f6", "#f59e0b"] : v.palette === "低饱和灰调" ? ["#a8a29e", "#78716c", "#d6d3d1"] : v.palette === "黑金" ? ["#f0c75e", "#8a6d2f", "#3a2f18"] : [ac, ac + "88", ac + "44"];
          var medFx = {
            "扁平矢量插画": { borderRadius: 0 },
            "水彩绘本": { borderRadius: "30% 70% 70% 30% / 30% 30% 70% 70%", filter: "blur(.3px)" },
            "哥特钢笔线": { borderRadius: 0 },
            "厚涂油画": { borderRadius: "8%", filter: "contrast(1.1)" },
            "日式浮世绘": { borderRadius: 0 },
            "蜡笔童趣": { borderRadius: "14% 24% 18% 28%", filter: "saturate(1.15)" }
          }[v.medium] || {};
          var subjectIcon = { cat: "🐈", moon: "🌙" };
          var inner = stBx({ height: "100%", background: dark ? P.bg : "#f8f6f1", position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }, [
            v.textureBg ? stBx({ position: "absolute", inset: 0, background: "repeating-linear-gradient(31deg,rgba(120,110,90,.05) 0 2px,transparent 2px 4px)" }) : null,
            stBx(Object.assign({ position: "relative", width: "62%", aspectRatio: "1", background: "linear-gradient(135deg," + sat[0] + "," + sat[1] + " 62%," + sat[2] + ")", display: "flex", alignItems: "center", justifyContent: "center", border: v.medium === "哥特钢笔线" ? "2px solid " + (dark ? "#f0e6d2" : "#1d1a14") : "none", transform: v.composition === "对角线动势" ? "rotate(-8deg)" : v.composition === "环形包围" ? "rotate(0deg)" : "none", transition: "all .25s" }, medFx), [
              stBx({ fontSize: "38px", transform: "translateY(-4%)" }, ["🐈"]),
              v.mood === "神秘" ? stBx({ position: "absolute", right: "-8%", top: "-10%", fontSize: "16px" }, ["✦"]) : null,
              v.mood === "宁静" ? stBx({ position: "absolute", left: "-10%", bottom: "-8%", fontSize: "18px", opacity: .8 }, ["🌙"]) : null,
              v.mood === "活泼" ? stBx({ position: "absolute", right: "-12%", bottom: "-6%", fontSize: "14px" }, ["✿"]) : null,
              v.mood === "忧郁" ? stBx({ position: "absolute", left: "8%", top: "-14%", fontSize: "13px", opacity: .7 }, ["☂"]) : null
            ]),
            v.brush ? stBx({ position: "absolute", inset: 0, background: "radial-gradient(90% 80% at 50% 50%,transparent 60%,rgba(30,26,20,.14) 100%)" }) : null,
            stBx({ position: "absolute", left: 12, bottom: 10, right: 12, display: "flex", justifyContent: "space-between" }, [
              stTxt((v.subject || "").slice(0, 14), "6px", P.sub, 600),
              stTxt(v.medium, "6px", ac, 700)
            ])
          ]);
          return stCanvas(d[0], d[1], dark ? P.bg : "#f8f6f1", [inner], 6);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 角色设定表 character-design-sheet ──
      "character-design-sheet": {
        controls: [
          { key: "role", label: "角色定位", type: "select", options: ["赛博侦探", "废土机械师", "学院剑士", "深空领航员", "街头 DJ", "古镇药师"] },
          { key: "views", label: "视角数量", type: "range", min: 2, max: 5, step: 1, ticks: ["2", "3", "4", "5"] },
          { key: "renderStyle", label: "渲染风格", type: "segment", options: ["赛璐璐动画", "厚涂插画", "3D 皮克斯", "线稿设定"] },
          { key: "anchors", label: "身份锚点数", type: "range", min: 2, max: 5, step: 1, ticks: ["2", "3", "4", "5"] },
          { key: "turnaround", label: "转身序列", type: "switch" },
          { key: "expressions", label: "表情小图", type: "switch" },
          { key: "props", label: "道具展示", type: "switch" },
          { key: "accent", label: "主色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "玫红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["16:9", "4:3", "3:2"] }
        ],
        defaults: { role: "赛博侦探", views: 3, renderStyle: "赛璐璐动画", anchors: 4, turnaround: true, expressions: true, props: true, accent: "blue", ratio: "16:9" },
        presets: [
          { name: "雨夜侦探", icon: "🕵️", patch: { role: "赛博侦探", renderStyle: "赛璐璐动画", accent: "blue", views: 3, anchors: 4 } },
          { name: "废土工匠", icon: "🔧", patch: { role: "废土机械师", renderStyle: "厚涂插画", accent: "amber", views: 4, props: true } },
          { name: "星海领航", icon: "🚀", patch: { role: "深空领航员", renderStyle: "3D 皮克斯", accent: "violet", views: 3, expressions: true } },
          { name: "药庐传人", icon: "🌿", patch: { role: "古镇药师", renderStyle: "厚涂插画", accent: "emerald", views: 2, anchors: 3, turnaround: false } },
          { name: "地下节拍", icon: "🎧", patch: { role: "街头 DJ", renderStyle: "3D 皮克斯", accent: "rose", views: 4, props: true, expressions: true } }
        ],
        synopsis: function (v) { return v.role + " · " + v.views + " 视角"; },
        compose: function (v) {
          var R_EN = { "赛博侦探": "cyberpunk detective", "废土机械师": "wasteland mechanic", "学院剑士": "academy swordsman", "深空领航员": "deep-space navigator", "街头 DJ": "street DJ", "古镇药师": "old-town herbalist" };
          var ST_EN = { "赛璐璐动画": "cel-shaded anime style", "厚涂插画": "painterly impasto illustration", "3D 皮克斯": "Pixar-like 3D render", "线稿设定": "clean linework concept sheet" };
          var en = "Character design sheet of a " + (R_EN[v.role] || "character") + " in " + (ST_EN[v.renderStyle] || "cel style")
            + ": " + v.views + " consistent views" + (v.turnaround ? " including a front-side-back turnaround" : "") + " of the SAME character"
            + ", " + v.anchors + " identity anchors (face, hairstyle, signature garment, accessory) repeated identically in every view"
            + (v.expressions ? ", a row of 3 expression thumbnails" : "")
            + (v.props ? ", key props laid out beside the character" : "")
            + ", " + v.accent + " dominant palette, neutral sheet background with name label, consistent proportions across all views, " + v.ratio + " sheet.";
          var zh = "角色设定表：" + v.role + "，" + v.renderStyle + "风格，" + v.views + " 个同一角色的连续视角"
            + (v.turnaround ? "（含正面-侧面-背面转身序列）" : "")
            + "，" + v.anchors + " 个身份锚点（脸型/发型/标志性服装/配饰）在每个视角完全一致"
            + (v.expressions ? "，一排 3 个表情小图" : "")
            + (v.props ? "，角色旁陈列关键道具" : "")
            + "，" + v.accent + "主色、中性底色+名牌，各视角比例严格一致，" + v.ratio + " 展示表。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["16:9"];
          var ac = ACCENTS[v.accent];
          var P = stPal(false);
          var AVATARS = ["🕵️", "🔧", "⚔️", "🚀", "🎧", "🌿"];
          var ROLE_ICON = { "赛博侦探": "🕵️", "废土机械师": "🔧", "学院剑士": "⚔️", "深空领航员": "🚀", "街头 DJ": "🎧", "古镇药师": "🌿" };
          var anchorRows = [["face", "脸型"], ["hair", "发型"], ["garment", "标志服装"], ["accessory", "配饰"], ["gait", "体态"]].slice(0, v.anchors);
          var views = [];
          for (var i = 0; i < v.views; i++) views.push(i);
          var rot = function (i) { return v.turnaround ? (i === 0 ? "正面" : i === 1 ? "侧面" : i === 2 ? "背面" : "45°") : "视角 " + (i + 1); };
          var lineFx = v.renderStyle === "线稿设定" ? { border: "1.5px dashed " + P.line, background: "transparent" } : { background: "linear-gradient(180deg," + ac + "18,#ffffff)" };
          var inner = stBx({ height: "100%", background: "#f6f7f9", display: "flex", flexDirection: "column", padding: 12, gap: 8 }, [
            stBx({ display: "flex", justifyContent: "space-between", alignItems: "baseline" }, [
              stTxt(v.role + " · CHARACTER SHEET", "10px", P.text, 900),
              stTxt(v.renderStyle + " · " + v.views + " views", "6px", P.sub)
            ]),
            stBx({ flex: 1, display: "flex", gap: 7, alignItems: "stretch" }, views.map(function (i) {
              return stBx(Object.assign({ flex: 1, borderRadius: 9, border: "1px solid " + P.line, position: "relative", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }, lineFx), [
                stBx({ fontSize: "30px", transform: i === 1 ? "scaleX(-1)" : i === 2 ? "scale(-1)" : "none" }, [ROLE_ICON[v.role] || "🧑"]),
                stTxt(rot(i), "6.5px", P.text, 700),
                stBx({ width: "64%", height: 2.5, borderRadius: 2, background: ac, opacity: .6 })
              ], "v" + i);
            })),
            v.expressions ? stBx({ display: "flex", gap: 6, alignItems: "center" }, [
              stTxt("表情", "6px", P.sub, 700),
              ["😐", "😤", "🤨"].map(function (e, i) {
                return stBx({ width: 22, height: 22, borderRadius: "50%", border: "1px solid " + P.line, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px" }, [e], "e" + i);
              })
            ]) : null,
            v.props ? stBx({ display: "flex", gap: 6, alignItems: "center" }, [
              stTxt("道具", "6px", P.sub, 700),
              ["🔍", "💾", "🥃"].map(function (p, i) {
                return stBx({ width: 24, height: 18, borderRadius: 4, border: "1px solid " + P.line, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "9px" }, [p], "p" + i);
              })
            ]) : null,
            stBx({ display: "flex", gap: 6, flexWrap: "wrap" }, anchorRows.map(function (a, i) {
              return stBx({ display: "flex", gap: 4, alignItems: "center" }, [
                stBx({ width: 7, height: 7, borderRadius: "50%", background: ac }),
                stTxt(a[1], "6px", P.text, 600)
              ], "a" + i);
            })),
            stBx({ display: "flex", justifyContent: "space-between" }, [stTxt("同一角色 · 锚点一致", "5.5px", P.sub), stTxt(v.ratio, "5.5px", P.sub)])
          ]);
          return stCanvas(d[0], d[1], "#f6f7f9", [inner], 8);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 3D 收藏玩具 3d-collectible-toy ──
      "3d-collectible-toy": {
        controls: [
          { key: "character", label: "玩具原型", type: "select", options: ["宇航员小队", "招财猫机甲", "宇航柯基", "胶片相机精灵", "和果子精灵", "像素骑士"] },
          { key: "finish", label: "表面工艺", type: "segment", options: ["哑光 PVC", "珠光渐变", "金属电镀", "半透明果冻"] },
          { key: "scale", label: "收藏比例", type: "segment", options: ["1/12", "1/7", "Q 版大头"] },
          { key: "packaging", label: "包装盒", type: "switch" },
          { key: "base", label: "主题底座", type: "switch" },
          { key: "series", label: "系列盲盒感", type: "switch" },
          { key: "accent", label: "主色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "玫红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "lighting", label: "布光", type: "segment", options: ["棚拍三点光", "展柜顶光", "氛围逆光"] },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["1:1", "4:3", "3:4"] }
        ],
        defaults: { character: "宇航柯基", finish: "珠光渐变", scale: "Q 版大头", packaging: true, base: true, series: true, accent: "amber", lighting: "棚拍三点光", ratio: "1:1" },
        presets: [
          { name: "柯基远征", icon: "🐶", patch: { character: "宇航柯基", finish: "珠光渐变", accent: "amber", base: true } },
          { name: "招财机甲", icon: "🤖", patch: { character: "招财猫机甲", finish: "金属电镀", accent: "rose", lighting: "氛围逆光" } },
          { name: "果冻甜心", icon: "🍬", patch: { character: "和果子精灵", finish: "半透明果冻", accent: "violet", scale: "Q 版大头", packaging: true } },
          { name: "胶片之灵", icon: "📷", patch: { character: "胶片相机精灵", finish: "哑光 PVC", accent: "emerald", series: false } },
          { name: "像素骑士", icon: "🛡️", patch: { character: "像素骑士", finish: "金属电镀", accent: "blue", scale: "1/7", base: true, lighting: "展柜顶光" } }
        ],
        synopsis: function (v) { return v.character + " · " + v.finish; },
        compose: function (v) {
          var C_EN = { "宇航员小队": "an astronaut crew set", "招财猫机甲": "a lucky-cat mecha", "宇航柯基": "a space corgi", "胶片相机精灵": "a film-camera spirit", "和果子精灵": "a wagashi sweet spirit", "像素骑士": "a pixel knight" };
          var F_EN = { "哑光 PVC": "matte PVC finish", "珠光渐变": "pearlescent gradient finish", "金属电镀": "chrome electroplated finish", "半透明果冻": "translucent jelly finish" };
          var LI_EN = { "棚拍三点光": "studio three-point lighting", "展柜顶光": "display-case top light", "氛围逆光": "moody rim backlight" };
          var en = "Collectible designer toy render: " + (C_EN[v.character] || "a character toy") + " as a physical figure, " + (F_EN[v.finish] || "matte finish")
            + ", " + v.scale + " scale" + (v.base ? ", on a themed display base" : "") + (v.packaging ? ", shown beside its illustrated retail box" : "")
            + (v.series ? ", blind-box series feel with a small lineup hint" : "")
            + ", " + (LI_EN[v.lighting] || "studio lighting") + ", " + v.accent + " lead color, subtle subsurface scattering and material micro-details, product-photography realism, " + v.ratio + " frame.";
          var zh = "收藏级潮玩渲染：" + v.character + "实体手办，" + v.finish + "工艺，" + v.scale + "比例"
            + (v.base ? "，配主题展示底座" : "") + (v.packaging ? "，旁附插画零售包装盒" : "")
            + (v.series ? "，盲盒系列感（小阵容暗示）" : "")
            + "，" + v.lighting + "，" + v.accent + "主色，次表面散射与材质微细节，产品摄影级真实感，" + v.ratio + " 画幅。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["1:1"];
          var ac = ACCENTS[v.accent];
          var P = stPal(false);
          var ICON = { "宇航员小队": "👨‍🚀", "招财猫机甲": "🤖", "宇航柯基": "🐶", "胶片相机精灵": "📷", "和果子精灵": "🍡", "像素骑士": "🛡️" };
          var finishFx = {
            "哑光 PVC": { background: "linear-gradient(135deg," + ac + "dd," + ac + "99)" },
            "珠光渐变": { background: "linear-gradient(135deg," + ac + ",#f0abfc 60%,#67e8f9)" },
            "金属电镀": { background: "linear-gradient(135deg,#e2e8f0," + ac + " 50%,#1e293b)" },
            "半透明果冻": { background: "linear-gradient(135deg," + ac + "88," + ac + "33)", backdropFilter: "blur(1px)" }
          };
          var glow = v.lighting === "氛围逆光" ? "0 0 24px " + ac + "88" : v.lighting === "展柜顶光" ? "0 14px 22px rgba(15,23,42,.22)" : "0 8px 16px rgba(15,23,42,.2)";
          var headScale = v.scale === "Q 版大头" ? 1.25 : 1;
          var inner = stBx({ height: "100%", background: "linear-gradient(180deg,#f4f6f9,#e8ecf1)", position: "relative", display: "flex", alignItems: "flex-end", justifyContent: "center", overflow: "hidden" }, [
            stBx({ position: "absolute", left: "50%", top: "34%", transform: "translate(-50%,-50%) scale(" + headScale + ")", fontSize: "46px", filter: "drop-shadow(" + glow + ")", transition: "all .25s" }, [ICON[v.character] || "🧸"]),
            v.lighting === "棚拍三点光" ? stBx({ position: "absolute", left: "18%", top: "12%", width: 30, height: 30, borderRadius: "50%", background: "radial-gradient(circle,#ffffffcc,transparent 70%)" }) : null,
            v.base ? stBx({ position: "absolute", bottom: 14, width: "46%", height: 12, borderRadius: "50%", background: "linear-gradient(180deg," + ac + "44," + ac + "22)", border: "1px solid " + ac + "55", boxShadow: "0 3px 8px rgba(15,23,42,.12)" }, [
              stBx({ position: "absolute", left: "50%", top: -3, transform: "translateX(-50%)", width: 10, height: 4, borderRadius: 2, background: ac })
            ]) : null,
            v.packaging ? stBx({ position: "absolute", left: 12, bottom: 14, width: 52, height: 74, borderRadius: 5, background: "linear-gradient(180deg,#ffffff,#f1f3f6)", border: "1px solid " + P.line, boxShadow: "2px 3px 8px rgba(15,23,42,.12)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4 }, [
              stTxt(ICON[v.character] || "🧸", "15px"),
              stBar("70%", 3, ac),
              stTxt("BLIND BOX", "4.5px", P.sub, 800, { letterSpacing: ".12em" })
            ]) : null,
            v.series ? stBx({ position: "absolute", right: 12, top: 12, display: "flex", gap: 3 }, [0, 1, 2, 3].map(function (i) {
              return stBx({ width: 13, height: 13, borderRadius: 4, background: i === 0 ? ac : "#ffffff", border: "1px solid " + (i === 0 ? ac : P.line), display: "flex", alignItems: "center", justifyContent: "center", fontSize: "7px" }, [i === 3 ? "?" : null], "s" + i);
            })) : null,
            stBx({ position: "absolute", right: 12, bottom: 10, textAlign: "right" }, [
              stTxt(v.character + " · " + v.scale, "6px", P.text, 700),
              stTxt(v.finish + " · " + v.lighting, "5.5px", P.sub)
            ])
          ]);
          return stCanvas(d[0], d[1], "#eef1f5", [inner], 10);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 场景叙事 scene-storytelling ──
      "scene-storytelling": {
        controls: [
          { key: "who", label: "人物", type: "text", placeholder: "例如：老钟表匠与孙女" },
          { key: "where", label: "地点", type: "select", options: ["阁楼工坊", "末班地铁", "灯塔顶端", "战后书店", "深夜面馆", "飞船观察舱"] },
          { key: "when", label: "时间", type: "segment", options: ["黎明", "黄昏", "深夜", "雨后午后"] },
          { key: "conflict", label: "叙事冲突", type: "select", options: ["告别在即", "意外发现", "无声守护", "重逢迟疑", "托付重任"] },
          { key: "emotion", label: "情绪基调", type: "segment", options: ["温暖", "怅然", "紧张", "静谧"] },
          { key: "camera", label: "机位", type: "segment", options: ["过肩镜头", "全景舞台", "特写手部", "低角度仰视"] },
          { key: "storyDetail", label: "叙事细节层", type: "switch" },
          { key: "accent", label: "色调", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "冷蓝" }, { v: "violet", c: "#8b5cf6", n: "紫调" },
            { v: "emerald", c: "#10b981", n: "青绿" }, { v: "rose", c: "#f43f5e", n: "暖红" },
            { v: "amber", c: "#f59e0b", n: "暖黄" }
          ] },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["16:9", "3:2", "4:3"] }
        ],
        defaults: { who: "老钟表匠与孙女", where: "阁楼工坊", when: "黄昏", conflict: "托付重任", emotion: "温暖", camera: "过肩镜头", storyDetail: true, accent: "amber", ratio: "16:9" },
        presets: [
          { name: "钟表交接", icon: "⏰", patch: { who: "老钟表匠与孙女", where: "阁楼工坊", when: "黄昏", conflict: "托付重任", emotion: "温暖", accent: "amber" } },
          { name: "末班车票", icon: "🚇", patch: { who: "赶末班车的恋人", where: "末班地铁", when: "深夜", conflict: "告别在即", emotion: "怅然", accent: "blue", camera: "过肩镜头" } },
          { name: "灯塔信笺", icon: "🗼", patch: { who: "守塔人与漂流瓶", where: "灯塔顶端", when: "黎明", conflict: "意外发现", emotion: "静谧", accent: "violet", camera: "全景舞台" } },
          { name: "书店暗号", icon: "📚", patch: { who: "抵抗军信使与店主", where: "战后书店", when: "雨后午后", conflict: "无声守护", emotion: "紧张", accent: "emerald" } },
          { name: "观察舱告白", icon: "🚢", patch: { who: "领航员与休眠者", where: "飞船观察舱", when: "深夜", conflict: "重逢迟疑", emotion: "怅然", accent: "rose", camera: "特写手部" } }
        ],
        synopsis: function (v) { return (v.who || "人物") + " · " + v.where; },
        compose: function (v) {
          var W_EN = { "阁楼工坊": "an attic workshop", "末班地铁": "the last metro train", "灯塔顶端": "a lighthouse top", "战后书店": "a post-war bookstore", "深夜面馆": "a midnight noodle bar", "飞船观察舱": "a starship observation deck" };
          var T_EN = { "黎明": "at dawn", "黄昏": "at dusk", "深夜": "late at night", "雨后午后": "on a rain-washed afternoon" };
          var C_EN = { "告别在即": "an imminent farewell", "意外发现": "an unexpected discovery", "无声守护": "silent protection", "重逢迟疑": "a hesitant reunion", "托付重任": "passing on a duty" };
          var E_EN = { "温暖": "warm", "怅然": "wistful", "紧张": "tense", "静谧": "serene" };
          var CA_EN = { "过肩镜头": "over-the-shoulder framing", "全景舞台": "wide theatrical staging", "特写手部": "close-up on hands", "低角度仰视": "low-angle upward gaze" };
          var en = "Cinematic story scene: " + (v.who || "two characters") + " in " + (W_EN[v.where] || "a place") + " " + (T_EN[v.when] || "at dusk")
            + ", the moment of " + (C_EN[v.conflict] || "a turning point") + ", " + (E_EN[v.emotion] || "warm") + " atmosphere"
            + (v.storyDetail ? ", every prop and light shaft serving the story (worn tools, steam, scattered letters)" : "")
            + ", " + (CA_EN[v.camera] || "over-the-shoulder") + ", " + v.accent + " color script, filmic depth and volume light, narrative richness like a movie still, " + v.ratio + " frame.";
          var zh = "电影感叙事场景：" + (v.who || "人物") + "身处" + v.where + "，" + v.when + "，" + v.conflict + "的时刻，" + v.emotion + "氛围"
            + (v.storyDetail ? "，所有道具与光束都服务故事（磨损工具/蒸汽/散落信件）" : "")
            + "，" + v.camera + "，" + v.accent + "色彩脚本、电影级景深与体积光，叙事密度如电影剧照，" + v.ratio + " 画幅。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["16:9"];
          var ac = ACCENTS[v.accent];
          var ATMOS = {
            "阁楼工坊": ["linear-gradient(180deg,#e8c890 0%,#a4784c 100%)", "🧰"],
            "末班地铁": ["linear-gradient(180deg,#3a4a66 0%,#1c2434 100%)", "🚇"],
            "灯塔顶端": ["linear-gradient(180deg,#cfd8e8 0%,#5d6b8c 100%)", "🗼"],
            "战后书店": ["linear-gradient(180deg,#8a9078 0%,#4a4f42 100%)", "📚"],
            "深夜面馆": ["linear-gradient(180deg,#d89a5a 0%,#3a2a1e 100%)", "🍜"],
            "飞船观察舱": ["linear-gradient(180deg,#2a3a5e 0%,#0e1428 100%)", "🪟"]
          };
          var atm = ATMOS[v.where] || ATMOS["阁楼工坊"];
          var whenGlow = { "黎明": "#fde68a55", "黄昏": "#f59e0b66", "深夜": "#3b82f644", "雨后午后": "#93c5fd44" }[v.when] || "#f59e0b55";
          var figs = (v.who || "两个人").length > 6 ? ["🧓", "👧"] : ["🧑"];
          var cam = v.camera === "特写手部" ? { transform: "scale(1.7) translateY(16%)", bottom: "12%" } : v.camera === "低角度仰视" ? { bottom: "2%" } : v.camera === "全景舞台" ? { bottom: "22%", transform: "scale(.85)" } : { bottom: "16%" };
          var inner = stBx({ height: "100%", position: "relative", background: atm[0], overflow: "hidden" }, [
            stBx({ position: "absolute", inset: 0, background: "radial-gradient(70% 55% at 30% 18%," + whenGlow + ",transparent 70%)" }),
            stBx({ position: "absolute", right: "6%", top: "8%", fontSize: "30px", opacity: .92 }, [atm[1]]),
            v.storyDetail ? stBx({ position: "absolute", left: "8%", bottom: "26%", display: "flex", gap: 5, fontSize: "10px", opacity: .85 }, ["🔧", "📜", "🕯️"].map(function (p, i) { return stBx({ transform: "rotate(" + (i * 8 - 8) + "deg)" }, [p], "d" + i); })) : null,
            stBx(Object.assign({ position: "absolute", left: "34%", display: "flex", gap: 8, fontSize: "30px", transition: "all .25s" }, cam), figs.map(function (f, i) { return stBx({}, [f], "f" + i); })),
            stBx({ position: "absolute", inset: 0, background: "radial-gradient(120% 100% at 50% 40%,transparent 58%,rgba(10,12,20,.5) 100%)" }),
            stBx({ position: "absolute", left: 12, top: 10, display: "flex", alignItems: "center", gap: 6 }, [
              stBx({ width: 18, height: 2.5, background: "#ffffffcc", borderRadius: 2 }),
              stTxt(v.when + " · " + v.emotion, "6px", "#ffffffdd", 700)
            ]),
            stBx({ position: "absolute", right: 12, bottom: 10, textAlign: "right" }, [
              stTxt(v.conflict, "6.5px", "#ffffffee", 800),
              stTxt(v.camera, "5.5px", "#ffffffaa")
            ])
          ]);
          return stCanvas(d[0], d[1], atm[0], [inner], 6);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 历史与古风题材 history-classical-themes ──
      "history-classical-themes": {
        controls: [
          { key: "dynasty", label: "朝代/时期", type: "select", options: ["盛唐", "北宋", "晚明", "战国", "魏晋", "清代市井"] },
          { key: "form", label: "载体形式", type: "segment", options: ["长卷", "册页", "立轴", "海报"] },
          { key: "subject", label: "题材", type: "select", options: ["宫廷仪仗", "市井长街", "山水行旅", "文人雅集", "丝路驼队", "织造工坊"] },
          { key: "costume", label: "服饰制度", type: "switch" },
          { key: "artifact", label: "器物考据", type: "switch" },
          { key: "inkTone", label: "设色", type: "segment", options: ["水墨淡彩", "青绿重彩", "绢本设色", "金碧山水"] },
          { key: "seal", label: "题跋印章", type: "switch" },
          { key: "accent", label: "点睛色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "石青" }, { v: "violet", c: "#8b5cf6", n: "紫黛" },
            { v: "emerald", c: "#10b981", n: "石绿" }, { v: "rose", c: "#f43f5e", n: "朱砂" },
            { v: "amber", c: "#f59e0b", n: "赭金" }
          ] },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["16:9", "3:2", "9:16"] }
        ],
        defaults: { dynasty: "北宋", form: "长卷", subject: "市井长街", costume: true, artifact: true, inkTone: "绢本设色", seal: true, accent: "amber", ratio: "16:9" },
        presets: [
          { name: "上河长街", icon: "🏛️", patch: { dynasty: "北宋", form: "长卷", subject: "市井长街", inkTone: "绢本设色", accent: "amber" } },
          { name: "大唐仪仗", icon: "🏮", patch: { dynasty: "盛唐", form: "立轴", subject: "宫廷仪仗", inkTone: "金碧山水", accent: "rose", ratio: "9:16" } },
          { name: "丝路驼铃", icon: "🐪", patch: { dynasty: "晚明", form: "长卷", subject: "丝路驼队", inkTone: "青绿重彩", accent: "emerald" } },
          { name: "兰亭雅集", icon: "🎋", patch: { dynasty: "魏晋", form: "册页", subject: "文人雅集", inkTone: "水墨淡彩", accent: "violet", seal: true } },
          { name: "江户织坊", icon: "🧵", patch: { dynasty: "清代市井", form: "海报", subject: "织造工坊", inkTone: "绢本设色", accent: "blue" } }
        ],
        synopsis: function (v) { return v.dynasty + " · " + v.subject; },
        compose: function (v) {
          var D_EN = { "盛唐": "High Tang", "北宋": "Northern Song", "晚明": "late Ming", "战国": "Warring States", "魏晋": "Wei-Jin", "清代市井": "Qing street life" };
          var F_EN = { "长卷": "a horizontal handscroll", "册页": "an album leaf", "立轴": "a vertical hanging scroll", "海报": "a poster" };
          var S_EN = { "宫廷仪仗": "a court procession", "市井长街": "a bustling street scene", "山水行旅": "travelers in mountains and rivers", "文人雅集": "a literati gathering", "丝路驼队": "a Silk Road camel caravan", "织造工坊": "a weaving workshop" };
          var I_EN = { "水墨淡彩": "ink with light color", "青绿重彩": "rich blue-green mineral pigments", "绢本设色": "ink and color on silk", "金碧山水": "gold-and-azure landscape" };
          var en = "Historical Chinese painting in " + (F_EN[v.form] || "handscroll") + " form depicting " + (S_EN[v.subject] || "a scene") + " of the " + (D_EN[v.dynasty] || "period")
            + ", " + (I_EN[v.inkTone] || "ink on silk") + " with " + v.accent + " accent"
            + (v.costume ? ", period-accurate costume and rank system" : "")
            + (v.artifact ? ", archaeologically referenced artifacts (lacquer, porcelain, bronze)" : "")
            + (v.seal ? ", calligraphy colophons and red collector seals" : "")
            + ", aged silk texture with subtle craquelure, museum scan quality, " + v.ratio + " format. All inscriptions in traditional-flavor Chinese.";
          var zh = "古画风格的" + v.form + "：" + v.dynasty + (v.subject) + "，" + v.inkTone + "、" + v.accent + "点睛"
            + (v.costume ? "，服饰制度符合时代等级" : "")
            + (v.artifact ? "，器物考据（漆器/瓷器/青铜）有依据" : "")
            + (v.seal ? "，题跋与鉴藏朱印" : "")
            + "，绢本老化质感与细密断纹、博物馆扫描级画质，" + v.ratio + " 画幅，题字为传统味道汉字。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["16:9"];
          var ac = ACCENTS[v.accent];
          var SCENE_ICON = { "宫廷仪仗": "🏮", "市井长街": "🏯", "山水行旅": "⛰️", "文人雅集": "🎋", "丝路驼队": "🐪", "织造工坊": "🧵" };
          var tones = {
            "水墨淡彩": ["#f2ede1", "#8a8578"],
            "青绿重彩": ["#e8ecdf", "#2f6e5a"],
            "绢本设色": ["#f0e6cf", "#a4834f"],
            "金碧山水": ["#f4ead0", "#b8923e"]
          };
          var T = tones[v.inkTone] || tones["绢本设色"];
          var isScroll = v.form === "立轴";
          var figures = ["🧑‍🎓", "🧔", "🚶"].slice(0, v.subject === "宫廷仪仗" ? 3 : 2);
          var mountains = stBx({ position: "absolute", inset: 0, overflow: "hidden" }, [
            stBx({ position: "absolute", left: "-6%", bottom: "18%", width: "44%", height: "52%", background: "linear-gradient(160deg,transparent 40%," + T[1] + "33 41%,transparent 60%)", borderRadius: "50% 50% 0 0 / 80% 80% 0 0" }),
            stBx({ position: "absolute", right: "-4%", bottom: "14%", width: "38%", height: "64%", background: "linear-gradient(200deg,transparent 34%," + T[1] + "44 35%,transparent 58%)", borderRadius: "50% 50% 0 0 / 90% 90% 0 0" }),
            stBx({ position: "absolute", left: "30%", bottom: "10%", width: "30%", height: "34%", background: "linear-gradient(180deg,transparent 30%," + ac + "26 31%,transparent 55%)", borderRadius: "50% 50% 0 0 / 70% 70% 0 0" })
          ]);
          var inner = stBx({ height: "100%", background: T[0], position: "relative", overflow: "hidden" }, [
            mountains,
            stBx({ position: "absolute", left: "6%", bottom: "16%", display: "flex", gap: 6, alignItems: "flex-end", fontSize: "17px", opacity: .9 }, figures.map(function (f, i) { return stBx({ transform: "scaleY(" + (1 - i * 0.08) + ")" }, [f], "g" + i); })),
            stBx({ position: "absolute", right: "10%", bottom: "20%", fontSize: "24px", opacity: .95 }, [SCENE_ICON[v.subject] || "🏯"]),
            stBx({ position: "absolute", left: 0, right: 0, bottom: 0, height: "12%", background: "linear-gradient(180deg,transparent," + T[1] + "22)" }),
            v.seal ? [stBx({ position: "absolute", right: 14, top: 14, width: 14, height: 14, borderRadius: 2, background: "#c0392b", display: "flex", alignItems: "center", justifyContent: "center" }, [stTxt("印", "7px", "#fff", 700)]), stBx({ position: "absolute", right: 14, top: 32, writingMode: "vertical-rl", fontSize: "8px", color: T[1], letterSpacing: ".3em" }, [v.dynasty + "·" + v.subject])] : null,
            v.artifact ? stBx({ position: "absolute", left: 14, bottom: 26, display: "flex", gap: 5, fontSize: "11px", opacity: .85 }, ["🏺", "🍶"]) : null,
            stBx({ position: "absolute", left: "50%", bottom: 8, transform: "translateX(-50%)", display: "flex", alignItems: "center", gap: 6 }, [
              stBx({ width: 40, height: 1, background: T[1] + "66" }),
              stTxt(v.dynasty + " · " + v.form + " · " + v.inkTone, "6px", T[1], 700),
              stBx({ width: 40, height: 1, background: T[1] + "66" })
            ]),
            stBx({ position: "absolute", inset: 0, background: "repeating-linear-gradient(93deg,rgba(140,120,90,.04) 0 3px,transparent 3px 7px)" })
          ]);
          return stCanvas(d[0], d[1], T[0], [inner], isScroll ? 4 : 6);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 文档与出版物 document-publishing ──
      "document-publishing": {
        controls: [
          { key: "docType", label: "出版物类型", type: "select", options: ["技术白皮书", "产品手册", "学术期刊", "年报设计", "杂志内页", "说明书折页"] },
          { key: "page", label: "页面尺寸", type: "segment", options: ["A4 竖版", "A4 横版", "16K", "方形"] },
          { key: "columns", label: "分栏", type: "segment", options: ["单栏", "双栏", "三栏"] },
          { key: "toc", label: "目录页", type: "switch" },
          { key: "charts", label: "图表系统", type: "switch" },
          { key: "tables", label: "表格", type: "switch" },
          { key: "density", label: "排版密度", type: "range", min: 1, max: 3, step: 1, ticks: ["疏朗", "标准", "紧凑"] },
          { key: "accent", label: "强调色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "玫红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["3:4", "1:1", "4:3"] }
        ],
        defaults: { docType: "技术白皮书", page: "A4 竖版", columns: "双栏", toc: true, charts: true, tables: true, density: 2, accent: "blue", ratio: "3:4" },
        presets: [
          { name: "极客白皮书", icon: "📄", patch: { docType: "技术白皮书", page: "A4 竖版", columns: "双栏", accent: "blue", charts: true } },
          { name: "实验室期刊", icon: "🔬", patch: { docType: "学术期刊", page: "A4 竖版", columns: "三栏", accent: "emerald", density: 3 } },
          { name: "品牌年报", icon: "📈", patch: { docType: "年报设计", page: "A4 横版", columns: "双栏", accent: "amber", charts: true, tables: true } },
          { name: "生活方式志", icon: "📖", patch: { docType: "杂志内页", page: "16K", columns: "单栏", accent: "rose", density: 1, toc: false } },
          { name: "快速说明书", icon: "📋", patch: { docType: "说明书折页", page: "A4 横版", columns: "三栏", accent: "violet", density: 3, toc: false } }
        ],
        synopsis: function (v) { return v.docType + " · " + v.columns; },
        compose: function (v) {
          var D_EN = { "技术白皮书": "a technical white paper", "产品手册": "a product manual", "学术期刊": "an academic journal article", "年报设计": "an annual report", "杂志内页": "a magazine spread", "说明书折页": "an instruction leaflet" };
          var CO_EN = { "单栏": "single-column", "双栏": "two-column", "三栏": "three-column" };
          var DE_EN = { 1: "airy generous leading", 2: "standard editorial density", 3: "dense compact setting" };
          var en = "Editorial document design: " + (D_EN[v.docType] || "a document") + " page layout, " + (v.page || "A4") + ", " + (CO_EN[v.columns] || "two-column") + " grid with a clear typographic hierarchy (display headline, section heads, body, captions)"
            + (v.toc ? ", a designed table of contents" : "")
            + (v.charts ? ", a consistent chart system (bar + line + captioned figures)" : "")
            + (v.tables ? ", clean ruled tables with aligned numerals" : "")
            + ", " + (DE_EN[v.density] || "standard density") + ", " + v.accent + " accent for heads and folios, print-ready margins and baseline grid, professional InDesign-grade polish, " + v.ratio + " frame. Body text in Simplified Chinese.";
          var zh = "文档版式设计：" + v.docType + "页面，" + v.page + "，" + v.columns + "网格，清晰字级层级（大标题/节标题/正文/图注）"
            + (v.toc ? "，设计过的目录页" : "")
            + (v.charts ? "，统一图表系统（柱状+折线+编号图注）" : "")
            + (v.tables ? "，干净线框表格与对齐数字" : "")
            + "，" + (v.density === 1 ? "疏朗行距" : v.density === 3 ? "紧凑密排" : "标准编辑密度") + "，" + v.accent + "强调标题与页码，印刷级边距与基线网格，InDesign 级专业度，" + v.ratio + " 画幅，正文为简体中文。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["3:4"];
          var ac = ACCENTS[v.accent];
          var P = { bg: "#fbfaf7", text: "#1c2430", sub: "#77808f", line: "#e3e0d8" };
          var cols = v.columns === "单栏" ? 1 : v.columns === "三栏" ? 3 : 2;
          var lh = v.density === 1 ? 7 : v.density === 3 ? 4 : 5.5;
          var bar = function (w) { return stBx({ height: 2.5, borderRadius: 1, background: P.line, width: w }); };
          var para = function (lines, w) {
            return stBx({ display: "flex", flexDirection: "column", gap: lh / 2 + 1.5 }, Array.from({ length: lines }).map(function (_, i) { return bar((w || 100) - (i === lines - 1 ? 30 : 0) + "%"); }));
          };
          var colBody = stBx({ flex: 1, display: "grid", gridTemplateColumns: "repeat(" + cols + ",1fr)", gap: 10 }, Array.from({ length: cols }).map(function (_, ci) {
            return stBx({ display: "flex", flexDirection: "column", gap: 6 }, [
              stTxt("2." + (ci + 1) + " 章节标题", "8px", ac, 800),
              para(v.density === 3 ? 9 : 6),
              v.charts && ci === 0 ? stBx({ height: 40, borderRadius: 4, border: "1px solid " + P.line, display: "flex", alignItems: "flex-end", gap: 4, padding: 5 }, [30, 55, 40, 70, 52].map(function (h, i) { return stBx({ flex: 1, height: h + "%", background: i === 3 ? ac : P.line, borderRadius: 2 }, [], "ch" + i); })) : null,
              v.tables && ci === cols - 1 ? stBx({ borderRadius: 4, border: "1px solid " + P.line, overflow: "hidden" }, [0, 1, 2].map(function (r) {
                return stBx({ display: "flex", borderBottom: r < 2 ? "1px solid " + P.line : "none", background: r === 0 ? ac + "14" : "transparent" }, [0, 1, 2].map(function (c) { return stBx({ flex: 1, height: 8, display: "flex", alignItems: "center", justifyContent: "center" }, [r === 0 ? stTxt(["指标", "数值", "变化"][c], "5px", ac, 800) : bar(50)], "t" + r + c); }), "r" + r);
              })) : null,
              para(v.density === 3 ? 6 : 4)
            ].filter(Boolean), "col" + ci);
          }));
          var inner = stBx({ height: "100%", background: P.bg, display: "flex", flexDirection: "column", padding: 14, gap: 8 }, [
            stBx({ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: "2px solid " + P.text, paddingBottom: 5 }, [
              stTxt(v.docType, "12px", P.text, 900),
              stTxt(v.page + " · " + v.columns, "6px", P.sub)
            ]),
            v.toc ? stBx({ display: "flex", flexDirection: "column", gap: 3, paddingBottom: 2 }, [
              stTxt("目录", "6.5px", ac, 800),
              ["01 概述", "02 方法", "03 结果", "04 结论"].map(function (t, i) {
                return stBx({ display: "flex", alignItems: "center", gap: 4 }, [stTxt(t, "6px", P.text, 600), stBx({ flex: 1, height: 1, background: "repeating-linear-gradient(90deg," + P.line + " 0 3px,transparent 3px 6px)" }), stTxt(String(4 + i * 3), "5.5px", P.sub)], "toc" + i);
              })
            ]) : null,
            colBody,
            stBx({ display: "flex", justifyContent: "space-between", borderTop: "1px solid " + P.line, paddingTop: 4 }, [
              stTxt("示例出版物 · 第 12 页", "5.5px", P.sub),
              stTxt(String(v.density === 1 ? "1.8 倍行距" : v.density === 3 ? "1.2 倍行距" : "1.5 倍行距"), "5.5px", P.sub)
            ])
          ]);
          return stCanvas(d[0], d[1], P.bg, [inner], 6);
        }
      }
    });

    Object.assign(STUDIO_SCHEMA, {
      // ── 概念产品研发拆解 concept-product-breakdown ──
      "concept-product-breakdown": {
        controls: [
          { key: "product", label: "概念产品", type: "select", options: ["模块化手机", "折叠键盘", "智能水杯", "便携投影仪", "太阳能背包", "桌面种植舱"] },
          { key: "breakdown", label: "拆解形式", type: "segment", options: ["爆炸图", "剖面图", "分层悬浮", "装配流程"] },
          { key: "parts", label: "零件数量", type: "range", min: 4, max: 9, step: 1, ticks: ["4", "5", "6", "7", "8", "9"] },
          { key: "labels", label: "编号标注", type: "switch" },
          { key: "callouts", label: "引线注解", type: "switch" },
          { key: "materialLogic", label: "材质逻辑层", type: "switch" },
          { key: "grid", label: "工程网格", type: "switch" },
          { key: "accent", label: "强调色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "玫红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["1:1", "4:3", "3:4"] }
        ],
        defaults: { product: "模块化手机", breakdown: "爆炸图", parts: 6, labels: true, callouts: true, materialLogic: true, grid: true, accent: "blue", ratio: "1:1" },
        presets: [
          { name: "乐高手机", icon: "📱", patch: { product: "模块化手机", breakdown: "爆炸图", parts: 7, accent: "blue", materialLogic: true } },
          { name: "蝶翼键盘", icon: "⌨️", patch: { product: "折叠键盘", breakdown: "剖面图", parts: 5, accent: "violet" } },
          { name: "恒温杯解构", icon: "🥤", patch: { product: "智能水杯", breakdown: "分层悬浮", parts: 6, accent: "emerald", grid: false } },
          { name: "口袋影院", icon: "📽️", patch: { product: "便携投影仪", breakdown: "装配流程", parts: 8, accent: "amber", callouts: true } },
          { name: "光能背包", icon: "🎒", patch: { product: "太阳能背包", breakdown: "分层悬浮", parts: 5, accent: "rose", labels: false } }
        ],
        synopsis: function (v) { return v.product + " · " + v.breakdown; },
        compose: function (v) {
          var PR_EN = { "模块化手机": "a modular smartphone", "折叠键盘": "a folding keyboard", "智能水杯": "a smart thermos cup", "便携投影仪": "a pocket projector", "太阳能背包": "a solar-panel backpack", "桌面种植舱": "a desktop growing pod" };
          var B_EN = { "爆炸图": "an exploded view", "剖面图": "a cross-section cutaway", "分层悬浮": "layered floating separation", "装配流程": "an assembly sequence" };
          var en = "Industrial-design concept breakdown: " + (PR_EN[v.product] || "a product") + " shown as " + (B_EN[v.breakdown] || "an exploded view") + " with " + v.parts + " clearly separated components"
            + (v.labels ? ", each part numbered (01, 02, ...)" : "")
            + (v.callouts ? ", thin leader lines with short technical annotations" : "")
            + (v.materialLogic ? ", a materials logic layer (aluminum / polymer / glass indicated by finish)" : "")
            + (v.grid ? ", engineering grid background with dimension ticks" : "")
            + ", " + v.accent + " accent, controlled technical-illustration style, precise isometric projection, patent-drawing clarity with modern ID polish, " + v.ratio + " format. Annotations in Simplified Chinese.";
          var zh = "工业设计概念拆解图：" + v.product + "以" + v.breakdown + "呈现，" + v.parts + " 个清晰分离的部件"
            + (v.labels ? "，每件编号（01、02……）" : "")
            + (v.callouts ? "，细引线+短技术注解" : "")
            + (v.materialLogic ? "，材质逻辑层（铝/聚合物/玻璃以质感区分）" : "")
            + (v.grid ? "，工程网格背景与尺寸刻度" : "")
            + "，" + v.accent + "强调色，克制的技法插画风格、精确轴测投影、专利图般的清晰+现代 ID 质感，" + v.ratio + " 画幅，注解为简体中文。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["1:1"];
          var ac = ACCENTS[v.accent];
          var P = { bg: "#f7f8fa", text: "#1c2430", sub: "#7b8494", line: "#e2e5ea" };
          var ICONS = ["🔋", "📷", "🖥️", "⚙️", "🔌", "🧿", "🔲", "🔩", "🔘"];
          var n = v.parts;
          var mode = v.breakdown;
          var parts = [];
          for (var i = 0; i < n; i++) {
            var t = i / Math.max(1, n - 1);
            var y, x, scale;
            if (mode === "爆炸图") { y = 12 + t * (d[1] - 64); x = "50%"; scale = 1 - t * 0.25; }
            else if (mode === "分层悬浮") { y = 16 + t * (d[1] - 76); x = 28 + ((i % 2) * 44) + "%"; scale = 0.95 - t * 0.2; }
            else if (mode === "剖面图") { y = 14 + t * (d[1] - 60); x = "44%"; scale = 1 - t * 0.15; }
            else { y = 12 + Math.floor(i / 2) * 44; x = i % 2 === 0 ? "30%" : "70%"; scale = 0.9; }
            parts.push(stBx({ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%) scale(" + scale + ")", display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }, [
              stBx({ width: 22, height: 22, borderRadius: 5, background: v.materialLogic ? ["linear-gradient(135deg,#d8dde6,#aab4c4)", "linear-gradient(135deg,#e8e2d4,#c4b8a0)", "linear-gradient(135deg,#d4e8f0,#a8c8dc)", "linear-gradient(135deg,#dcdcdc,#b8b8b8)", "#e8e8e8"][i % 5] : "#e8eaee", border: "1px solid " + P.line, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", boxShadow: "0 2px 6px rgba(15,23,42,.1)" }, [ICONS[i]]),
              v.labels ? stTxt("0" + (i + 1), "6px", ac, 800) : null
            ], "p" + i));
          }
          var calloutEls = v.callouts ? [0, 1, 2].slice(0, Math.min(3, n)).map(function (i) {
            return stBx({ position: "absolute", left: i % 2 ? "84%" : "10%", top: 20 + i * 26, display: "flex", alignItems: "center", gap: 3, flexDirection: i % 2 ? "row-reverse" : "row" }, [
              stBx({ width: 16, height: 1, background: ac }),
              stTxt(["阳极氧化铝壳", "聚合物中框", "钢化玻璃面板"][i], "5.5px", P.text, 600)
            ], "cl" + i);
          }) : [];
          var inner = stBx({ height: "100%", background: P.bg, position: "relative", overflow: "hidden" }, [
            v.grid ? stBx({ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg,transparent 0 11px," + P.line + " 11px 12px),repeating-linear-gradient(90deg,transparent 0 11px," + P.line + " 11px 12px)", opacity: .5 }) : null,
            stBx({ position: "absolute", inset: 0 }, parts),
            stBx({ position: "absolute", inset: 0 }, calloutEls),
            stBx({ position: "absolute", left: 12, top: 10 }, [
              stTxt(v.product + " · " + mode, "9px", P.text, 900),
              stTxt(v.parts + " 组件 · " + (v.materialLogic ? "材质标注" : "纯形态"), "5.5px", P.sub)
            ]),
            stBx({ position: "absolute", right: 10, bottom: 8, display: "flex", gap: 4, alignItems: "center" }, [
              stBx({ width: 6, height: 6, borderLeft: "1.5px solid " + P.sub, borderBottom: "1.5px solid " + P.sub }),
              stTxt("ISO 标准 · " + v.ratio, "5.5px", P.sub)
            ])
          ]);
          return stCanvas(d[0], d[1], P.bg, [inner], 8);
        }
      }
    });

    // MARKER-STUDIO-REGISTRY
    Object.assign(STUDIO_SCHEMA, {
      // ── 信息图引擎 infographic-engine ──
      "infographic-engine": {
        controls: [
          { key: "topic", label: "信息主题", type: "select", options: ["用户增长", "气候变化", "健康饮食", "城市交通", "AI 趋势"] },
          { key: "modules", label: "模块数量", type: "range", min: 3, max: 6, step: 1, ticks: ["3", "4", "5", "6"] },
          { key: "flow", label: "信息流结构", type: "segment", options: ["线性流程", "环形循环", "对比分叉"] },
          { key: "palette", label: "配色策略", type: "segment", options: ["单色系", "双色对比", "多彩"] },
          { key: "accent", label: "主强调色", type: "color", options: [
            { v: "blue", c: "#3b82f6", n: "蓝" }, { v: "violet", c: "#8b5cf6", n: "紫" },
            { v: "emerald", c: "#10b981", n: "绿" }, { v: "rose", c: "#f43f5e", n: "玫红" },
            { v: "amber", c: "#f59e0b", n: "琥珀" }
          ] },
          { key: "arrows", label: "箭头连接", type: "switch" },
          { key: "icons", label: "图标点缀", type: "switch" },
          { key: "statHighlight", label: "数据高亮", type: "switch" },
          { key: "ratio", label: "画幅比例", type: "segment", options: ["4:3", "16:9", "1:1"] }
        ],
        defaults: { topic: "用户增长", modules: 4, flow: "线性流程", palette: "双色对比", accent: "blue", arrows: true, icons: true, statHighlight: true, ratio: "4:3" },
        presets: [
          { name: "增长漏斗", icon: "📈", patch: { topic: "用户增长", modules: 5, flow: "线性流程", palette: "单色系", accent: "emerald" } },
          { name: "气候警示", icon: "🌍", patch: { topic: "气候变化", modules: 4, flow: "对比分叉", palette: "双色对比", accent: "rose", ratio: "16:9" } },
          { name: "健康餐盘", icon: "🥗", patch: { topic: "健康饮食", modules: 3, flow: "环形循环", palette: "多彩", accent: "emerald", ratio: "1:1" } },
          { name: "通勤对比", icon: "🚇", patch: { topic: "城市交通", modules: 4, flow: "对比分叉", palette: "双色对比", accent: "violet" } },
          { name: "AI 趋势", icon: "🤖", patch: { topic: "AI 趋势", modules: 6, flow: "线性流程", palette: "多彩", accent: "violet", ratio: "16:9" } }
        ],
        synopsis: function (v) { return v.topic + " · " + v.flow + " · " + v.modules + " 模块"; },
        compose: function (v) {
          var TOPIC_EN = { "用户增长": "user growth", "气候变化": "climate change", "健康饮食": "healthy eating", "城市交通": "urban mobility", "AI 趋势": "AI trends" };
          var FLOW_EN = { "线性流程": "a linear step-by-step flow", "环形循环": "a circular cycle diagram", "对比分叉": "a split comparison of two branches" };
          var PAL_EN = { "单色系": "a monochrome palette", "双色对比": "a two-color contrast palette", "多彩": "a vibrant multi-color palette" };
          var feats = [];
          if (v.arrows) feats.push("connector arrows between modules");
          if (v.icons) feats.push("flat line icons as visual anchors");
          if (v.statHighlight) feats.push("oversized highlighted statistics per module");
          var en = "Clean vector infographic poster about " + (TOPIC_EN[v.topic] || v.topic) + ", " + v.modules + " numbered information modules arranged as " + (FLOW_EN[v.flow] || "a linear flow")
            + ", " + (PAL_EN[v.palette] || "a monochrome palette") + " with " + v.accent + " accent. "
            + (feats.length ? "Include " + feats.join(", ") + ". " : "")
            + "Short punchy labels (under 8 characters each), generous whitespace, flat modern business-infographic style, subtle grid alignment, print-ready " + v.ratio + " canvas. All on-screen text in Simplified Chinese.";
          var zh = "一张干净的矢量信息图：「" + v.topic + "」主题，" + v.modules + " 个编号信息模块，" + v.flow + "结构，" + v.palette + "配色、" + v.accent + "主强调色。"
            + (v.arrows || v.icons || v.statHighlight ? "包含" + (v.arrows ? "模块间箭头连接、" : "") + (v.icons ? "扁平线性图标、" : "") + (v.statHighlight ? "每模块大号高亮数据。" : "") : "")
            + "短标签（每条不超过 8 字）、大量留白、扁平现代商务信息图风格、" + v.ratio + " 画幅。画面文字为简体中文。";
          return { en: en, zh: zh };
        },
        render: function (v) {
          var d = RATIO_DIMS[v.ratio] || RATIO_DIMS["4:3"];
          var P = stPal(false);
          var ac = ACCENTS[v.accent];
          var items = [];
          for (var i = 0; i < v.modules; i++) items.push(i);
          var modColor = function (i) {
            if (v.palette === "单色系") return ac;
            if (v.palette === "双色对比") return i % 2 === 0 ? ac : "#94a3b8";
            return ACCENTS[STUDIO_AC[i % STUDIO_AC.length]];
          };
          var head = stBx({ display: "flex", alignItems: "baseline", gap: 6, padding: "9px 12px 5px" }, [
            stTxt(v.topic, "12px", P.text, 800),
            stTxt("INFOGRAPHIC", "6px", P.sub, 700, { letterSpacing: ".14em" })
          ]);
          var content = null;
          if (v.flow === "环形循环") {
            var cx = d[0] / 2, cy = (d[1] - 40) / 2 + 34, r = Math.min(d[0], d[1] - 40) / 2 - 26;
            var ring = items.map(function (i) {
              var ang = -Math.PI / 2 + (i * 2 * Math.PI) / v.modules;
              return stBx({ position: "absolute", left: cx + r * Math.cos(ang) - 24, top: cy + r * Math.sin(ang) - 12, width: 48, textAlign: "center" }, [
                v.icons ? jsx.jsx("i", { style: { width: 11, height: 11, borderRadius: 3, background: modColor(i), display: "inline-block", marginBottom: 2 } }) : null,
                stTxt("0" + (i + 1), "6px", modColor(i), 800),
                v.statHighlight ? stTxt("+" + (38 - i * 6) + "%", "8px", P.text, 800) : null
              ]);
            });
            content = stBx({ position: "relative", height: d[1] - 46 }, ring.concat([
              stBx({ position: "absolute", left: cx - 20, top: cy - 20, width: 40, height: 40, borderRadius: "50%", border: "2px solid " + ac, display: "flex", alignItems: "center", justifyContent: "center" }, [stTxt(v.topic.slice(0, 2), "10px", ac, 800)])
            ]));
          } else if (v.flow === "对比分叉") {
            var col = function (side) {
              return stBx({ flex: 1, display: "flex", flexDirection: "column", gap: 5, alignItems: "center", paddingTop: 8 }, items.filter(function (i) { return i % 2 === side; }).map(function (i) {
                return stBx({ width: "88%", borderRadius: 7, border: "1px solid " + P.line, background: P.card, padding: "5px 7px", display: "flex", gap: 5, alignItems: "center" }, [
                  v.icons ? jsx.jsx("i", { style: { width: 10, height: 10, borderRadius: 3, background: modColor(i), flex: "none" } }) : null,
                  stBx({ flex: 1 }, [stBar("100%", 3, P.line), stBx({ height: 3 }), stBar("60%", 3, P.line)]),
                  v.statHighlight ? stTxt((side ? "-" : "+") + (26 - i * 4) + "%", "8px", modColor(i), 800) : null
                ]);
              }));
            };
            content = stBx({ display: "flex", gap: 7, padding: "2px 12px 8px", height: d[1] - 46 }, [col(0), col(1)]);
          } else {
            content = stBx({ padding: "4px 14px 8px", display: "flex", flexDirection: "column", alignItems: "center" }, items.map(function (i) {
              return stBx({ width: "100%" }, [
                stBx({ display: "flex", alignItems: "center", gap: 7, padding: "3px 0" }, [
                  stBx({ width: 17, height: 17, borderRadius: "50%", background: modColor(i), color: "#fff", fontSize: "7px", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }, ["0" + (i + 1)]),
                  stBx({ flex: 1, display: "flex", flexDirection: "column", gap: 3 }, [stBar("88%", 4, P.text, 0.75), stBar("55%", 3, P.line)]),
                  v.statHighlight ? stTxt("+" + (42 - i * 7) + "%", "9px", modColor(i), 800) : stBar(22, 4, P.line)
                ]),
                v.arrows && i < v.modules - 1 ? jsx.jsx("span", { style: { fontSize: "8px", color: P.sub, lineHeight: 1 }, children: "↓" }) : null
              ]);
            }));
          }
          return stCanvas(d[0], d[1], P.bg, [head, stBx({ borderTop: "1px solid " + P.line, margin: "0 12px" }), stBx({ flex: 1 }, [content]), stBx({ borderTop: "1px solid " + P.line, margin: "8px 12px 0", padding: "4px 0 8px", display: "flex", justifyContent: "space-between" }, [stTxt("数据来源示意", "5.5px", P.sub), stTxt(v.ratio, "5.5px", P.sub)])]);
        }
      }
    });


    // live pure-CSS device mock driven by the current config values
    function MockScreen(props) {
      var v = props.v;
      var dark = v.theme === "深色";
      var ac = ACCENTS[v.accent] || "#3b82f6";
      var T = dark
        ? { bg: "#0b1220", card: "rgba(255,255,255,.055)", text: "#e6edf7", sub: "#5d6b84", line: "rgba(148,163,184,.16)", chrome: "#111a2c", url: "rgba(148,163,184,.12)" }
        : { bg: "#f5f7fb", card: "#ffffff", text: "#101828", sub: "#66738c", line: "#e4e9f2", chrome: "#e8ecf3", url: "rgba(15,23,42,.06)" };
      var gap = v.density === 1 ? 13 : v.density === 3 ? 6 : 9;
      var pad = v.density === 1 ? 16 : v.density === 3 ? 9 : 12;
      var mac = v.platform === "Mac 浏览器";
      var dims = { "9:16": [224, 400], "1:1": [330, 330], "4:3": [392, 294], "16:9": [428, 241] }[v.ratio] || [224, 400];
      var W = mac ? 470 : dims[0], H = mac ? 330 : dims[1];
      var zh = v.textLang !== "English";
      var en_ = v.textLang !== "简体中文";
      var L = function (z, e) { return zh && en_ ? z + " " + e : zh ? z : e; };

      var status = v.statusBar ? jsx.jsxs("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px " + pad + "px 2px", fontSize: "8.5px", fontWeight: 700, color: T.text }, children: [
        jsx.jsx("span", { children: "9:41" }),
        jsx.jsxs("span", { style: { display: "flex", gap: 2, alignItems: "flex-end" }, children: [
          jsx.jsx("i", { style: { width: 2, height: 3, background: T.text, borderRadius: 1, display: "block" } }),
          jsx.jsx("i", { style: { width: 2, height: 5, background: T.text, borderRadius: 1, display: "block" } }),
          jsx.jsx("i", { style: { width: 2, height: 7, background: T.text, borderRadius: 1, display: "block" } }),
          jsx.jsx("i", { style: { width: 10, height: 5, border: "1px solid " + T.text, borderRadius: 1.5, marginLeft: 3, display: "block" } })
        ] })
      ] }) : null;

      var search = v.search ? jsx.jsx("div", { style: { margin: pad + "px " + pad + "px 0", height: 20, borderRadius: 999, background: T.card, border: "1px solid " + T.line, display: "flex", alignItems: "center", padding: "0 8px", fontSize: "7.5px", color: T.sub }, children: "🔍 " + L("搜索", "Search") }) : null;

      var body = null;
      if (v.appType === "音乐播放器") body = jsx.jsxs("div", { style: { padding: pad, display: "flex", flexDirection: "column", gap: gap }, children: [
        jsx.jsx("div", { style: { width: "58%", aspectRatio: "1", margin: "4px auto 0", borderRadius: 10, background: "linear-gradient(135deg," + ac + ",#1e293b)" } }),
        jsx.jsx("div", { style: { height: 8, width: "70%", borderRadius: 4, background: T.text, opacity: .9, marginTop: 2 } }),
        jsx.jsx("div", { style: { height: 5, width: "42%", borderRadius: 3, background: T.sub } }),
        jsx.jsx("div", { style: { height: 3, borderRadius: 2, background: T.line }, children: jsx.jsx("i", { style: { display: "block", width: "38%", height: "100%", background: ac, borderRadius: 2 } }) }),
        jsx.jsxs("div", { style: { display: "flex", justifyContent: "center", alignItems: "center", gap: 14, marginTop: 1 }, children: [
          jsx.jsx("i", { style: { width: 7, height: 7, borderTop: "2px solid " + T.text, borderLeft: "2px solid " + T.text, transform: "rotate(-45deg)", display: "block" } }),
          jsx.jsx("i", { style: { width: 22, height: 22, borderRadius: "50%", background: ac, display: "block" } }),
          jsx.jsx("i", { style: { width: 7, height: 7, borderTop: "2px solid " + T.text, borderRight: "2px solid " + T.text, transform: "rotate(45deg)", display: "block" } })
        ] })
      ] });
      else if (v.appType === "银行理财") body = jsx.jsxs("div", { style: { padding: pad, display: "flex", flexDirection: "column", gap: gap }, children: [
        jsx.jsx("div", { style: { fontSize: "7px", color: T.sub }, children: L("总资产", "Total balance") }),
        jsx.jsxs("div", { style: { display: "flex", alignItems: "baseline", gap: 6 }, children: [
          jsx.jsx("span", { style: { fontSize: "16px", fontWeight: 800, color: T.text }, children: "¥ 128,430" }),
          jsx.jsx("span", { style: { fontSize: "7px", color: ac, fontWeight: 700 }, children: "+2.4%" })
        ] }),
        jsx.jsxs("div", { style: { display: "flex", gap: gap }, children: [0, 1, 2].map(function (i) {
          return jsx.jsxs("div", { style: { flex: 1, borderRadius: 8, background: T.card, border: "1px solid " + T.line, padding: 6, display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }, children: [
            jsx.jsx("i", { style: { width: 12, height: 12, borderRadius: 6, background: i === 0 ? ac : T.line, display: "block" } }),
            jsx.jsx("i", { style: { width: "70%", height: 3, borderRadius: 2, background: T.line, display: "block" } })
          ] }, i);
        }) }),
        [0, 1, 2].map(function (i) {
          return jsx.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 6, padding: "5px 0", borderBottom: i < 2 ? "1px solid " + T.line : "none" }, children: [
            jsx.jsx("i", { style: { width: 14, height: 14, borderRadius: 7, background: T.line, display: "block" } }),
            jsx.jsxs("div", { style: { flex: 1 }, children: [
              jsx.jsx("i", { style: { display: "block", width: "52%", height: 4, borderRadius: 2, background: T.text, opacity: .8, marginBottom: 3 } }),
              jsx.jsx("i", { style: { display: "block", width: "30%", height: 3, borderRadius: 2, background: T.line } })
            ] }),
            jsx.jsx("i", { style: { width: 24, height: 4, borderRadius: 2, background: T.text, opacity: .7, display: "block" } })
          ] }, "t" + i);
        })
      ] });
      else if (v.appType === "社交信息流") body = jsx.jsxs("div", { style: { padding: pad, display: "flex", flexDirection: "column", gap: gap }, children: [
        jsx.jsxs("div", { style: { display: "flex", gap: 6, alignItems: "center" }, children: [
          jsx.jsx("i", { style: { width: 16, height: 16, borderRadius: 8, background: ac, display: "block" } }),
          jsx.jsxs("div", { style: { flex: 1 }, children: [
            jsx.jsx("i", { style: { display: "block", width: "40%", height: 4, borderRadius: 2, background: T.text, marginBottom: 2 } }),
            jsx.jsx("i", { style: { display: "block", width: "24%", height: 3, borderRadius: 2, background: T.line } })
          ] })
        ] }),
        jsx.jsx("i", { style: { display: "block", height: 4, borderRadius: 2, background: T.text, opacity: .75 } }),
        jsx.jsx("i", { style: { display: "block", height: 4, width: "82%", borderRadius: 2, background: T.text, opacity: .55 } }),
        jsx.jsx("div", { style: { height: 88, borderRadius: 8, background: "linear-gradient(135deg," + ac + "55," + T.line + ")" } }),
        v.comments ? [0, 1].map(function (i) {
          return jsx.jsxs("div", { style: { display: "flex", gap: 5, alignItems: "center" }, children: [
            jsx.jsx("i", { style: { width: 11, height: 11, borderRadius: 6, background: T.line, display: "block" } }),
            jsx.jsx("i", { style: { flex: 1, height: 3, borderRadius: 2, background: T.line, display: "block" } }),
            jsx.jsx("span", { style: { fontSize: "6.5px", color: T.sub }, children: "♥ " + (24 - i * 9) })
          ] }, "c" + i);
        }) : jsx.jsxs("div", { style: { display: "flex", gap: 10, fontSize: "7px", color: T.sub }, children: [jsx.jsx("span", { children: "♥ 128" }), jsx.jsx("span", { children: "↻ 36" }), jsx.jsx("span", { children: "⤴ " + L("分享", "Share") })] })
      ] });
      else if (v.appType === "数据看板") body = jsx.jsxs("div", { style: { padding: pad, display: "flex", flexDirection: "column", gap: gap }, children: [
        jsx.jsxs("div", { style: { display: "flex", gap: gap }, children: [
          ["48.2K", "1,204", "96.4%", "312"].map(function (s, i) {
            return jsx.jsxs("div", { style: { flex: 1, borderRadius: 8, background: T.card, border: "1px solid " + T.line, padding: 6, display: "flex", flexDirection: "column", gap: 3 }, children: [
              jsx.jsx("span", { style: { fontSize: "6px", color: T.sub }, children: ["Visits", "Users", "Conv.", "Orders"][i] }),
              jsx.jsx("span", { style: { fontSize: "9.5px", fontWeight: 800, color: T.text }, children: s })
            ] }, "s" + i);
          })
        ] }),
        jsx.jsxs("div", { style: { flex: 1, minHeight: 54, borderRadius: 8, background: T.card, border: "1px solid " + T.line, padding: 8, display: "flex", alignItems: "flex-end", gap: 5 }, children: [
          [34, 52, 41, 68, 58, 82, 73].map(function (h, i) {
            return jsx.jsx("i", { key: i, style: { flex: 1, height: h + "%", borderRadius: "3px 3px 0 0", background: i === 5 ? ac : T.line, display: "block" } });
          })
        ] }),
        jsx.jsxs("div", { style: { display: "flex", gap: 6, alignItems: "center", fontSize: "6.5px", color: T.sub }, children: [
          jsx.jsx("i", { style: { width: 6, height: 6, borderRadius: 3, background: ac, display: "block" } }),
          jsx.jsx("span", { children: L("近 7 天趋势", "Last 7 days") })
        ] })
      ] });
      else if (v.appType === "天气") body = jsx.jsxs("div", { style: { padding: pad + 4, display: "flex", flexDirection: "column", alignItems: "center", gap: gap }, children: [
        jsx.jsx("span", { style: { fontSize: "8px", color: T.sub, fontWeight: 600 }, children: L("上海", "Shanghai") }),
        jsx.jsx("span", { style: { fontSize: "30px", fontWeight: 200, color: T.text, lineHeight: 1 }, children: "23°" }),
        jsx.jsx("span", { style: { fontSize: "7.5px", color: T.sub }, children: L("多云转晴", "Partly cloudy") }),
        jsx.jsx("i", { style: { width: 26, height: 26, borderRadius: "50%", background: "linear-gradient(135deg," + ac + ",#fbbf2455)", display: "block", margin: "2px 0" } }),
        jsx.jsxs("div", { style: { display: "flex", gap: gap, width: "100%", marginTop: 2 }, children: ["今 24°", "一 22°", "二 25°", "三 26°"].map(function (d, i) {
          return jsx.jsx("div", { key: i, style: { flex: 1, borderRadius: 8, background: T.card, border: "1px solid " + T.line, padding: "5px 0", textAlign: "center", fontSize: "6.5px", color: T.sub } }, d);
        }) })
      ] });
      else if (v.appType === "电商商品页") body = jsx.jsxs("div", { style: { padding: pad, display: "flex", flexDirection: "column", gap: gap }, children: [
        jsx.jsx("div", { style: { height: 96, borderRadius: 10, background: "linear-gradient(135deg," + ac + "44," + T.line + ")" } }),
        jsx.jsxs("div", { style: { display: "flex", alignItems: "baseline", gap: 6 }, children: [
          jsx.jsx("span", { style: { fontSize: "15px", fontWeight: 800, color: ac }, children: "¥299" }),
          jsx.jsx("span", { style: { fontSize: "7.5px", color: T.sub, textDecoration: "line-through" }, children: "¥399" })
        ] }),
        jsx.jsx("i", { style: { height: 5, width: "78%", borderRadius: 3, background: T.text, opacity: .8, display: "block" } }),
        jsx.jsxs("div", { style: { display: "flex", gap: 4 }, children: [L("包邮", "Free ship"), L("七天退换", "7-day return")].map(function (s, i) {
          return jsx.jsx("span", { key: i, style: { fontSize: "6.5px", color: ac, border: "1px solid " + ac, borderRadius: 999, padding: "2px 6px" } }, s);
        }) }),
        v.comments ? jsx.jsxs("div", { style: { display: "flex", gap: 5, alignItems: "center" }, children: [
          jsx.jsx("i", { style: { width: 11, height: 11, borderRadius: 6, background: T.line, display: "block" } }),
          jsx.jsx("span", { style: { fontSize: "6.5px", color: T.sub }, children: L("用户评价 4.9 · 质感一流", "4.9 · Great quality") })
        ] }) : null,
        jsx.jsx("div", { style: { height: 20, borderRadius: 999, background: ac, color: "#fff", fontSize: "7.5px", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }, children: L("立即购买", "Buy now") })
      ] });
      else body = jsx.jsxs("div", { style: { padding: pad, display: "flex", flexDirection: "column", gap: gap, justifyContent: "flex-end" }, children: [
        jsx.jsxs("div", { style: { alignSelf: "flex-start", maxWidth: "72%", borderRadius: 10, borderBottomLeftRadius: 3, background: T.card, border: "1px solid " + T.line, padding: "5px 8px", fontSize: "7px", color: T.text }, children: L("周末去爬山吗？", "Hike this weekend?") }),
        jsx.jsxs("div", { style: { alignSelf: "flex-end", maxWidth: "72%", borderRadius: 10, borderBottomRightRadius: 3, background: ac, padding: "5px 8px", fontSize: "7px", color: "#fff" }, children: L("好啊！带上相机 📷", "Sure! Bring the camera") }),
        jsx.jsxs("div", { style: { alignSelf: "flex-start", maxWidth: "60%", borderRadius: 10, borderBottomLeftRadius: 3, background: T.card, border: "1px solid " + T.line, padding: "5px 8px", fontSize: "7px", color: T.text }, children: L("十点山脚见 ⛰️", "10am at the trailhead") })
      ] });

      var tab = v.tabBar ? jsx.jsxs("div", { style: { display: "flex", borderTop: "1px solid " + T.line, padding: "5px 0 7px", background: T.chrome }, children: [0, 1, 2, 3].map(function (i) {
        return jsx.jsxs("div", { style: { flex: 1, display: "flex", flexDirection: "column", gap: 3, alignItems: "center" }, children: [
          jsx.jsx("i", { style: { width: 11, height: 11, borderRadius: i === 0 ? 3 : 6, background: i === 0 ? ac : T.line, display: "block" } }),
          jsx.jsx("i", { style: { width: 12, height: 2.5, borderRadius: 2, background: i === 0 ? ac : T.line, display: "block" } })
        ] }, i);
      }) }) : null;

      return jsx.jsxs("div", { className: "igc-mframe", style: { width: W, height: H, "--mb": T.bg, "--mline": T.line, "--mchrome": T.chrome, "--murl": T.url, "--msub": T.sub }, children: [
        mac ? jsx.jsxs("div", { className: "igc-macbar", children: [
          jsx.jsx("i", { className: "igc-macdot", style: { background: "#ff5f57" } }),
          jsx.jsx("i", { className: "igc-macdot", style: { background: "#febc2e" } }),
          jsx.jsx("i", { className: "igc-macdot", style: { background: "#28c840" } }),
          jsx.jsx("div", { className: "igc-macurl", children: "yoursite.com" + (v.search ? "/search" : "") })
        ] }) : status,
        jsx.jsx("div", { style: { height: H - (mac ? 32 : v.statusBar ? 20 : 0) - (v.tabBar ? 30 : 0), overflow: "hidden" }, children: jsx.jsxs("div", { style: { height: "100%", overflow: "auto" }, children: [search, body] }) }),
        tab
      ] });
    }

    function TemplateStudio(props) {
      var t = props.tpl;
      var schema = t && STUDIO_SCHEMA[t.id];
      var open = !!schema;
      var [vals, setVals] = React.useState(null);
      var [presetName, setPresetName] = React.useState("");
      var [copied, setCopied] = React.useState(false);
      var [pLang, setPLang] = React.useState("en");
      React.useEffect(function () {
        if (schema) { setVals(Object.assign({}, schema.defaults)); setPresetName(""); setCopied(false); }
      }, [t && t.id]);
      React.useEffect(function () {
        if (!open) return undefined;
        function onKey(e) { if (e.key === "Escape") { e.stopPropagation(); props.onClose(); } }
        window.addEventListener("keydown", onKey, true);
        return function () { window.removeEventListener("keydown", onKey, true); };
      }, [open, props]);

      if (!open || !vals) return jsx.jsx("div", { className: "igc-studio" });
      var composed = schema.compose ? schema.compose(vals) : studioCompose(vals);
      var preview = schema.render ? schema.render(vals) : jsx.jsx(MockScreen, { v: vals });
      var syn = schema.synopsis ? schema.synopsis(vals) : (function () {
        var ss = [];
        (schema.controls || []).forEach(function (c) { if (ss.length < 2 && typeof vals[c.key] === "string" && vals[c.key]) ss.push(vals[c.key]); });
        return ss.join(" · ");
      })();
      var set = function (k, nv) { setVals(function (prev) { var n = Object.assign({}, prev); n[k] = nv; return n; }); setPresetName(""); };
      var applyPreset = function (p) { setVals(function (prev) { return Object.assign({}, prev, p.patch); }); setPresetName(p.name); setCopied(false); };
      var copyPrompt = function () {
        var text = pLang === "en" ? composed.en : composed.zh;
        navigator.clipboard && navigator.clipboard.writeText(text).then(function () {
          setCopied(true);
          window.setTimeout(function () { setCopied(false); }, 1600);
        });
      };
      var launchTry = function () {
        var c = { id: "studio-" + t.id + "-" + Date.now(), title: "[" + (presetName || loc(t.title)) + "] " + syn, prompt: composed.en, prompt_zh: composed.zh, images: [] };
        props.onLaunch(c);
      };

      return jsx.jsxs("div", { className: "igc-studio", "data-open": open, onClick: function (e) { if (e.target === e.currentTarget) props.onClose(); }, children: [
        jsx.jsxs("div", { className: "igc-st-card", role: "dialog", "aria-label": "模板配置工作室", children: [
          jsx.jsxs("div", { className: "igc-st-head", children: [
            jsx.jsx("span", { style: { fontSize: 18 }, children: "⚙️" }),
            jsx.jsxs("div", { children: [
              jsx.jsx("div", { className: "igc-st-title", children: loc(t.title) + " · 配置工作室" }),
              jsx.jsx("div", { className: "igc-st-sub", children: "左侧调整参数，右侧实时预览并生成提示词" })
            ] }),
            jsx.jsx("button", { type: "button", className: "igc-st-x", onClick: props.onClose, "aria-label": "关闭", children: "✕" })
          ] }),
          jsx.jsxs("div", { className: "igc-st-body", children: [
            jsx.jsxs("div", { className: "igc-st-left", children: [
              jsx.jsx("div", { className: "igc-st-label", children: "✨ 推荐预设" }),
              jsx.jsx("div", { className: "igc-preset", children: schema.presets.map(function (p) {
                return jsx.jsxs("button", { type: "button", key: p.name, onClick: function () { applyPreset(p); }, style: presetName === p.name ? { background: "rgba(159,208,255,.22)", borderColor: "rgba(159,208,255,.5)" } : undefined, children: [jsx.jsx("span", { children: p.icon }), p.name] });
              }) }),
              jsx.jsx("div", { style: { height: 10 } }),
              schema.controls.map(function (ctl) {
                return jsx.jsxs("div", { className: "igc-st-field", key: ctl.key, children: [
                  jsx.jsx("div", { className: "igc-st-label", children: ctl.label }),
                  ctl.type === "select" ? jsx.jsx("select", { className: "igc-st-select", value: vals[ctl.key], onChange: function (e) { set(ctl.key, e.target.value); }, children: ctl.options.map(function (o) { return jsx.jsx("option", { value: o, children: o }, o); }) })
                    : ctl.type === "segment" ? jsx.jsx("div", { className: "igc-seg", children: ctl.options.map(function (o) {
                        return jsx.jsx("button", { type: "button", key: o, "data-on": vals[ctl.key] === o ? "1" : undefined, onClick: function () { set(ctl.key, o); }, children: o });
                      }) })
                    : ctl.type === "color" ? jsx.jsx("div", { className: "igc-swrow", children: ctl.options.map(function (o) {
                        return jsx.jsx("button", { type: "button", key: o.v, className: "igc-swatch", "data-on": vals[ctl.key] === o.v ? "1" : undefined, style: { background: o.c }, title: o.n, "aria-label": o.n, onClick: function () { set(ctl.key, o.v); } });
                      }) })
                    : ctl.type === "text" ? jsx.jsx("input", { type: "text", className: "igc-st-select", value: vals[ctl.key], onChange: function (e) { set(ctl.key, e.target.value); }, placeholder: ctl.placeholder || "" })
                    : ctl.type === "range" ? jsx.jsxs("div", { children: [
                        jsx.jsx("input", { type: "range", min: ctl.min, max: ctl.max, step: ctl.step, value: vals[ctl.key], onChange: function (e) { set(ctl.key, Number(e.target.value)); } }),
                        jsx.jsxs("div", { style: { display: "flex", justifyContent: "space-between", fontSize: "10px", color: "#5f6f8a" }, children: ctl.ticks ? ctl.ticks.map(function (tk) { return jsx.jsx("span", { children: tk }, tk); }) : [jsx.jsx("span", { key: "v", children: "当前：" + vals[ctl.key] })] })
                      ] })
                    : jsx.jsxs("label", { className: "igc-swrow", style: { cursor: "pointer" }, children: [
                        jsx.jsx("span", { className: "igc-switch", "data-on": vals[ctl.key] ? "1" : undefined, style: { "--igc-sw": ACCENTS[vals.accent] || "#3b82f6" }, onClick: function (e) { e.preventDefault(); set(ctl.key, !vals[ctl.key]); } }),
                        jsx.jsx("span", { className: "igc-swname", children: vals[ctl.key] ? "已启用" : "已关闭" })
                      ] })
                ] });
              }),
              jsx.jsx("div", { className: "igc-st-hint", children: "提示：预设是一键起点，任何参数都可继续微调；右侧提示词与预览会实时跟随变化。" })
            ] }),
            jsx.jsxs("div", { className: "igc-st-right", children: [
              jsx.jsx("div", { className: "igc-st-label", children: "🖥 实时预览（结构示意）" }),
              jsx.jsx("div", { className: "igc-mockwrap", children: preview }),
              jsx.jsxs("div", { className: "igc-st-label", style: { marginTop: 2 }, children: [
                "📝 生成提示词",
                jsx.jsx("span", { style: { flex: 1 } }),
                jsx.jsx("div", { className: "igc-seg", style: { transform: "scale(.9)" }, children: ["en", "zh"].map(function (l) {
                  return jsx.jsx("button", { type: "button", key: l, "data-on": pLang === l ? "1" : undefined, onClick: function () { setPLang(l); }, children: l === "en" ? "English" : "中文" });
                }) })
              ] }),
              jsx.jsx("div", { className: "igc-promptbox", children: pLang === "en" ? composed.en : composed.zh }),
              jsx.jsxs("div", { className: "igc-st-actions", children: [
                jsx.jsx("button", { type: "button", className: "igc-st-primary", onClick: launchTry, children: "⚡ 试一试" }),
                jsx.jsx("button", { type: "button", className: "igc-st-ghost", onClick: copyPrompt, children: copied ? "✓ 已复制" : "复制提示词" }),
                jsx.jsx("span", { style: { fontSize: "11px", color: "#5f6f8a" }, children: "试一试将在生成面板中打开此提示词" })
              ] })
            ] })
          ] })
        ] })
      ] });
    }

    // ───────────────────────── case preview modal ─────────────────────────
    function CasePreview(props) {
      var c = props.caseItem;
      var open = !!c;
      var [copied, setCopied] = React.useState(false);
      var timerRef = React.useRef(null);
      React.useEffect(function () { setCopied(false); }, [c && c.id]);
      React.useEffect(function () { return function () { if (timerRef.current) window.clearTimeout(timerRef.current); }; }, []);

      React.useEffect(function () {
        if (!open) return undefined;
        function onKey(e) {
          if (e.key === "Escape") { e.stopPropagation(); props.onClose(); }
          if (e.key === "ArrowLeft") { e.stopPropagation(); props.onNav(-1); }
          if (e.key === "ArrowRight") { e.stopPropagation(); props.onNav(1); }
        }
        window.addEventListener("keydown", onKey, true);
        return function () { window.removeEventListener("keydown", onKey, true); };
      }, [open, props]);

      if (!c) return jsx.jsx("div", { className: "igc-preview" });

      var onCopy = function () {
        copyText(c.prompt).then(function () {
          setCopied(true);
          if (timerRef.current) window.clearTimeout(timerRef.current);
          timerRef.current = window.setTimeout(function () { setCopied(false); }, 1600);
        });
      };

      return jsx.jsx("div", { className: "igc-preview", "data-open": true, onClick: function (e) { if (e.target === e.currentTarget) props.onClose(); }, children:
        jsx.jsxs("div", { className: "igc-preview-box", children: [
          jsx.jsx("div", { className: "igc-preview-imgcol", children:
            jsx.jsx("img", { className: "igc-preview-img", src: imgUrl(c.image), alt: c.imageAlt || c.title })
          }),
          jsx.jsxs("div", { className: "igc-preview-side", children: [
            jsx.jsxs("div", { className: "igc-preview-head", children: [
              jsx.jsx("button", { type: "button", className: "igc-nav", onClick: function () { props.onNav(-1); }, title: "上一个 (←)", children: "‹" }),
              jsx.jsx("button", { type: "button", className: "igc-nav", onClick: function () { props.onNav(1); }, title: "下一个 (→)", children: "›" }),
              jsx.jsx("h3", { title: c.title, children: "#" + c.id + " " + c.title }),
              jsx.jsx("button", { type: "button", className: "igc-nav", onClick: props.onClose, title: "关闭 (Esc)", children: "✕" })
            ] }),
            jsx.jsxs("div", { className: "igc-preview-info", children: [
              jsx.jsx("span", { className: "igc-cat", children: c.category }),
              (c.styles || []).concat(c.scenes || []).map(function (t) { return jsx.jsx("span", { className: "igc-tag", key: t }, t); }),
              c.sourceUrl
                ? jsx.jsx("a", { href: safeUrl(c.sourceUrl), target: "_blank", rel: "noreferrer", children: "来源 " + (c.sourceLabel || "链接") })
                : jsx.jsx("span", { children: c.sourceLabel || "Community" }),
              jsx.jsx("a", { href: safeUrl(c.githubUrl), target: "_blank", rel: "noreferrer", children: "GitHub ↗" })
            ] }),
            jsx.jsx("pre", { className: "igc-preview-prompt", children: c.prompt }),
            jsx.jsxs("div", { className: "igc-preview-foot", children: [
              jsx.jsxs("button", { type: "button", className: "igc-act igc-act-primary", onClick: function () { props.onTry(c.id); }, title: props.genReady ? "编辑提示词并生成" : "需要先准备 ollama 与 draw 模型 — 点击查看引导", children: ["⚡ 试一试"] }),
              jsx.jsxs("button", { type: "button", className: "igc-act", "data-done": copied || undefined, onClick: onCopy, children: copied ? "✓ 已复制" : "复制 Prompt" }),
              jsx.jsx("a", { className: "igc-act", href: safeUrl(c.githubUrl), target: "_blank", rel: "noreferrer", children: "GitHub" })
            ] })
          ] })
        ] })
      });
    }

    // ───────────────────────── try / generate panel ─────────────────────────
    // Floating layer above the preview: left = editable prompt + generate
    // button, right = generated image. The host half runs
    // "ollama run draw <prompt>" (POST /image-gallery/generate).
    function TryPanel(props) {
      var c = props.caseItem;
      var open = !!c;
      // Dual-language editable prompt: "en" = the case's original prompt,
      // "zh" = its translation (cases_with_trans.json prompt_zh) when present.
      var [texts, setTexts] = React.useState({ en: "", zh: "" });
      var [lang, setLang] = React.useState("en");
      var [status, setStatus] = React.useState("idle"); // idle | busy | done | error
      var [image, setImage] = React.useState("");
      var [message, setMessage] = React.useState("");

      var [notice, setNotice] = React.useState("");

      // The dataset is fetched once per page load, but translations flush to
      // disk progressively (the batch script runs for hours). When a panel
      // opens on a case whose prompt_zh is still empty in memory, pull a
      // cache-busted copy of the translated dataset and adopt that one case
      // (mutating the shared case object so every view sees it).
      function refreshTranslation() {
        if (!c) return Promise.resolve(false);
        return fetch(BASE + "/cases_with_trans.json?_=" + Date.now())
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) {
            if (!j || !Array.isArray(j.cases)) return false;
            var fresh = null;
            for (var i = 0; i < j.cases.length; i++) {
              if (j.cases[i].id === c.id) { fresh = j.cases[i]; break; }
            }
            if (fresh && typeof fresh.prompt_zh === "string" && fresh.prompt_zh) {
              c.prompt_zh = fresh.prompt_zh;
              setTexts(function (prev) { return { en: prev.en, zh: fresh.prompt_zh }; });
              return true;
            }
            return false;
          })
          .catch(function () { return false; });
      }

      React.useEffect(function () {
        if (!c) return;
        var zh = typeof c.prompt_zh === "string" ? c.prompt_zh : "";
        var saved = loadGenerated(c.id);
        if (saved && saved.image) {
          setTexts({ en: saved.prompt || c.prompt, zh: zh });
          setImage(saved.image);
          setStatus("done");
          setMessage("");
        } else {
          setTexts({ en: c.prompt, zh: zh });
          setImage("");
          setStatus("idle");
          setMessage("");
        }
        setLang("en");
        setNotice("");
        if (!zh) {
          refreshTranslation().then(function (okRefresh) {
            if (okRefresh) setNotice("已加载该案例的中文翻译。");
          });
        }
      }, [c && c.id]);

      React.useEffect(function () {
        if (!open) return undefined;
        function onKey(e) {
          if (e.key === "Escape") {
            e.stopPropagation();
            props.onClose();
          }
        }
        window.addEventListener("keydown", onKey, true);
        return function () { window.removeEventListener("keydown", onKey, true); };
      }, [open, props]);

      var busy = status === "busy";
      var hasZh = !!(c && c.prompt_zh);
      var activeText = function () { return lang === "zh" ? texts.zh : texts.en; };
      // Human-readable failure for a non-JSON / empty response body (e.g. the
      // still-running old host half answering 405 before its restart).
      function describeFailure(status, bodyText) {
        if (status === 405 || status === 404) return "服务端尚未加载生成路由（HTTP " + status + "）— 生成功能需要重启 dsh web 后生效";
        var tail = (bodyText || "").trim().slice(0, 300);
        return "生成失败（HTTP " + status + "）" + (tail ? "：" + tail : "：空响应");
      }
      var onGenerate = function () {
        if (busy || !c) return;
        var text = activeText().trim();
        if (!text) { setStatus("error"); setMessage("提示词为空"); return; }
        setStatus("busy");
        setMessage("");
        fetch(BASE + "/generate", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ prompt: text, caseId: c.id })
        }).then(function (r) {
          return r.text().then(function (bodyText) {
            var p = null;
            try { p = bodyText ? JSON.parse(bodyText) : null; } catch (e) { p = null; }
            if (!r.ok || !p) throw new Error(describeFailure(r.status, bodyText));
            return p;
          });
        }).then(function (p) {
          if (p && p.ok && p.image) {
            setImage(p.image);
            setStatus("done");
            saveGenerated(c.id, { image: p.image, prompt: text, updatedAt: new Date().toISOString() });
          } else {
            setImage("");
            setStatus("error");
            setMessage(String((p && (p.error || p.stderrTail)) || "生成失败"));
          }
        }).catch(function (e) {
          setImage("");
          setStatus("error");
          setMessage(String(e && e.message || e));
        });
      };

      if (!c) return jsx.jsx("div", { className: "igc-try" });

      return jsx.jsx("div", {
        className: "igc-try",
        "data-open": true,
        onClick: function (e) { if (e.target === e.currentTarget) props.onClose(); },
        children: jsx.jsxs("div", { className: "igc-try-box", children: [
          jsx.jsxs("div", { className: "igc-try-left", children: [
            jsx.jsxs("div", { className: "igc-try-head", children: [
              jsx.jsx("span", { title: c.title, children: "#" + c.id + " " + c.title }),
              jsx.jsx("button", { type: "button", className: "igc-try-close", "aria-label": "关闭", title: "关闭 (Esc)", onClick: props.onClose, children: "✕" })
            ] }),
            jsx.jsx("textarea", {
              className: "igc-try-textarea",
              value: lang === "zh" ? texts.zh : texts.en,
              spellCheck: false,
              disabled: busy,
              lang: lang === "zh" ? "zh-CN" : "en",
              onChange: function (e) {
                var v = e.target.value;
                setTexts(function (prev) {
                  var next = { en: prev.en, zh: prev.zh };
                  if (lang === "zh") next.zh = v; else next.en = v;
                  return next;
                });
              },
              "aria-label": "可编辑提示词（中英文可切换）"
            }),
            jsx.jsx("div", { className: "igc-try-note", children: "后台执行 ollama run draw，生成可能需要几分钟。点「中文」可查看并编辑翻译版本（来自 cases_with_trans.json），生成使用当前显示的文本。每个案例的最近一次结果缓存在本浏览器（最多 12 条）。" }),
            status === "error" && message
              ? jsx.jsx("div", { className: "igc-try-note igc-try-err", children: message })
              : null,
            notice
              ? jsx.jsx("div", { className: "igc-try-note", children: notice })
              : null,
            jsx.jsxs("div", { className: "igc-try-actions", children: [
              jsx.jsxs("button", { type: "button", className: "igc-act igc-act-primary", onClick: onGenerate, disabled: busy, children: busy ? "生成中…" : "⚡ 生成" }),
              jsx.jsxs("button", {
                type: "button",
                className: "igc-act",
                "data-on": lang === "zh" || undefined,
                disabled: busy,
                title: lang === "zh" ? "切回英文原文" : "查看中文翻译（无翻译时自动尝试刷新）",
                onClick: function () {
                  if (lang === "zh") { setLang("en"); return; }
                  if (hasZh) { setLang("zh"); return; }
                  setNotice("该案例暂无翻译，正在刷新数据…");
                  refreshTranslation().then(function (okRefresh) {
                    if (okRefresh) { setLang("zh"); setNotice("已加载中文翻译。"); }
                    else setNotice("该案例还没有翻译完成（后台批量翻译进行中，稍后再点「中文」重试）。");
                  });
                },
                children: lang === "zh" ? "EN 原文" : "中文"
              }),
              jsx.jsx("button", { type: "button", className: "igc-act", disabled: busy, onClick: function () { setTexts({ en: c.prompt, zh: typeof c.prompt_zh === "string" ? c.prompt_zh : "" }); }, children: "重置提示词" }),
              jsx.jsx("button", { type: "button", className: "igc-act", disabled: busy, onClick: function () { copyText(lang === "zh" ? texts.zh : texts.en); }, children: "复制" })
            ] })
          ] }),
          jsx.jsx("div", { className: "igc-try-right", children:
            image
              ? jsx.jsx("img", { src: image, alt: "生成结果" })
              : jsx.jsx("div", { className: "igc-try-placeholder", children:
                  busy
                    ? jsx.jsx("span", { className: "igc-try-busy", children: "正在调用 ollama 生成图片…\n（队列串行执行，请耐心等待）" })
                    : "生成的图片会显示在这里\n点击左下「⚡ 生成」开始"
                })
          })
        ] })
      });
    }

    // ───────────────────────── environment guide (ollama + draw) ─────────────────────────
    // Opens when 试一试 is clicked while ollama or the draw model is missing:
    // step 1 guides starting ollama, step 2 downloads x/z-image-turbo through
    // the host half (ollama pull → cp draw) with live progress from the server.
    function GuidePanel(props) {
      var open = !!props.open;
      var s = props.status || { running: false, drawReady: false, ensure: null };
      var ensure = s.ensure || {};
      var [starting, setStarting] = React.useState(false);

      React.useEffect(function () {
        if (!open) setStarting(false);
      }, [open]);

      React.useEffect(function () {
        if (!open) return undefined;
        function onKey(e) {
          if (e.key === "Escape") { e.stopPropagation(); props.onClose(); }
        }
        window.addEventListener("keydown", onKey, true);
        return function () { window.removeEventListener("keydown", onKey, true); };
      }, [open, props]);

      if (!open) return null;

      var onEnsure = function () {
        setStarting(true);
        fetch(BASE + "/ollama-ensure", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })
          .then(function (r) { return r.json(); })
          .then(function () { setStarting(false); props.onRefresh(); })
          .catch(function () { setStarting(false); props.onRefresh(); });
      };

      var phaseText = {
        pulling: "正在下载 x/z-image-turbo（约 32GB，视网速可能需要较长时间）…",
        copying: "下载完成，正在复制为 draw 标签…",
        cleaning: "清理中间标签…",
        done: "完成",
        error: "失败"
      };
      var pct = typeof ensure.pct === "number" ? ensure.pct : null;

      return jsx.jsx("div", {
        className: "igc-guide",
        "data-open": true,
        onClick: function (e) { if (e.target === e.currentTarget) props.onClose(); },
        children: jsx.jsxs("div", { className: "igc-guide-box", children: [
          jsx.jsxs("div", { className: "igc-guide-head", children: [
            jsx.jsx("h3", { className: "igc-guide-title", children: "环境准备 · 使用「试一试」生成图片" }),
            jsx.jsx("button", { type: "button", className: "igc-guide-close", "aria-label": "关闭", title: "关闭 (Esc)", onClick: props.onClose, children: "✕" })
          ] }),

          jsx.jsxs("div", { className: "igc-guide-step", children: [
            jsx.jsx("h4", { children: "第 1 步 · 启动 ollama" }),
            s.running
              ? jsx.jsx("div", { className: "igc-guide-note", children: [jsx.jsx("span", { className: "igc-guide-ok", children: "✓ ollama 已在本机运行（127.0.0.1:11434）" })] })
              : jsx.jsxs("div", { className: "igc-guide-note", children: [
                  jsx.jsx("div", { children: [jsx.jsx("span", { className: "igc-guide-bad", children: "✗ 未检测到 ollama" }), " — 请先安装并启动："] }),
                  jsx.jsx("div", { className: "igc-guide-cmd", children: ["# macOS", "brew install ollama", "ollama serve", "", "# 或从 https://ollama.com/download 下载桌面版并打开"].join("\n") }),
                  jsx.jsx("div", { children: "启动后点「重新检测」；面板打开期间也会每 2.5 秒自动重试。" })
                ] })
          ] }),

          jsx.jsxs("div", { className: "igc-guide-step", children: [
            jsx.jsx("h4", { children: "第 2 步 · 安装 draw 模型" }),
            s.drawReady
              ? jsx.jsx("div", { className: "igc-guide-note", children: [jsx.jsx("span", { className: "igc-guide-ok", children: "✓ draw 模型已就绪" })] })
              : ensure.active
                ? jsx.jsxs("div", { className: "igc-guide-note", children: [
                    jsx.jsx("div", { children: phaseText[ensure.phase] || ensure.phase }),
                    pct !== null ? jsx.jsx("div", { className: "igc-guide-bar", children: jsx.jsx("i", { style: { width: Math.min(100, Math.max(2, pct)) + "%" } }) }) : null,
                    ensure.tail ? jsx.jsx("div", { className: "igc-guide-tail", children: ensure.tail }) : null
                  ] })
                : jsx.jsxs("div", { className: "igc-guide-note", children: [
                    jsx.jsx("div", { children: "点击「开始下载」后，宿主端将在后台执行（约 32GB）：" }),
                    jsx.jsx("div", { className: "igc-guide-cmd", children: ["ollama pull x/z-image-turbo", "ollama cp x/z-image-turbo draw   # 改名为 draw", "ollama rm x/z-image-turbo         # 清理中间标签"].join("\n") }),
                    ensure.phase === "error"
                      ? jsx.jsxs("div", { className: "igc-try-note igc-try-err", children: ["上次失败：", String(ensure.error || "未知错误"), " — 可重试"] })
                      : null,
                    ensure.tail && ensure.phase === "error" ? jsx.jsx("div", { className: "igc-guide-tail", children: ensure.tail }) : null
                  ] })
          ] }),

          jsx.jsxs("div", { className: "igc-guide-actions", children: [
            !s.running
              ? jsx.jsx("button", { type: "button", className: "igc-btn", onClick: function () { props.onRefresh(); }, children: "重新检测 ollama" })
              : null,
            !s.drawReady && !ensure.active
              ? jsx.jsx("button", { type: "button", className: "igc-btn igc-btn-primary", disabled: !s.running || starting, onClick: onEnsure, title: s.running ? "后台执行 pull + cp（约 32GB）" : "请先完成第 1 步", children: starting ? "正在启动…" : ensure.phase === "error" ? "重试下载" : "开始下载 draw 模型" })
              : null,
            s.running && s.drawReady
              ? jsx.jsxs("div", { className: "igc-guide-note", style: { flex: "1" }, children: [jsx.jsx("span", { className: "igc-guide-ok", children: "✓ 环境就绪" }), " — 回到画廊点「⚡ 试一试」即可编辑提示词并生成。"] })
              : null,
            jsx.jsx("button", { type: "button", className: "igc-btn", style: { marginLeft: "auto" }, onClick: props.onClose, children: "关闭" })
          ] })
        ] })
      });
    }

    // ───────────────────────── plugin apply ─────────────────────────
    var inject = ["slots"];
    function apply(ctx) {
      ctx.effect(function () {
        var disposers = [
          ctx.slots.inject("sidebar.footer.action", function () {
            return ctx.slots.register({
              name: "sidebar.footer.action",
              id: "dsh-image-creator-launch",
              order: 12,
              inject: function () { return {}; }
            }, Launcher);
          }),
          ctx.slots.inject("shell.overlay", function () {
            return ctx.slots.register({
              name: "shell.overlay",
              id: "dsh-image-creator",
              order: 12,
              inject: function () { return {}; }
            }, GalleryOverlay);
          })
        ];
        return function () { for (var i = 0; i < disposers.length; i++) disposers[i](); };
      }, "dsh-image-creator: launcher + gallery overlay");
    }

    exports.apply = apply;
    exports.inject = inject;
    exports.store = galleryStore;
    return module.exports;
  }
});
