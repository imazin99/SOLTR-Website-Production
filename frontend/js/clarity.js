/* ═══════════════════════════════════════════════════
   SOLTR — frontend/js/clarity.js

   Microsoft Clarity — base tracking installation (session recording +
   heatmaps) for the public storefront only.

   Included via <script src="js/clarity.js"> in the <head> of every
   public-facing page (home, product, cart/checkout, account, wishlist,
   auth, policy, thank-you). Intentionally NOT included on
   frontend/dashboard/* (admin dashboard + admin login) — the admin
   surface is not part of the customer journey this is meant to track.

   Base installation only, exactly as provided by Microsoft Clarity:
   - No custom events (clarity("event", ...), clarity("set", ...), etc.)
   - No identify() calls
   - No PII (email, phone, address, password, tokens/JWTs, payment info,
     or any other sensitive customer data) is passed to Clarity by this
     file or anywhere else in the SOLTR frontend.
════════════════════════════════════════════════════ */
(function(c,l,a,r,i,t,y){
    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "ycai6sfaxp");
