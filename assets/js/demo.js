
/* demo screens: local state only, nothing leaves the browser */
(function(){
  window.EnayaDemo = {
    save: function(k,v){ try{ localStorage.setItem('enaya.demo.'+k, JSON.stringify(v)); }catch(e){} },
    load: function(k,d){ try{ var v=localStorage.getItem('enaya.demo.'+k); return v?JSON.parse(v):d; }catch(e){ return d; } }
  };
  // report screen
  var f = document.getElementById('reportForm');
  if (f) {
    f.addEventListener('submit', function(e){
      e.preventDefault();
      var data = {};
      ['sys','dia','pulse','temp','sugar','note','next'].forEach(function(n){
        var el=f.elements[n]; if(el) data[n]=el.value;
      });
      data.arrived = EnayaDemo.load('arrived','');
      data.sentAt = new Date().toISOString();
      EnayaDemo.save('report', data);
      location.href = 'sent.html';
    });
  }
  // arrival screen
  var arrive = document.getElementById('arriveBtn');
  if (arrive) {
    var saved = EnayaDemo.load('arrived','');
    if (saved) {
      var chip0 = document.getElementById('stateChip');
      if (chip0) { chip0.className='chip ok'; chip0.textContent='جوه الزيارة'; }
      var r0 = document.getElementById('arrivedRow'); if (r0) r0.hidden=false;
      var n0 = document.getElementById('nextBtn'); if (n0) n0.hidden=false;
      arrive.hidden = true;
    }
    arrive.addEventListener('click', function(){
      var t = new Date();
      var hh = String(t.getHours()).padStart(2,'0'), mm = String(t.getMinutes()).padStart(2,'0');
      EnayaDemo.save('arrived', hh+':'+mm);
      var chip = document.getElementById('stateChip');
      if (chip) { chip.className='chip ok'; chip.textContent='جوه الزيارة'; }
      var r = document.getElementById('arrivedRow'); if (r) { r.hidden=false; r.querySelector('b').textContent = hh+':'+mm; }
      var n = document.getElementById('nextBtn'); if (n) n.hidden=false;
      arrive.hidden = true;
      var c = document.getElementById('arriveCard');
      if (c) c.innerHTML = '<div class="ok-big">✓</div><h2>تم تسجيل الوصول</h2><p class="sub">الوقت اتسجل على الزيارة، والأهل شافوا إن الممرضة وصلت.</p>';
    });
  }
  // fill any [data-load] slots
  document.querySelectorAll('[data-load]').forEach(function(el){
    var v = EnayaDemo.load(el.getAttribute('data-load'), '');
    if (v) el.textContent = v;
  });
  // meds checkboxes
  document.querySelectorAll('[data-med]').forEach(function(cb){
    var key = 'med.'+cb.getAttribute('data-med');
    cb.checked = !!EnayaDemo.load(key, false);
    cb.addEventListener('change', function(){ EnayaDemo.save(key, cb.checked); });
  });
})();
