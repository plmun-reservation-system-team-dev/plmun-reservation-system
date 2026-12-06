App.init({ need: 'guest' });
const $ = s => document.querySelector(s);
const show = (m, ok) => $('#msg').innerHTML = `<div class="${ok ? 'ok' : 'err'}">${App.esc(m)}</div>`;
const idLabel = () => {
  const student = $('#type').value === 'Student';
  $('#idnoLabel').textContent = student ? 'Student ID number *' : 'Employee ID number *';
  $('#idno').placeholder = student ? '2XXXXXXX' : 'Employee ID number';
};
// ---- department -> program/course (cascading dropdowns) ----
const DEPTS = [
  ['CITCS', ['BSIT', 'BSCS', 'ACT']],
  ['CAS', ['BA Comm', 'BS Psych']],
  ['IPPG', ['BA PolSci', 'BPA']],
  ['CBA', ['BSA', 'BSBA', 'BS Entrep']],
  ['CCJ', ['BS Crim']],
  ['CTE', ['BEEd', 'BSEd', 'ProfEd (18 units)']],
  ['ISW', ['BASW / BSSW']],
  ['IIDE', []],                                    // no degree programs
  ['CGS', ['MBA', 'MPA', 'MAEd', 'MIT', 'MSCA', 'MSCrim / MSCJ']],
  ['COM', ['MD'], 'COM (PLMun–OsMun)'],
];
const OTHER = '__other';
const opt = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; return o; };
const isStudent = () => $('#type').value === 'Student';
(() => {
  const ds = $('#dept');
  ds.append(opt('', 'Select your department'));
  DEPTS.forEach(([d, , label]) => ds.append(opt(d, label || d)));
  ds.append(opt(OTHER, 'Others'));
})();
// the Program / Course list only ever holds the programs of the chosen department (+ Others)
const fillPrograms = () => {
  const sel = $('#prog'), d = $('#dept').value, found = DEPTS.find(x => x[0] === d);
  sel.replaceChildren();
  if (!found || !found[1].length) { sel.append(opt('', 'Select a department first')); sel.disabled = true; return; }
  sel.disabled = false;
  sel.append(opt('', 'Select your program / course'));
  found[1].forEach(pr => sel.append(opt(pr, pr)));
  sel.append(opt(OTHER, 'Others'));
};
const syncRole = () => {
  const st = isStudent(), d = $('#dept').value, deptOther = d === OTHER, noProg = d === 'IIDE';
  $('#deptOtherField').hidden = !deptOther;
  $('#deptOtherLbl').textContent = st ? 'Specify Department *' : 'Please specify your department *';
  $('#deptOther').placeholder = st ? 'Specify your department' : 'Please specify your department';
  $('#progField').hidden = !st || deptOther || noProg || !d;     // students only; hidden for IIDE and for "Others"
  $('#courseOField').hidden = !(st && deptOther);                 // Others department: optional program/course textbox
  $('#progOtherField').hidden = !(st && !deptOther && !noProg && $('#prog').value === OTHER);
  $('#yearField').hidden = !st;
  idLabel();
};
$('#type').onchange = syncRole;
$('#dept').onchange = () => { fillPrograms(); syncRole(); };
$('#prog').onchange = syncRole;
fillPrograms(); syncRole();

