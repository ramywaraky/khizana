#!/usr/bin/env python3
"""Build the GitHub Pages version of خزانة (Khizana) from the claude.ai source (v3.html).
Usage: python3 build.py /path/to/v3.html   -> writes index.html next to this script."""
import sys, os, re
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), 'v3.html')
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'index.html')
s = open(src, encoding='utf-8').read()
def rep(a, b):
    global s
    assert s.count(a) == 1, ('not found once', a[:80], s.count(a))
    s = s.replace(a, b)

FB = '10.12.2'
import time as _t; VER = _t.strftime('%Y%m%d%H%M')
rep('<link rel="apple-touch-icon" href="qurush.png">', f'''<link rel="apple-touch-icon" href="icons/icon-180.png">
<link rel="manifest" href="manifest.json">
<meta name="theme-color" content="#f6f4f1">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="خزانة">
<script src="vendor/firebase-app-compat.js"></script>
<script src="vendor/firebase-auth-compat.js"></script>
<script src="vendor/firebase-firestore-compat.js"></script>
<script src="firebase-config.js?v={VER}"></script>
<script src="vendor/firebase-ai.js?v={VER}"></script>
<script src="shim.js?v={VER}"></script>''')

# invite card: email based
s, n = re.subn(r'<ol style="padding-inline-start:20px;font-size:15px;margin-top:0"><li>افتح قائمة <b>المشاركة \(Share\)</b>.*?</ol>',
  '''<p style="margin-top:0;font-size:15px">اكتب إيميل Google بتاع زوجتك أو أي فرد من البيت، وابعتله الرابط.</p>
    <form id="invForm" style="display:flex;gap:8px"><input id="invEmail" type="email" dir="ltr" placeholder="name@gmail.com" autocomplete="off"><button class="gbtn o" style="min-width:72px">أضف</button></form>
    <div id="invList" style="margin:10px 0"></div>''', s, flags=re.S)
assert n == 1, 'invite ol'
rep("افتحي الرابط ده بحساب Claude بتاعك وسجّلي أي مصروف من زر +:\\n[الصق رابط خزانة هنا]';",
    "ادخلي بحساب Google بتاعك من الرابط ده، وسجّلي أي مصروف من زر +:\\n'+(window.QFB?QFB.url:'');")
rep("toast('نُسخت الرسالة، الصقها في واتساب مع الرابط')", "toast('نُسخت الرسالة بالرابط، الصقها في واتساب')")

# out screen: real Google sign-out link
rep('<button id="inBtn"></button>', '<button id="inBtn"></button><button id="gOut" class="pinx" style="margin-top:14px">الخروج من حساب Google</button>')

EXTRA = r'''
<script>
(function(){
  const $=id=>document.getElementById(id);
  if(window.QFB){
    $('gOut').onclick=()=>{if(confirm('الخروج من حساب Google على الجهاز ده؟'))QFB.signOut()};
    const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    QFB.watch((L)=>{$('invList').innerHTML=L.length?L.map((e,i)=>`<div class="tx" style="padding:8px 0"><span class="tc"><span class="t1" dir="ltr" style="text-align:start">${esc(e)}</span><span class="t2">${i===0?'صاحب البيت':'مسموح له يدخل'}</span></span>${i===0?'':`<span class="ctl"><button data-invdel="${esc(e)}" aria-label="شيل">✕</button></span>`}</div>`).join(''):''});
    $('invForm').onsubmit=async e=>{e.preventDefault();const v=$('invEmail').value;try{await QFB.add(v);$('invEmail').value='';alert('اتضاف. ابعتله الرابط من زرار «انسخ رسالة الدعوة».')}catch(er){alert('اكتب إيميل صحيح')}};
    $('invList').onclick=async e=>{const b=e.target.closest('[data-invdel]');if(b&&confirm('تشيل '+b.dataset.invdel+' من البيت؟'))await QFB.remove(b.dataset.invdel)};
  }else{ $('gOut').hidden=true; }
  if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
</script>
</body>'''
assert s.count('</body>') == 1
s = s.replace('</body>', EXTRA)
open(out, 'w', encoding='utf-8').write(s)
print('wrote', out, len(s))
