const form = document.getElementById('spya-volunteer-form');
const statusMsg = document.getElementById('volunteer-form-status');
const volunteerList = document.getElementById('spya-volunteer-list');

// READ: Fetch all volunteers from SQLite and render them
async function loadVolunteers() {
  if (!volunteerList) return;

  try {
    const res = await fetch('/api/volunteers');
    const volunteers = await res.json();

    if (volunteers.length === 0) {
      volunteerList.innerHTML = '<li class="list-group-item">No volunteers signed up yet.</li>';
      return;
    }

    volunteerList.innerHTML = volunteers
      .map((v) => {
        const isVerified = v.status === 'Verified';
        const nextStatus = isVerified ? 'Pending' : 'Verified';
        const badgeClass = isVerified ? 'bg-success' : 'bg-warning text-dark';

        return `
        <li class="list-group-item d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <strong>${escapeHTML(v.full_name)}</strong>
            <span class="text-muted"> — ${escapeHTML(v.sport)} (${escapeHTML(v.role)})</span>
            <span class="badge ${badgeClass} ms-2">${escapeHTML(v.status || 'Pending')}</span>
          </div>
          <div class="btn-group btn-group-sm">
            <button 
              type="button" 
              class="btn btn-outline-primary" 
              onclick="toggleVolunteerStatus(${v.id}, '${nextStatus}')">
              ${isVerified ? 'Mark Pending' : 'Verify'}
            </button>
            <button 
              type="button" 
              class="btn btn-outline-danger" 
              onclick="deleteVolunteer(${v.id})">
              Remove
            </button>
          </div>
        </li>`;
      })
      .join('');
  } catch (err) {
    volunteerList.innerHTML = '<li class="list-group-item text-danger">Unable to load volunteers.</li>';
  }
}

// CREATE: Handle form submission
if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    statusMsg.textContent = 'Saving...';

    const payload = {
      full_name: document.getElementById('vol-name').value,
      email: document.getElementById('vol-email').value,
      phone: document.getElementById('vol-phone').value,
      sport: document.getElementById('vol-sport').value,
      role: document.getElementById('vol-role').value,
    };

    const res = await fetch('/api/volunteers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      statusMsg.className = 'mt-3 text-center text-success fw-bold';
      statusMsg.textContent = 'Thank you! Volunteer added to database.';
      form.reset();
      loadVolunteers();
    } else {
      statusMsg.className = 'mt-3 text-center text-danger';
      statusMsg.textContent = 'Error saving form. Please fill out all fields.';
    }
  });
}

// UPDATE: Toggle status in SQLite
async function toggleVolunteerStatus(id, newStatus) {
  const res = await fetch(`/api/volunteers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: newStatus }),
  });

  if (res.ok) {
    loadVolunteers();
  }
}

// DELETE: Remove record from SQLite
async function deleteVolunteer(id) {
  const res = await fetch(`/api/volunteers/${id}`, {
    method: 'DELETE',
  });

  if (res.ok) {
    loadVolunteers();
  }
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

loadVolunteers();