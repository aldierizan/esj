/* Registration validation + confirmed Google Apps Script submission. */
(() => {
  'use strict';
  const form = document.getElementById('signup-form');
  if (!form) return;
  const birthdayInput = form.elements.birthday;
  const ageInput = form.elements.age;
  const whatsappInput = form.elements.whatsapp;
  const submitButton = form.querySelector('button[type="submit"]');
  const submitLabel = submitButton.querySelector('.submit-label');
  const statusBox = document.getElementById('form-status');
  const requiredFields = ['name', 'birthplace', 'birthday', 'age', 'gender', 'whatsapp', 'address', 'work_experience', 'job_interest'];
  const fieldLimits = { name: 150, birthplace: 150, whatsapp: 30, address: 2000, question: 3000, work_experience: 3000, job_interest: 300 };
  let sending = false;
  let submissionId = '';
  let lastSignature = '';
  const maxFileBytes = 5 * 1024 * 1024;
  const docConfig = {
    resume: { required: true, formats: ['pdf'], en: 'CV', id: 'CV' },
    photo: { required: false, formats: ['jpg', 'png'], en: 'photo', id: 'pas foto' },
    skck: { required: false, formats: ['pdf', 'jpg', 'png'], en: 'SKCK', id: 'SKCK' }
  };
  const translations = {
    en: { size: 'This file exceeds 5 MB. Choose a smaller file.', empty: 'This file is empty.', invalid: 'The file does not match its format. Please choose another file.', read: 'This file could not be read. Please choose it again.', multiple: 'Attach only one file at a time.', ready: 'Ready to submit', checking: 'Checking file...', rejected: 'File needs attention', sending: 'Submitting with your registration...', required: 'Please attach your CV to continue.', submit: 'Submit Registration', submitting: 'Submitting...', outdated: 'The registration service needs an update. Please contact our team.' },
    id: { size: 'Ukuran file melebihi 5 MB. Pilih file yang lebih kecil.', empty: 'File ini kosong.', invalid: 'Isi file tidak sesuai format. Silakan pilih file lain.', read: 'File tidak dapat dibaca. Silakan pilih ulang.', multiple: 'Lampirkan satu file saja.', ready: 'Siap dikirim', checking: 'Memeriksa file...', rejected: 'File perlu diperbaiki', sending: 'Mengirim bersama pendaftaran...', required: 'Silakan lampirkan CV untuk melanjutkan.', submit: 'Kirim Pendaftaran', submitting: 'Mengirim...', outdated: 'Layanan pendaftaran perlu diperbarui. Silakan hubungi tim kami.' }
  };
  const lang = () => document.documentElement.lang === 'id' ? 'id' : 'en';
  const copy = () => translations[lang()];
  const formatSize = (bytes) => bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(2)} MB` : `${Math.ceil(bytes / 1024)} KB`;
  const mime = { pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png' };
  function fileFormat(file) {
    const ext = file.name.split('.').pop().toLowerCase().replace(/^jpeg$/, 'jpg');
    return Object.hasOwn(mime, ext) && (!file.type || file.type === mime[ext]) ? ext : '';
  }
  function signatureFormat(bytes) {
    if (bytes.length >= 5 && String.fromCharCode(...bytes.subarray(0, 5)) === '%PDF-') return 'pdf';
    if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'jpg';
    if (bytes.length >= 8 && bytes.subarray(0, 8).join(',') === '137,80,78,71,13,10,26,10') return 'png';
    return '';
  }
  function createUploader(key, config) {
    const byId = (suffix) => document.getElementById(`${key}-${suffix}`);
    const input = form.elements[key];
    const field = byId('field'), upload = byId('upload'), dropzone = byId('dropzone'), card = byId('selected');
    const name = byId('filename'), size = byId('filesize'), badge = byId('file-badge'), status = byId('file-status');
    const replace = byId('replace'), remove = byId('remove');
    let file = null, issue = '', notice = '', checking = false, revision = 0, dragDepth = 0;
    function basicIssue(candidate) {
      if (!config.formats.includes(fileFormat(candidate))) return 'type';
      if (!candidate.size) return 'empty';
      if (candidate.size > maxFileBytes) return 'size';
      return '';
    }
    function message(code) {
      if (code === 'type') {
        const formats = config.formats.map(x => x.toUpperCase()).join(', ');
        return lang() === 'id' ? `Pilih file dengan format ${formats}.` : `Please choose a ${formats} file.`;
      }
      return copy()[code];
    }
    function render() {
      const t = copy();
      dropzone.hidden = !!file;
      card.hidden = !file;
      input.tabIndex = file ? -1 : 0;
      input.disabled = sending;
      replace.disabled = sending;
      remove.disabled = sending;
      const removeLabel = lang() === 'id' ? `Hapus ${config.id}` : `Remove ${config.en}`;
      const changeLabel = lang() === 'id' ? `Ganti ${config.id}` : `Change ${config.en}`;
      remove.setAttribute('aria-label', removeLabel); remove.title = removeLabel;
      replace.setAttribute('aria-label', changeLabel);
      upload.classList.toggle('is-busy', sending);
      field.classList.toggle('has-error', !!(issue || notice));
      if (file) {
        name.textContent = file.name; name.title = file.name;
        size.textContent = formatSize(file.size);
        const format = fileFormat(file);
        badge.textContent = format ? format.toUpperCase() : 'FILE';
        badge.closest('.resume-file-icon').classList.toggle('is-image', format === 'jpg' || format === 'png');
        status.textContent = issue || notice ? t.rejected : checking ? t.checking : sending ? t.sending : t.ready;
      } else {
        name.textContent = ''; name.removeAttribute('title'); size.textContent = ''; status.textContent = '';
      }
      if (issue || notice) setError(key, message(issue || notice)); else clearError(key);
      replace.setAttribute('aria-invalid', String(!!(issue || notice)));
      replace.setAttribute('aria-describedby', `error-${key}`);
    }
    async function select(candidate) {
      const current = ++revision;
      file = candidate || null;
      issue = file ? basicIssue(file) : ''; notice = '';
      checking = !!file && !issue;
      render();
      if (!checking) return;
      let problem = '';
      try {
        const bytes = new Uint8Array(await candidate.slice(0, 8).arrayBuffer());
        if (signatureFormat(bytes) !== fileFormat(candidate)) problem = 'invalid';
      } catch (_) { problem = 'read'; }
      if (current !== revision) return;
      checking = false; issue = problem; render();
    }
    input.addEventListener('change', () => { if (!sending && input.files[0]) select(input.files[0]); });
    replace.addEventListener('click', () => { if (!sending) { input.value = ''; input.click(); } });
    remove.addEventListener('click', () => {
      if (sending) return;
      input.value = ''; select(null); input.focus();
    });
    const isFileDrag = event => Array.from(event.dataTransfer?.types || []).includes('Files');
    upload.addEventListener('dragenter', event => {
      if (!isFileDrag(event)) return; event.preventDefault();
      if (!sending) { dragDepth++; upload.classList.add('is-dragover'); }
    });
    upload.addEventListener('dragover', event => {
      if (!isFileDrag(event)) return; event.preventDefault(); event.dataTransfer.dropEffect = sending ? 'none' : 'copy';
    });
    upload.addEventListener('dragleave', () => {
      dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) upload.classList.remove('is-dragover');
    });
    upload.addEventListener('drop', event => {
      event.preventDefault(); dragDepth = 0; upload.classList.remove('is-dragover');
      if (sending) return;
      const files = event.dataTransfer?.files;
      if (!files?.length) return;
      if (files.length > 1) { notice = 'multiple'; render(); return; }
      try { input.files = files; } catch (_) { input.value = ''; }
      select(files[0]);
    });
    return {
      key, input, render,
      get file() { return file; },
      reset() { input.value = ''; select(null); },
      validate() {
        if (file) issue = issue || basicIssue(file);
        else if (config.required) issue = 'required';
        render();
        return !issue && !notice && !checking;
      },
      focus() { (file ? replace : input).focus(); },
      markInvalid() { issue = 'invalid'; render(); }
    };
  }
  const uploaders = Object.entries(docConfig).map(([key, config]) => createUploader(key, config));
  const renderDocuments = () => uploaders.forEach(u => u.render());
  form.addEventListener('reset', () => uploaders.forEach(u => u.reset()));
  document.addEventListener('ejm:languagechange', () => {
    renderDocuments(); submitLabel.textContent = sending ? copy().submitting : copy().submit;
  });

  const dateParts = (date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()];
  const localISODate = () => dateParts(new Date()).map((part, i) => i ? String(part).padStart(2, '0') : part).join('-');
  function calculateAge(value) {
    const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!parts) return '';
    const [year, month, day] = parts.slice(1).map(Number);
    const birth = new Date(0);
    birth.setFullYear(year, month - 1, day);
    birth.setHours(0, 0, 0, 0);
    if (birth.getFullYear() !== year || birth.getMonth() !== month - 1 || birth.getDate() !== day || value < birthdayInput.min || value > localISODate()) return '';
    const today = dateParts(new Date());
    return today[0] - year - ((today[1] < month || (today[1] === month && today[2] < day)) ? 1 : 0);
  }
  // Do not rewrite min/max while the user types: Chromium rebuilds the
  // native date editor and can lose digits in the year segment.
  function updateBirthdayLimit() {
    const today = localISODate();
    if (birthdayInput.max !== today) birthdayInput.max = today;
  }
  function updateAge() {
    ageInput.value = calculateAge(birthdayInput.value);
  }
  updateBirthdayLimit();
  updateAge();
  birthdayInput.addEventListener('input', updateAge);
  birthdayInput.addEventListener('change', () => { updateAge(); clearError('birthday'); clearError('age'); });
  window.addEventListener('pageshow', () => { updateBirthdayLimit(); updateAge(); });
  whatsappInput.addEventListener('input', () => {
    whatsappInput.value = whatsappInput.value.replace(/[^0-9+()\-\s]/g, '');
  });

  function setError(name, message) {
    const field = form.elements[name];
    const error = form.querySelector(`[data-error-for="${name}"]`);
    field?.classList.add('is-invalid');
    field?.setAttribute('aria-invalid', 'true');
    if (error) error.textContent = message;
  }
  function clearError(name) {
    form.elements[name]?.classList.remove('is-invalid');
    form.elements[name]?.removeAttribute('aria-invalid');
    const error = form.querySelector(`[data-error-for="${name}"]`);
    if (error) error.textContent = '';
  }
  function showStatus(type, message) {
    statusBox.className = `form-status show ${type}`;
    statusBox.textContent = message;
  }
  form.querySelectorAll('input, select, textarea').forEach((field) => {
    if (field.type === 'file') return;
    field.addEventListener('input', () => clearError(field.name));
    field.addEventListener('change', () => clearError(field.name));
  });
  renderDocuments();
  function validate() {
    updateAge();
    const names = new Set([...requiredFields, ...Object.keys(fieldLimits)]);
    names.forEach(clearError);
    let valid = true;
    const fail = (name, message) => { valid = false; setError(name, message); };
    requiredFields.forEach((name) => {
      if (!String(form.elements[name].value).trim()) fail(name, 'This field is required / Wajib diisi.');
    });
    if (birthdayInput.value && ageInput.value === '') fail('birthday', 'Please enter a valid birthday / Masukkan tanggal lahir yang valid.');
    const digits = whatsappInput.value.replace(/\D/g, '');
    if (whatsappInput.value && (digits.length < 9 || digits.length > 15)) fail('whatsapp', 'Please enter a valid WhatsApp number / Masukkan nomor WhatsApp yang valid.');
    Object.entries(fieldLimits).forEach(([name, limit]) => {
      if (form.elements[name].value.length > limit) fail(name, `Maximum ${limit} characters / Maksimum ${limit} karakter.`);
    });
    uploaders.forEach(u => { if (!u.validate()) valid = false; });
    return valid;
  }
  const newSubmissionId = () => {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    if (window.crypto?.getRandomValues) return Array.from(window.crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, '0')).join('');
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  };
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    if (!validate()) {
      showStatus('error', 'Please check the highlighted fields / Mohon periksa kolom yang ditandai.');
      const invalid = form.querySelector('.is-invalid');
      const uploader = uploaders.find(u => u.input === invalid);
      if (uploader) uploader.focus(); else if (invalid) invalid.focus(); else uploaders.find(u => !u.validate())?.focus();
      return;
    }
    let endpoint;
    try {
      endpoint = new URL(form.dataset.endpoint);
      if (endpoint.protocol !== 'https:' || endpoint.hostname !== 'script.google.com' || !/^\/macros\/s\/[^/]+\/exec$/.test(endpoint.pathname)) throw new Error();
    } catch (_) {
      showStatus('error', 'Registration is not connected yet. Please contact our team on WhatsApp. / Formulir belum terhubung. Silakan hubungi tim kami melalui WhatsApp.');
      return;
    }
    const fields = new FormData(form);
    const documents = uploaders.map(u => ({ uploader: u, file: u.file }));
    uploaders.forEach(u => fields.delete(u.key));
    const payload = new URLSearchParams(fields);
    payload.set('schema_version', '4');
    payload.set('validation_version', '5');
    sending = true;
    submitButton.disabled = true;
    submitLabel.textContent = copy().submitting;
    renderDocuments();
    form.setAttribute('aria-busy', 'true');
    showStatus('pending', 'Submitting your registration / Mengirim pendaftaran...');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120000);
    try {
      // Check the deployed backend before POST, so an old deployment cannot silently omit documents.
      const health = await fetch(endpoint.href, { method: 'GET', mode: 'cors', credentials: 'omit', redirect: 'follow', cache: 'no-store', signal: controller.signal });
      const version = health.ok ? await health.json() : null;
      if (version?.schemaVersion !== 4 || version?.validationVersion !== 5) {
        showStatus('error', copy().outdated); return;
      }
      for (const { uploader, file } of documents) {
        if (!file) continue;
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (signatureFormat(bytes) !== fileFormat(file)) {
          uploader.markInvalid(); showStatus('error', copy().invalid); return;
        }
        let binary = '';
        for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
        // URL-safe Base64 keeps request size bounded even for binary images.
        payload.set(`${uploader.key}_base64`, btoa(binary).replace(/\+/g, '-').replace(/\//g, '_'));
      }
      const signature = payload.toString();
      if (!submissionId || signature !== lastSignature) submissionId = newSubmissionId();
      lastSignature = signature;
      payload.set('submission_id', submissionId);
      // URLSearchParams uses form encoding: no JSON preflight, no opaque no-cors response.
      const response = await fetch(endpoint.href, {
        method: 'POST',
        body: payload,
        mode: 'cors',
        credentials: 'omit',
        redirect: 'follow',
        signal: controller.signal
      });
      if (!response.ok) throw new Error('Response not readable.');
      const result = await response.json();
      if (result.success === false) {
        const message = typeof result.message === 'string' ? result.message : 'Please check your details and try again.';
        showStatus('error', message);
        return;
      }
      // Do not report a save unless the backend confirms the current schema and mandatory-field rules.
      if (result.success !== true || result.schemaVersion !== 4 || result.validationVersion !== 5 || result.submission_id !== submissionId) throw new Error('Unconfirmed save.');
      form.reset();
      updateAge();
      submissionId = '';
      lastSignature = '';
      showStatus('success', 'Registration saved successfully. Thank you! / Pendaftaran berhasil disimpan. Terima kasih!');
      statusBox.focus({ preventScroll: true });
      statusBox.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' });
    } catch (_) {
      // A lost response does not prove the server failed to save. Keep fields and retry ID.
      showStatus('error', 'We could not confirm whether your registration was saved. Your entries are still here. Please contact our team before submitting again. / Status penyimpanan belum dapat dikonfirmasi. Data isian tetap tersedia. Hubungi tim kami sebelum mengirim ulang.');
    } finally {
      clearTimeout(timeout);
      sending = false;
      submitButton.disabled = false;
      submitLabel.textContent = copy().submit;
      renderDocuments();
      form.removeAttribute('aria-busy');
    }
  });
})();
