(function(){var re=/(buy template|new template!?|buy now|get this template|purchase template)/i;
function sweep(){try{document.querySelectorAll("div,a,button,aside,section").forEach(function(el){var cs=getComputedStyle(el);if(cs.position!=="fixed"&&cs.position!=="sticky")return;var t=(el.textContent||"").trim();if(t.length<140&&re.test(t)&&!el.querySelector("nav,main,h1"))el.remove()})}catch(e){}}
new MutationObserver(sweep).observe(document.documentElement,{childList:true,subtree:true});sweep();})();
