const STORAGE_KEY = 'studentPortal.students';
let students = loadStudents();
let photoDataUrl = null; // holds resized photo for the form currently being filled

const form = document.getElementById('studentForm');
const editIdInput = document.getElementById('editId');
const formTitle = document.getElementById('formTitle');
const submitBtn = document.getElementById('submitBtn');
const resetBtn = document.getElementById('resetBtn');
const photoInput = document.getElementById('photo');
const photoPreview = document.getElementById('photoPreview');
const studentGrid = document.getElementById('studentGrid');
const emptyState = document.getElementById('emptyState');
const filterCourse = document.getElementById('filterCourse');
const sortBy = document.getElementById('sortBy');
const navSearch = document.getElementById('navSearch');
const exportCsvBtn = document.getElementById('exportCsvBtn');
const themeToggle = document.getElementById('themeToggle');
const hamburgerBtn = document.getElementById('hamburgerBtn');
const navLinks = document.getElementById('navLinks');
const courseGrid = document.getElementById('courseGrid');
const coursesEmptyState = document.getElementById('coursesEmptyState');

function loadStudents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Failed to load students', e);
    return [];
  }
}

function saveStudents() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
  } catch (e) {
    showToast('Storage limit reached. Try removing photos.', 'error');
  }
}


function validateField(name, value) {
  switch (name) {
    case 'fullName':
      if (!value.trim()) return 'Full name is required.';
      if (value.trim().length < 2) return 'Name is too short.';
      return '';
    case 'email': {
      if (!value.trim()) return 'Email is required.';
      const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!re.test(value)) return 'Please enter a valid email address.';
      const editId = editIdInput.value;
      const dup = students.find(s => s.email.toLowerCase() === value.toLowerCase() && s.id !== editId);
      if (dup) return 'This email is already registered.';
      return '';
    }
    case 'phone':
      if (!value.trim()) return 'Phone number is required.';
      if (!/^\d{10}$/.test(value)) return 'Enter a valid 10-digit phone number.';
      return '';
    case 'course':
      if (!value) return 'Please select a course.';
      return '';
    case 'gender':
      if (!value) return 'Please select a gender.';
      return '';
    default:
      return '';
  }
}

function showFieldError(field, message) {
  const errEl = document.getElementById('err-' + field);
  const inputEl = document.getElementById(field);
  if (errEl) errEl.textContent = message;
  if (inputEl) inputEl.classList.toggle('invalid', !!message);
}

function clearAllErrors() {
  ['fullName', 'email', 'phone', 'course', 'gender'].forEach(f => showFieldError(f, ''));
}

['fullName', 'email', 'phone', 'course'].forEach(id => {
  document.getElementById(id).addEventListener('blur', e => {
    showFieldError(id, validateField(id, e.target.value));
  });
});

document.querySelectorAll('input[name="gender"]').forEach(r => {
  r.addEventListener('change', () => showFieldError('gender', ''));
});

// phone: digits only
document.getElementById('phone').addEventListener('input', e => {
  e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
});

photoInput.addEventListener('change', () => {
  const file = photoInput.files[0];
  if (!file) { photoDataUrl = null; photoPreview.innerHTML = ''; return; }

  const reader = new FileReader();
  reader.onload = evt => {
    const img = new Image();
    img.onload = () => {
      const size = 120;
      const canvas = document.createElement('canvas');
      canvas.width = size; canvas.height = size;
      const ctx = canvas.getContext('2d');
      const scale = Math.max(size / img.width, size / img.height);
      const w = img.width * scale, h = img.height * scale;
      ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
      photoDataUrl = canvas.toDataURL('image/jpeg', 0.7);
      photoPreview.innerHTML = `<img src="${photoDataUrl}" alt="Preview">`;
    };
    img.src = evt.target.result;
  };
  reader.readAsDataURL(file);
});

