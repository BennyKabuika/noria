/**
 * Light / dark theme, shared by the landing page and the app.
 *
 * The theme lives on <html data-theme="light|dark">. THEME_SCRIPT runs in <head> before the first paint:
 * it applies the saved choice (localStorage) or the OS preference, and handles clicks on any
 * [data-theme-toggle] element itself, so the switch works even before (or without) React hydration.
 */
export const THEME_KEY = "noria-theme";

export const THEME_SCRIPT = `(function(){
var d=document.documentElement,k="${THEME_KEY}";
function pref(){try{var t=localStorage.getItem(k);if(t==="light"||t==="dark")return t}catch(e){}return matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}
d.setAttribute("data-theme",pref());
document.addEventListener("click",function(e){
var b=e.target&&e.target.closest&&e.target.closest("[data-theme-toggle]");if(!b)return;
var n=d.getAttribute("data-theme")==="dark"?"light":"dark";d.setAttribute("data-theme",n);
try{localStorage.setItem(k,n)}catch(e){}
});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",function(){d.setAttribute("data-theme",pref())});
})()`;
