(function(){
  var root = document.querySelector('.bp2-page');
  if (!root) return;
  function init(){
    /* order button label (the store language is still English) */
    var btn = root.querySelector('.single_add_to_cart_button');
    if (btn) btn.textContent = 'להזמנה עכשיו';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