//Form submit
form.addEventListener('submit', e => {
  e.preventDefault();

  const fullName = document.getElementById('fullName').value;
  const email = document.getElementById('email').value.trim();
  const phone = document.getElementById('phone').value;
  const course = document.getElementById('course').value;
  const genderInput = document.querySelector('input[name="gender"]:checked');
  const gender = genderInput ? genderInput.value : '';
  const dob = document.getElementById('dob').value;
  const address = document.getElementById('address').value.trim();

  const errors = {
    fullName: validateField('fullName', fullName),
    email: validateField('email', email),
    phone: validateField('phone', phone),
    course: validateField('course', course),
    gender: validateField('gender', gender),
  };

  Object.entries(errors).forEach(([field, msg]) => showFieldError(field, msg));
  if (Object.values(errors).some(Boolean)) {
    showToast('Please fix the errors in the form.', 'error');
    return;
  }

  const editId = editIdInput.value;

  if (editId) {
    const student = students.find(s => s.id === editId);
    Object.assign(student, {
      fullName: fullName.trim(), email, phone, course, gender, dob, address,
      photo: photoDataUrl !== null ? photoDataUrl : student.photo,
    });
    showToast('Student updated successfully.', 'success');
  } else {
    students.push({
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      fullName: fullName.trim(), email, phone, course, gender, dob, address,
      photo: photoDataUrl, createdAt: Date.now(),
    });
    showToast('Student registered successfully.', 'success');
  }

  saveStudents();
  resetForm();
  renderAll();
});

resetBtn.addEventListener('click', resetForm);

function resetForm() {
  form.reset();
  clearAllErrors();
  editIdInput.value = '';
  photoDataUrl = null;
  photoPreview.innerHTML = '';
  formTitle.innerHTML = '<i class="fa-solid fa-user-plus"></i> Add New Student';
  submitBtn.innerHTML = '<i class="fa-solid fa-user-plus"></i> Register Student';
}


