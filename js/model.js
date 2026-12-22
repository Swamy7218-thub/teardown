/* The water and payback model behind the simulator. Units: MW, thousand litres (kL) a day, lakh rupees.
   Base case and formulas come from the AcquaHT investor deck, December 2026. Change numbers here only. */
(function(root){
  var M={litresPerKwh:1.5,targetCycles:5,uptime:.92,priceControl:15,priceRecovery:80,sizeExp:.62,
         controlFixed:2.0,controlVar:3.11,recoveryFixed:3.2,recoveryVar:12.42,baseDrain:77.42};
  function run(o){ // o: {mw, price, cycles, ret, both}
    var E=o.mw*M.litresPerKwh*24, C0=o.cycles, C1=Math.max(C0,M.targetCycles), s=o.mw/10, k=Math.pow(s,M.sizeExp);
    var before=E*C0/(C0-1), control=E*C1/(C1-1);
    var capC=C0<M.targetCycles?M.priceControl*k:0, opC=capC?M.controlFixed+M.controlVar*s:0;
    var after=control, cap=capC, op=opC, drain=E/(C1-1);
    if(o.both){ var B=E/(C1-1+o.ret); drain=B*(1-o.ret); after=M.uptime*B*C1+(1-M.uptime)*control;
      cap+=M.priceRecovery*k; op+=M.recoveryFixed+M.recoveryVar*(B/M.baseDrain); }
    var net=(before-after)*365*o.price/1e5-op;
    return {evap:E,before:before,after:after,drainBefore:E/(C0-1),drainAfter:drain,saved:before-after,pct:100*(1-after/before),price:cap,net:net,payback:cap&&net>0?cap/net:Infinity};
  }
  root.AcquaModel={params:M,run:run}; if(typeof module!=='undefined') module.exports=root.AcquaModel;
})(typeof window!=='undefined'?window:globalThis);