// ID photo: shrink it in the browser (max 1200 px, JPEG) so it uploads quickly and stays small in the database
let idPhoto = '';
function shrink(file) {
  return new Promise((ok, no) => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return no(new Error('Please choose a JPG, PNG or WEBP picture of your ID.'));
    const r = new FileReader();
    r.onerror = () => no(new Error('Could not read that file.'));
    r.onload = () => {
      const img = new Image();
      img.onerror = () => no(new Error('That file is not a valid picture.'));
      img.onload = () => {
        const k = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        let out = '';
        for (const q of [0.82, 0.65, 0.5, 0.35]) { out = c.toDataURL('image/jpeg', q); if (out.length < 450000) break; }
        ok(out);
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
}
$('#idphoto').onchange = async () => {
  const f = $('#idphoto').files[0];
  idPhoto = ''; $('#idprev').hidden = true;
  if (!f) return;
  try { idPhoto = await shrink(f); $('#idprev img').src = idPhoto; $('#idprev').hidden = false; }
  catch (err) { $('#idphoto').value = ''; show(err.message); }
};
$('#idclear').onclick = () => { idPhoto = ''; $('#idphoto').value = ''; $('#idprev').hidden = true; };
$('#f').onsubmit = async e => {
  e.preventDefault();
  const d = { last_name: $('#last').value.trim(), first_name: $('#first').value.trim(), middle_initial: $('#mi').value.trim().replace(/\./g, '').toUpperCase(), email: $('#email').value.trim(), user_type: $('#type').value, contact_number: $('#contact').value.trim(),
    department: '', course: '', year_level: isStudent() ? $('#year').value : '', password: $('#pw').value,
    id_number: $('#idno').value.trim(), id_photo: idPhoto };
  if (!d.last_name || !d.first_name || !d.email || !d.password) return show('Please fill in all required fields.');
  if (d.middle_initial && !/^\p{L}$/u.test(d.middle_initial)) return show('Middle initial must be a single letter.');
  if (!d.id_number) return show(d.user_type === 'Student' ? 'Please enter your student ID number.' : 'Please enter your employee ID number.');
  const dv = $('#dept').value;
  if (!dv) return show('Please choose your department.');
  if (dv === OTHER) {
    d.department = $('#deptOther').value.trim();
    if (!d.department) return show(isStudent() ? 'Please specify your department.' : 'Please specify your department.');
    d.course = isStudent() ? $('#courseO').value.trim() : '';   // program is optional here, and students only
  } else {
    d.department = dv;
    if (!isStudent() || dv === 'IIDE') d.course = '';           // staff/faculty and IIDE have no program
    else {
      const pv = $('#prog').value;
      if (!pv) return show('Please choose your program / course.');
      if (pv === OTHER) { d.course = $('#progOther').value.trim(); if (!d.course) return show('Please specify your program / course.'); }
      else d.course = pv;
    }
  }
  if (!d.id_photo) return show('Please upload a photo of your PLMun ID.');
  if (d.password.length < 6) return show('Password must be at least 6 characters.');
  if (d.password !== $('#pw2').value) return show('Passwords do not match.');
  await App.busy($('#go'), async () => {
    try { const r = await App.post('auth.php?action=register', d); showVerify(r); }
    catch (err) { show(err.message); scrollTo({ top: 0, behavior: 'smooth' }); }
  });
};

// ---- step 2: e-mail verification ----
let tick;
function cooldown(sec) {
  clearInterval(tick);
  const b = $('#resend');
  const upd = () => { b.disabled = sec > 0; b.textContent = sec > 0 ? `Resend code (${sec}s)` : 'Resend code'; if (sec-- <= 0) clearInterval(tick); };
  upd(); tick = setInterval(upd, 1000);
}
function showVerify(r) {
  $('#f').hidden = true; $('#vf').hidden = false;
  $('h2').textContent = 'Verify your email';
  document.querySelector('.box > .muted').textContent = 'One last step to confirm this email is yours.';
  $('#vinfo').textContent = `We sent a 6-digit code to ${r.email}. Enter it below (it expires in ${r.minutes} minutes). Check your spam folder if you don't see it.`;
  $('#code').value = ''; $('#code').focus();
  cooldown(r.resend_after || 60);
}
$('#code').oninput = () => $('#code').value = $('#code').value.replace(/\D/g, '').slice(0, 8);
$('#vf').onsubmit = async e => {
  e.preventDefault();
  const code = $('#code').value.trim();
  if (code.length < 6) return show('Enter the code from your email.');
  await App.busy($('#vgo'), async () => {
    try { await App.post('auth.php?action=verify_email', { code }); location.href = '../../../index.html?registered=1'; }
    catch (err) { show(err.message); }
  });
};
$('#resend').onclick = async () => {
  try { const r = await App.post('auth.php?action=resend_code', {}); show(`A new code was sent to ${r.email}.`, true); cooldown(r.resend_after || 60); }
  catch (err) { show(err.message); }
};
$('#back').onclick = () => {
  clearInterval(tick);
  $('#vf').hidden = true; $('#f').hidden = false; $('#msg').innerHTML = '';
  $('h2').textContent = 'Create your account';
  document.querySelector('.box > .muted').textContent = 'Your details are saved to the PLMun reservation database.';
};