function startEdit(id) {
  const s = students.find(s => s.id === id);
  if (!s) return;

  document.getElementById('fullName').value = s.fullName;
  document.getElementById('email').value = s.email;
  document.getElementById('phone').value = s.phone;
  document.getElementById('course').value = s.course;
  document.getElementById('dob').value = s.dob || '';
  document.getElementById('address').value = s.address || '';
  const genderRadio = document.querySelector(`input[name="gender"][value="${s.gender}"]`);
  if (genderRadio) genderRadio.checked = true;

  photoDataUrl = s.photo || null;
  photoPreview.innerHTML = s.photo ? `<img src="${s.photo}" alt="Preview">` : '';

  editIdInput.value = id;
  clearAllErrors();
  formTitle.innerHTML = '<i class="fa-solid fa-user-pen"></i> Update Student';
  submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Update Student';
  document.getElementById('formPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function deleteStudent(id) {
  const s = students.find(s => s.id === id);
  if (!s) return;
  if (!confirm(`Remove ${s.fullName} from the register?`)) return;
  students = students.filter(s => s.id !== id);
  saveStudents();
  showToast('Student removed.', 'success');
  renderAll();
}

function getFilteredSortedStudents() {
  const query = navSearch.value.trim().toLowerCase();
  const course = filterCourse.value;
  const sort = sortBy.value;

  let list = students.filter(s => {
    const matchesQuery = !query ||
      s.fullName.toLowerCase().includes(query) ||
      s.email.toLowerCase().includes(query) ||
      s.phone.includes(query) ||
      s.course.toLowerCase().includes(query);
    const matchesCourse = !course || s.course === course;
    return matchesQuery && matchesCourse;
  });

  if (sort === 'name') {
    list = list.slice().sort((a, b) => a.fullName.localeCompare(b.fullName));
  } else if (sort === 'course') {
    list = list.slice().sort((a, b) => a.course.localeCompare(b.course));
  } else {
    list = list.slice().sort((a, b) => b.createdAt - a.createdAt);
  }

  return list;
}

function renderAll() {
  renderCourseFilterOptions();
  renderGrid();
  renderStats();
  renderCourses();
}

function renderCourses() {
  const courses = [...new Set(students.map(s => s.course))].sort();
  coursesEmptyState.hidden = courses.length > 0;
  courseGrid.innerHTML = courses.map(c => {
    const count = students.filter(s => s.course === c).length;
    return `
      <div class="course-card">
        <div class="course-icon"><i class="fa-solid fa-graduation-cap"></i></div>
        <div class="course-name">${escapeHtml(c)}</div>
        <div class="course-count">${count} student${count !== 1 ? 's' : ''}</div>
      </div>`;
  }).join('');
}

function renderCourseFilterOptions() {
  const current = filterCourse.value;
  const courses = [...new Set(students.map(s => s.course))].sort();
  filterCourse.innerHTML = '<option value="">All Courses</option>' +
    courses.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  filterCourse.value = courses.includes(current) ? current : '';
}

function renderGrid() {
  const list = getFilteredSortedStudents();
  emptyState.hidden = list.length > 0;
  studentGrid.innerHTML = list.map(cardTemplate).join('');

  studentGrid.querySelectorAll('.edit-btn').forEach(btn =>
    btn.addEventListener('click', () => startEdit(btn.dataset.id)));
  studentGrid.querySelectorAll('.delete-btn').forEach(btn =>
    btn.addEventListener('click', () => deleteStudent(btn.dataset.id)));
}

function cardTemplate(s) {
  const initials = s.fullName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const avatar = s.photo ? `<img src="${s.photo}" alt="${escapeHtml(s.fullName)}">` : initials;
  return `
    <div class="student-card">
      <div class="card-top">
        <div class="card-avatar">${avatar}</div>
        <div>
          <div class="card-name">${escapeHtml(s.fullName)}</div>
          <div class="card-course-tag">${escapeHtml(s.course)}</div>
        </div>
      </div>
      <div class="card-detail"><i class="fa-solid fa-envelope"></i> ${escapeHtml(s.email)}</div>
      <div class="card-detail"><i class="fa-solid fa-phone"></i> ${escapeHtml(s.phone)}</div>
      <div class="card-detail"><i class="fa-solid fa-venus-mars"></i> ${escapeHtml(s.gender)}</div>
      <div class="card-actions">
        <button class="edit-btn" data-id="${s.id}"><i class="fa-solid fa-pen"></i> Edit</button>
        <button class="delete-btn" data-id="${s.id}"><i class="fa-solid fa-trash"></i> Delete</button>
      </div>
    </div>`;
}

function renderStats() {
  document.getElementById('statTotal').textContent = students.length;
  document.getElementById('statMale').textContent = students.filter(s => s.gender === 'Male').length;
  document.getElementById('statFemale').textContent = students.filter(s => s.gender === 'Female').length;
  document.getElementById('statCourses').textContent = new Set(students.map(s => s.course)).size;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

navSearch.addEventListener('input', renderGrid);
filterCourse.addEventListener('change', renderGrid);
sortBy.addEventListener('change', renderGrid);

exportCsvBtn.addEventListener('click', () => {
  if (students.length === 0) {
    showToast('No students to export.', 'error');
    return;
  }
  const headers = ['Full Name', 'Email', 'Phone', 'Course', 'Gender', 'Date of Birth', 'Address'];
  const rows = students.map(s => [s.fullName, s.email, s.phone, s.course, s.gender, s.dob || '', s.address || '']);
  const csv = [headers, ...rows]
    .map(row => row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'students.csv';
  a.click();
  URL.revokeObjectURL(url);
  showToast('CSV exported.', 'success');
});


function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icon = type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation';
  toast.innerHTML = `<i class="fa-solid ${icon}"></i><span>${escapeHtml(message)}</span>`;
  document.getElementById('toastContainer').appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}


function initTheme() {
  const saved = localStorage.getItem('studentPortal.theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon(saved);
}

function updateThemeIcon(theme) {
  themeToggle.innerHTML = theme === 'dark'
    ? '<i class="fa-solid fa-sun"></i>'
    : '<i class="fa-solid fa-moon"></i>';
}

themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('studentPortal.theme', next);
  updateThemeIcon(next);
});

hamburgerBtn.addEventListener('click', () => {
  navLinks.classList.toggle('open');
});


const navAnchors = navLinks.querySelectorAll('a');
navAnchors.forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    const targetId = link.getAttribute('href').slice(1);
    const target = document.getElementById(targetId);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });

    navAnchors.forEach(a => a.classList.remove('active'));
    link.classList.add('active');

    navLinks.classList.remove('open');
  });
});

initTheme();
renderAll();