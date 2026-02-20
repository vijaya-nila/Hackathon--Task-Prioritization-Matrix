    
        // STATE
        const state = {
            mode: null,
            user: null,
            team: null,
            tasks: [],
            logs: [],
            quadrant: 'q1',
            editing: null,
            taskType: '',
            history: ['intro-page'],
            reminderEnabled: false,
            selectedReminder: 'none',
            suggestedQuadrant: null,
            reminderIntervals: []
        };
        let teamMembers = [];
        const COLORS = ['#ec4899','#f97316','#eab308','#22c55e','#06b6d4','#3b82f6','#8b5cf6'];

        // INIT
        document.addEventListener('DOMContentLoaded', () => {
            initTheme();
            playIntro();
            initForms();
            initDragDrop();
            initRealTimeSuggestions();
        });

        function initTheme() {
            document.documentElement.setAttribute('data-theme', localStorage.getItem('qt-theme') || 'dark');
        }

        function toggleTheme() {
            const current = document.documentElement.getAttribute('data-theme');
            const next = current === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', next);
            localStorage.setItem('qt-theme', next);
        }

        // NAVIGATION
        function goBack() {
            if (state.history.length > 1) {
                state.history.pop();
                showPage(state.history[state.history.length - 1], false);
            }
        }

        function showPage(id, add = true) {
            document.querySelectorAll('.page').forEach(p => { p.classList.remove('active'); p.style.opacity = '0'; });
            setTimeout(() => {
                const p = document.getElementById(id);
                if (p) { p.classList.add('active'); setTimeout(() => p.style.opacity = '1', 50); }
                if (add) state.history.push(id);
                document.getElementById('back-btn').classList.toggle('visible', id !== 'intro-page' && id !== 'mode-page');
            }, 300);
        }

        // INTRO - UPDATED for image animation
        function playIntro() {
            const logo = document.getElementById('intro-logo');
            const title = document.getElementById('intro-title');
            const sub = document.getElementById('intro-subtitle');
            
            // Updated: Logo image fade-zoom animation
            setTimeout(() => { 
                logo.style.transition = 'all 1.2s cubic-bezier(0.4, 0, 0.2, 1)'; 
                logo.style.opacity = '1'; 
                logo.style.transform = 'scale(1)'; 
            }, 500);

            // Updated: Logo shrink and move left
            setTimeout(() => { 
                logo.style.transform = 'scale(0.6) translateX(-180px)'; 
            }, 2000);

            setTimeout(() => { title.style.transition = 'opacity 0.8s'; title.style.opacity = '1'; }, 2500);
            setTimeout(() => { sub.style.transition = 'opacity 0.8s'; sub.style.opacity = '1'; }, 2800);
            setTimeout(() => showPage('mode-page'), 4000);
        }

        // MODE
        function selectMode(mode) {
            state.mode = mode;
            if (mode === 'collaborative') {
                showPage('team-control-page');
                loadTeams();
            } else {
                const acc = localStorage.getItem('qt-personal');
                if (acc) showPage('login-page');
                else showCreateAccount();
            }
        }

        // TEAMS
        function loadTeams() {
            const teams = JSON.parse(localStorage.getItem('qt-teams') || '[]');
            const list = document.getElementById('teams-list');
            const container = document.getElementById('teams-container');
            if (teams.length) {
                list.classList.remove('hidden');
                container.innerHTML = teams.map((t, i) => `<div class="team-section"><div class="flex items-center justify-between"><div class="flex items-center gap-3 cursor-pointer" onclick="selectTeam(${i})"><div class="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold" style="background: var(--gradient-main);">${t.teamName[0]}</div><div><h4 class="font-semibold" style="color: var(--text-primary);">${t.teamName}</h4><p class="text-xs" style="color: var(--text-muted);">${t.members.length} members</p></div></div><button onclick="event.stopPropagation(); deleteTeam(${i})" class="p-1 rounded hover:bg-red-500/20"><svg class="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></button></div></div>`).join('');
            } else { list.classList.add('hidden'); }
        }

        function toggleTeamsList() { document.getElementById('teams-list').classList.toggle('hidden'); }

        function showCreateTeam() {
            state.creatingTeam = true;
            document.getElementById('team-title-field').classList.remove('hidden');
            document.getElementById('members-section').classList.remove('hidden');
            document.getElementById('account-title').textContent = 'Create Team';
            document.getElementById('account-subtitle').textContent = 'Set up team workspace';
            document.getElementById('team-title').value = '';
            document.getElementById('create-name').value = '';
            document.getElementById('create-password').value = '';
            teamMembers = [];
            document.getElementById('members-list').innerHTML = '';
            showPage('create-account-page');
        }

        function selectTeam(i) {
            const teams = JSON.parse(localStorage.getItem('qt-teams') || '[]');
            state.team = teams[i];
            const container = document.getElementById('member-select-list');
            container.innerHTML = state.team.members.map((m, idx) => `<div class="team-section cursor-pointer" onclick="loginMember(${idx})"><div class="flex items-center gap-3"><div class="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold" style="background: var(--gradient-main);">${m.name[0]}</div><div><h4 class="font-semibold" style="color: var(--popup-text);">${m.name}</h4><p class="text-xs" style="color: var(--popup-text-muted);">${m.isOwner ? 'Owner' : 'Member'}</p></div></div></div>`).join('');
            showPage('member-select-page');
        }

        function loginMember(i) {
            const pwd = prompt('Enter team password:');
            if (pwd !== state.team.password) { alert('Wrong password'); return; }
            state.user = state.team.members[i];
            state.tasks = state.team.tasks || [];
            state.logs = state.team.logs || [];
            setupCollab();
            showPage('collab-dashboard');
        }

        function deleteTeam(i) {
            if (!confirm('Delete this team?')) return;
            let teams = JSON.parse(localStorage.getItem('qt-teams') || '[]');
            teams.splice(i, 1);
            localStorage.setItem('qt-teams', JSON.stringify(teams));
            loadTeams();
        }

        // ACCOUNT
        function showCreateAccount() {
            document.getElementById('team-title-field').classList.add('hidden');
            document.getElementById('members-section').classList.add('hidden');
            document.getElementById('account-title').textContent = 'Create Account';
            document.getElementById('account-subtitle').textContent = 'Set up personal workspace';
            showPage('create-account-page');
        }

        function showLogin() { showPage('login-page'); }

        function addMember() {
            const input = document.getElementById('new-member');
            const name = input.value.trim();
            if (name && !teamMembers.includes(name)) {
                teamMembers.push(name);
                document.getElementById('members-list').innerHTML = teamMembers.map((m, i) => `<div class="flex items-center justify-between p-2 rounded" style="background: var(--popup-input-bg);"><span style="color: var(--popup-text);">${m}</span><button onclick="removeMember(${i})" class="text-red-400">&times;</button></div>`).join('');
                input.value = '';
            }
        }

        function removeMember(i) { teamMembers.splice(i, 1); addMember(); addMember(); }

        // FORMS
        function initForms() {
            document.getElementById('create-form').addEventListener('submit', handleCreate);
            document.getElementById('login-form').addEventListener('submit', handleLogin);
            document.getElementById('task-form').addEventListener('submit', handleTask);
            
            // UPDATED: Add change listener for task type dropdown
            document.getElementById('task-type').addEventListener('change', function() {
                state.taskType = this.value;
                updateSuggestions();
            });
        }

        function handleCreate(e) {
            e.preventDefault();
            const name = document.getElementById('create-name').value.trim();
            const pwd = document.getElementById('create-password').value;
            if (!name || !pwd) { showError('create-error', 'Fill all fields'); return; }
            if (state.mode === 'collaborative' && state.creatingTeam) {
                const tname = document.getElementById('team-title').value.trim();
                if (!tname) { showError('create-error', 'Enter team name'); return; }
                const team = { id: Date.now().toString(), teamName: tname, password: pwd, members: [{ name, isOwner: true }, ...teamMembers.map(m => ({ name: m, isOwner: false }))], tasks: [], logs: [] };
                let teams = JSON.parse(localStorage.getItem('qt-teams') || '[]');
                teams.push(team);
                localStorage.setItem('qt-teams', JSON.stringify(teams));
                state.team = team;
                state.user = team.members[0];
                state.tasks = [];
                state.logs = [];
                teamMembers = [];
                setupCollab();
                showPage('collab-dashboard');
            } else {
                const acc = { name, password: pwd, tasks: [], logs: [] };
                localStorage.setItem('qt-personal', JSON.stringify(acc));
                state.user = acc;
                state.tasks = [];
                state.logs = [];
                setupPersonal();
                showPage('personal-dashboard');
            }
        }

        function handleLogin(e) {
            e.preventDefault();
            const name = document.getElementById('login-name').value.trim();
            const pwd = document.getElementById('login-password').value;
            const acc = JSON.parse(localStorage.getItem('qt-personal'));
            if (!acc) { showError('login-error', 'No account found'); return; }
            if (acc.name === name && acc.password === pwd) {
                state.user = acc;
                state.tasks = acc.tasks || [];
                state.logs = acc.logs || [];
                setupPersonal();
                showPage('personal-dashboard');
            } else { showError('login-error', 'Invalid credentials'); }
        }

        function showError(id, msg) {
            const el = document.getElementById(id);
            el.textContent = msg;
            el.classList.remove('hidden');
            setTimeout(() => el.classList.add('hidden'), 3000);
        }

        // SETUP DASHBOARDS
        function setupPersonal() {
            const u = state.user;
            document.getElementById('profile-avatar-main').textContent = u.name[0].toUpperCase();
            document.getElementById('profile-avatar-panel').textContent = u.name[0].toUpperCase();
            document.getElementById('profile-name').textContent = u.name;
            updateGreeting();
            renderTasks('personal');
            updateStats();
            startReminderSystem();
        }

        function setupCollab() {
            const t = state.team;
            document.getElementById('team-name-display').textContent = t.teamName;
            document.getElementById('team-member-greeting').textContent = `Welcome, ${state.user.name}`;
            document.getElementById('team-avatars').innerHTML = t.members.map(m => `<div class="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold -ml-1 first:ml-0 border-2 cursor-pointer" style="background: var(--gradient-main); border-color: var(--bg-primary);" onclick="openMemberPanel('${m.name}')">${m.name[0]}</div>`).join('');
            renderTasks('collab');
            updateStats();
            startReminderSystem();
        }

        function updateGreeting() {
            const h = new Date().getHours();
            let g = 'Good evening';
            if (h < 12) g = 'Good morning';
            else if (h < 18) g = 'Good afternoon';
            document.getElementById('greeting-text').textContent = `${g}, ${state.user.name}`;
        }

        // REAL-TIME SUGGESTIONS
        function initRealTimeSuggestions() {
            const titleInput = document.getElementById('task-title');
            const deadlineInput = document.getElementById('task-deadline');
            const quadrantSelect = document.getElementById('task-quadrant');
            
            if (titleInput) titleInput.addEventListener('input', updateSuggestions);
            if (deadlineInput) deadlineInput.addEventListener('change', updateSuggestions);
            if (quadrantSelect) quadrantSelect.addEventListener('change', updateSuggestions);
        }

        function updateSuggestions() {
            const title = document.getElementById('task-title').value.toLowerCase();
            const deadline = document.getElementById('task-deadline').value;
            const type = state.taskType;
            const panel = document.getElementById('suggestion-panel');
            const text = document.getElementById('suggestion-text');
            const qPanel = document.getElementById('quadrant-suggestion-panel');
            const qText = document.getElementById('quadrant-suggestion-text');
            
            let suggestions = [];
            let quadrantSuggest = null;
            
            // Type-based suggestions
            const typeSuggestions = {
                education: 'Best completed before evening for better focus and retention.',
                work: 'Schedule during productive hours for optimal output.',
                medicine: 'Do not skip! Consider setting a daily reminder.',
                gym: 'Morning workouts boost metabolism and energy throughout the day.',
                personal: 'Personal tasks help maintain work-life balance.',
                parenting: 'Plan around your child\'s schedule for better family time.',
                finance: 'Handle financial tasks early in the month to avoid late fees.',
                shopping: 'Shopping before weekend avoids rush and saves time.',
                other: 'Consider categorizing this task for better insights.'
            };
            
            if (type && typeSuggestions[type]) {
                suggestions.push(typeSuggestions[type]);
            }
            
            // Deadline-based suggestions
            if (deadline) {
                const dl = new Date(deadline);
                const now = new Date();
                const hoursUntil = (dl - now) / (1000 * 60 * 60);
                
                if (hoursUntil < 0) {
                    suggestions.push('Warning: This deadline is in the past!');
                } else if (hoursUntil < 24) {
                    suggestions.push('This task is urgent - deadline within 24 hours!');
                    quadrantSuggest = 'q1';
                } else if (hoursUntil < 72) {
                    suggestions.push('Deadline approaching - consider prioritizing this task.');
                    quadrantSuggest = 'q2';
                }
            }
            
            // Title-based keywords
            const urgentKeywords = ['urgent', 'asap', 'emergency', 'critical', 'immediately'];
            const importantKeywords = ['important', 'priority', 'meeting', 'deadline', 'project'];
            
            if (urgentKeywords.some(k => title.includes(k))) {
                suggestions.unshift('Detected urgent keywords - consider Q1 quadrant.');
                quadrantSuggest = 'q1';
            } else if (importantKeywords.some(k => title.includes(k))) {
                suggestions.unshift('Detected important keywords - consider Q2 quadrant.');
                quadrantSuggest = 'q2';
            }
            
            // Medicine specific
            if (type === 'medicine') {
                quadrantSuggest = 'q1';
                suggestions.push('Medicine tasks are auto-suggested for Q1 (Urgent & Important).');
            }
            
            // Update suggestion panel
            if (suggestions.length > 0) {
                text.innerHTML = suggestions.map(s => `<span class="block mb-1">• ${s}</span>`).join('');
                panel.classList.remove('hidden');
            } else {
                panel.classList.add('hidden');
            }
            
            // Update quadrant suggestion
            if (quadrantSuggest) {
                const qNames = { q1: 'Urgent & Important', q2: 'Important Not Urgent', q3: 'Urgent Not Important', q4: 'Neither Urgent Nor Important' };
                state.suggestedQuadrant = quadrantSuggest;
                qText.innerHTML = `Based on your task details, we suggest: <strong>${qNames[quadrantSuggest]}</strong>`;
                qPanel.classList.remove('hidden');
            } else {
                qPanel.classList.add('hidden');
                state.suggestedQuadrant = null;
            }
        }

        function acceptQuadrantSuggestion() {
            if (state.suggestedQuadrant) {
                document.getElementById('task-quadrant').value = state.suggestedQuadrant;
                document.getElementById('quadrant-suggestion-panel').classList.add('hidden');
                highlightSuggestedQuadrant(state.suggestedQuadrant);
            }
        }

        function dismissQuadrantSuggestion() {
            document.getElementById('quadrant-suggestion-panel').classList.add('hidden');
            state.suggestedQuadrant = null;
        }

        function highlightSuggestedQuadrant(q) {
            const prefix = state.mode === 'collaborative' ? 't' : '';
            const el = document.getElementById(`quadrant-${prefix}${q}`);
            if (el) {
                el.classList.add('highlighted');
                setTimeout(() => el.classList.remove('highlighted'), 3000);
            }
        }

        // REMINDER SETTINGS
        function showReminderOptions() {
            document.getElementById('reminder-yes').classList.add('selected');
            document.getElementById('reminder-no').classList.remove('selected');
            document.getElementById('reminder-options').classList.remove('hidden');
            state.reminderEnabled = true;
        }

        function hideReminderOptions() {
            document.getElementById('reminder-yes').classList.remove('selected');
            document.getElementById('reminder-no').classList.add('selected');
            document.getElementById('reminder-options').classList.add('hidden');
            state.reminderEnabled = false;
            state.selectedReminder = 'none';
        }

        function selectReminder(val) {
            state.selectedReminder = val;
            document.querySelectorAll('#reminder-options .reminder-option').forEach(opt => opt.classList.remove('selected'));
            event.target.classList.add('selected');
            document.getElementById('task-reminder').value = val;
            
            const customInput = document.getElementById('custom-reminder-time');
            if (val === 'custom') {
                customInput.classList.remove('hidden');
            } else {
                customInput.classList.add('hidden');
            }
        }

        // TASKS
        function openTaskModal(q) {
            state.quadrant = q;
            document.getElementById('task-modal').classList.add('active');
            const qmap = { q1: 'q1', q2: 'q2', q3: 'q3', q4: 'q4', tq1: 'q1', tq2: 'q2', tq3: 'q3', tq4: 'q4' };
            document.getElementById('task-quadrant').value = qmap[q] || 'q1';
            const assignSection = document.getElementById('assign-members-section');
            const assignList = document.getElementById('assign-members-list');
            if (state.mode === 'collaborative' && state.team) {
                assignSection.classList.remove('hidden');
                assignList.innerHTML = state.team.members.map(m => `<label class="flex items-center gap-2 p-2 rounded cursor-pointer hover:bg-gray-100" style="background: var(--popup-input-bg);"><input type="checkbox" class="member-cb" value="${m.name}"><span style="color: var(--popup-text);">${m.name}</span></label>`).join('');
            } else { assignSection.classList.add('hidden'); }
            if (!state.editing) {
                document.getElementById('task-form').reset();
                state.taskType = '';
                state.reminderEnabled = false;
                state.selectedReminder = 'none';
                document.getElementById('suggestion-panel').classList.add('hidden');
                document.getElementById('quadrant-suggestion-panel').classList.add('hidden');
                hideReminderOptions();
            }
            document.getElementById('task-modal-title').textContent = state.editing ? 'Edit Task' : 'Create Task';
            document.getElementById('task-submit-btn').textContent = state.editing ? 'Save' : 'Create';
        }

        function closeTaskModal() {
            document.getElementById('task-modal').classList.remove('active');
            state.editing = null;
        }

        // REMOVED: selectTaskType function - now handled by dropdown change event

        function handleTask(e) {
            e.preventDefault();
            document.getElementById('task-modal').classList.remove('active');
            document.getElementById('loading-modal').classList.add('active');
            setTimeout(() => {
                const title = document.getElementById('task-title').value.trim();
                const project = document.getElementById('task-project').value.trim();
                const deadline = document.getElementById('task-deadline').value;
                const quadrant = document.getElementById('task-quadrant').value;
                const type = document.getElementById('task-type').value || 'other'; // UPDATED: Get from dropdown
                let reminder = 'none';
                
                if (state.reminderEnabled) {
                    if (state.selectedReminder === 'custom') {
                        reminder = document.getElementById('custom-reminder-time').value;
                    } else {
                        reminder = state.selectedReminder;
                    }
                }
                
                let assigned = [];
                if (state.mode === 'collaborative') {
                    document.querySelectorAll('.member-cb:checked').forEach(cb => assigned.push(cb.value));
                }
                
                if (state.editing) {
                    const idx = state.tasks.findIndex(t => t.id === state.editing.id);
                    if (idx !== -1) {
                        state.tasks[idx] = { ...state.tasks[idx], title, project, deadline, quadrant, type, reminder, assigned };
                        addLog(`Updated: ${title}`, 'update');
                    }
                } else {
                    const task = {
                        id: Date.now().toString(),
                        title, project, deadline, quadrant, type, reminder, assigned,
                        completedBy: [],
                        completed: false,
                        recurring: type === 'medicine',
                        created: new Date().toISOString()
                    };
                    state.tasks.push(task);
                    addLog(`Created: ${title}`, 'create');
                }
                save();
                document.getElementById('loading-modal').classList.remove('active');
                document.getElementById('success-modal').classList.add('active');
            }, 800);
        }

        function closeSuccessModal() {
            document.getElementById('success-modal').classList.remove('active');
            renderTasks(state.mode);
            updateStats();
            highlightQuadrant(state.quadrant);
            startReminderSystem();
        }

        function highlightQuadrant(q) {
            const prefix = state.mode === 'collaborative' ? 't' : '';
            const el = document.getElementById(`quadrant-${prefix}${q}`);
            if (el) {
                el.classList.add('highlighted');
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                setTimeout(() => el.classList.remove('highlighted'), 3000);
            }
        }

        function renderTasks(mode) {
            const prefix = mode === 'collaborative' ? 't' : '';
            ['q1', 'q2', 'q3', 'q4'].forEach(q => {
                const container = document.getElementById(`${prefix}${q}-tasks`);
                const count = document.getElementById(`${prefix}${q}-count`);
                const tasks = state.tasks.filter(t => t.quadrant === q && !t.completed);
                count.textContent = tasks.length;
                container.innerHTML = tasks.map((t, i) => taskCard(t, mode, i)).join('');
            });
        }

        function taskCard(t, mode, i) {
            const overdue = new Date(t.deadline) < new Date();
            const dl = new Date(t.deadline).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
            const tc = { education: '#3b82f6', work: '#f59e0b', personal: '#8b5cf6', parenting: '#ec4899', medicine: '#ef4444', gym: '#22c55e', finance: '#06b6d4', shopping: '#f97316', other: '#6b7280' };
            const badge = t.type ? `<span class="text-xs px-2 py-0.5 rounded-full" style="background: ${tc[t.type] || '#6b7280'}30; color: ${tc[t.type] || '#6b7280'};">${t.type}</span>` : '';
            const reminderBadge = t.reminder && t.reminder !== 'none' ? `<span class="text-xs px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-400">Reminder</span>` : '';
            
            let progress = '';
            if (mode === 'collab' && t.assigned && t.assigned.length > 1) {
                const done = t.completedBy ? t.completedBy.length : 0;
                const total = t.assigned.length;
                progress = `<div class="mt-2"><div class="flex justify-between text-xs mb-1"><span style="color: var(--text-muted);">Progress</span><span>${done}/${total}</span></div><div class="progress-bar"><div class="progress-bar-fill" style="width: ${(done/total)*100}%;"></div></div><div class="flex flex-wrap gap-1 mt-1">${t.assigned.map(m => `<span class="text-xs px-1 py-0.5 rounded ${t.completedBy?.includes(m) ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}">${m[0]}</span>`).join('')}</div></div>`;
            }
            
            return `<div class="task-card animate-slide-right" style="animation-delay: ${i * 0.08}s;" draggable="true" data-task-id="${t.id}" onclick="toggleTask(this)">
                <div class="flex items-center justify-between">
                    <div class="flex-1">
                        <div class="flex items-center gap-2 mb-1">${badge}${reminderBadge}</div>
                        <h4 class="font-semibold text-sm" style="color: var(--text-primary);">${escapeHtml(t.title)}</h4>
                        <p class="text-xs" style="color: var(--text-muted);">${escapeHtml(t.project || 'No project')}</p>
                    </div>
                    <svg class="w-4 h-4 transform transition-transform" style="color: var(--text-muted);" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
                </div>
                <div class="task-details">
                    <p class="text-xs mt-1 ${overdue ? 'text-red-400' : ''}" style="color: var(--text-muted);">Deadline: ${dl}</p>
                    ${progress}
                </div>
                <div class="task-actions">
                    <button onclick="event.stopPropagation(); completeTask('${t.id}')" class="p-1.5 rounded hover:bg-green-500/20 transition" title="Complete"><svg class="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg></button>
                    <button onclick="event.stopPropagation(); editTask('${t.id}')" class="p-1.5 rounded hover:bg-blue-500/20 transition" title="Edit"><svg class="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg></button>
                    <button onclick="event.stopPropagation(); deleteTask('${t.id}')" class="p-1.5 rounded hover:bg-red-500/20 transition" title="Delete"><svg class="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></button>
                </div>
            </div>`;
        }

        function toggleTask(el) {
            const expanded = el.classList.contains('expanded');
            document.querySelectorAll('.task-card.expanded').forEach(c => { c.classList.remove('expanded'); });
            if (!expanded) { el.classList.add('expanded'); }
        }

        function escapeHtml(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

        function completeTask(id) {
            const t = state.tasks.find(x => x.id === id);
            if (!t) return;
            if (state.mode === 'collaborative' && t.assigned && t.assigned.length > 1) {
                if (!t.completedBy) t.completedBy = [];
                if (!t.completedBy.includes(state.user.name)) {
                    t.completedBy.push(state.user.name);
                    addLog(`${state.user.name} completed: ${t.title}`, 'complete');
                }
                if (t.completedBy.length >= t.assigned.length) {
                    t.completed = true;
                    addLog(`All done: ${t.title}`, 'complete');
                }
            } else {
                t.completed = true;
                addLog(`Completed: ${t.title}`, 'complete');
            }
            save();
            renderTasks(state.mode);
            updateStats();
            showConfetti();
            playSound('success');
        }

        function showConfetti() {
            for (let i = 0; i < 40; i++) {
                const c = document.createElement('div');
                c.className = 'confetti';
                c.style.left = Math.random() * 100 + '%';
                c.style.background = COLORS[Math.floor(Math.random() * COLORS.length)];
                c.style.animationDelay = Math.random() * 0.5 + 's';
                c.style.borderRadius = Math.random() > 0.5 ? '50%' : '0';
                document.body.appendChild(c);
                setTimeout(() => c.remove(), 3000);
            }
        }

        function playSound(type) {
            try {
                const ctx = new (window.AudioContext || window.webkitAudioContext)();
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.connect(gain);
                gain.connect(ctx.destination);
                if (type === 'success') {
                    osc.frequency.setValueAtTime(523.25, ctx.currentTime);
                    osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1);
                    osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2);
                } else {
                    osc.frequency.setValueAtTime(440, ctx.currentTime);
                }
                gain.gain.setValueAtTime(0.3, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
                osc.start(ctx.currentTime);
                osc.stop(ctx.currentTime + 0.5);
            } catch(e) {}
        }

        function editTask(id) {
            const t = state.tasks.find(x => x.id === id);
            if (!t) return;
            state.editing = t;
            document.getElementById('task-title').value = t.title;
            document.getElementById('task-project').value = t.project || '';
            document.getElementById('task-deadline').value = t.deadline;
            document.getElementById('task-quadrant').value = t.quadrant;
            document.getElementById('task-type').value = t.type || 'other'; // UPDATED: Set dropdown value
            state.taskType = t.type || 'other'; // UPDATED: Update state
            if (t.reminder && t.reminder !== 'none') {
                showReminderOptions();
                selectReminder(t.reminder);
            }
            updateSuggestions(); // UPDATED: Trigger suggestions on edit
            openTaskModal(t.quadrant);
        }

        function deleteTask(id) {
            if (!confirm('Delete this task?')) return;
            const t = state.tasks.find(x => x.id === id);
            if (t) addLog(`Deleted: ${t.title}`, 'delete');
            state.tasks = state.tasks.filter(x => x.id !== id);
            save();
            renderTasks(state.mode);
            updateStats();
        }

        // DRAG AND DROP with Animations
        function initDragDrop() {
            document.addEventListener('dragstart', e => {
                if (e.target.classList.contains('task-card')) {
                    e.target.classList.add('dragging');
                    e.dataTransfer.setData('text', e.target.dataset.taskId);
                    e.dataTransfer.effectAllowed = 'move';
                }
            });

            document.addEventListener('dragend', e => {
                if (e.target.classList.contains('task-card')) {
                    e.target.classList.remove('dragging');
                }
                document.querySelectorAll('.quadrant').forEach(q => q.classList.remove('drag-over'));
            });

            document.addEventListener('dragover', e => {
                const q = e.target.closest('.quadrant');
                if (q) {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    q.classList.add('drag-over');
                }
            });

            document.addEventListener('dragleave', e => {
                const q = e.target.closest('.quadrant');
                if (q && !q.contains(e.relatedTarget)) {
                    q.classList.remove('drag-over');
                }
            });

            document.addEventListener('drop', e => {
                const q = e.target.closest('.quadrant');
                if (q) {
                    e.preventDefault();
                    q.classList.remove('drag-over');
                    const id = e.dataTransfer.getData('text');
                    const newQ = q.dataset.quadrant.replace('t', '');
                    const t = state.tasks.find(x => x.id === id);
                    const taskEl = document.querySelector(`[data-task-id="${id}"]`);
                    
                    if (t && taskEl) {
                        const oldQ = t.quadrant;
                        t.quadrant = newQ;
                        
                        const oldIndex = ['q1', 'q2', 'q3', 'q4'].indexOf(oldQ);
                        const newIndex = ['q1', 'q2', 'q3', 'q4'].indexOf(newQ);
                        const animClass = newIndex > oldIndex ? 'animate-slide-left' : 'animate-slide-right';
                        
                        taskEl.classList.add(animClass);
                        
                        addLog(`Moved: ${t.title}`, 'update');
                        save();
                        
                        setTimeout(() => {
                            renderTasks(state.mode);
                            updateStats();
                        }, 300);
                    }
                }
            });
        }

        function toggleQuadrant(id) {
            const content = document.getElementById(`${id}-tasks`);
            const header = content.previousElementSibling;
            const arrow = header.querySelector('svg');
            content.classList.toggle('collapsed');
            arrow.classList.toggle('rotate-180');
        }

        // STATS
        function updateStats() {
            const total = state.tasks.filter(t => !t.completed).length;
            const done = state.tasks.filter(t => t.completed).length;
            const pending = total;
            const prod = (total + done) > 0 ? Math.round((done / (total + done)) * 100) : 0;
            if (state.mode === 'personal') {
                document.getElementById('stat-total').textContent = total + done;
                document.getElementById('stat-completed').textContent = done;
                document.getElementById('stat-pending').textContent = pending;
                document.getElementById('stat-productivity').textContent = prod + '%';
            } else {
                document.getElementById('team-stat-total').textContent = total + done;
                document.getElementById('team-stat-completed').textContent = done;
                document.getElementById('team-stat-pending').textContent = pending;
                document.getElementById('team-stat-productivity').textContent = prod + '%';
            }
            const mot = document.getElementById('motivation-text');
            if (mot) mot.textContent = pending > 0 ? (prod >= 75 ? 'Great progress!' : prod >= 50 ? 'Halfway there!' : 'Keep going!') : 'All done!';
        }

        // REMINDER SYSTEM
        function startReminderSystem() {
            state.reminderIntervals.forEach(i => clearInterval(i));
            state.reminderIntervals = [];
            
            const interval = setInterval(() => {
                checkReminders();
                checkRecurringReminders();
            }, 30000);
            
            state.reminderIntervals.push(interval);
            checkReminders();
        }

        function checkReminders() {
            const now = new Date();
            state.tasks.forEach(task => {
                if (task.completed || !task.deadline || !task.reminder || task.reminder === 'none') return;
                
                const dl = new Date(task.deadline);
                let reminderTime;
                
                if (task.reminder === 'custom') {
                    reminderTime = new Date(task.reminder);
                } else {
                    const mins = parseInt(task.reminder);
                    reminderTime = new Date(dl.getTime() - mins * 60000);
                }
                
                const diff = (reminderTime - now) / 1000;
                if (diff > 0 && diff < 60) {
                    triggerReminder(task);
                }
            });
        }

        function checkRecurringReminders() {
            const now = new Date();
            const currentMins = now.getHours() * 60 + now.getMinutes();
            
            state.tasks.forEach(task => {
                if (!task.recurring || task.type !== 'medicine' || task.completed) return;
                
                const scheduleMins = { morning: 420, afternoon: 720, evening: 1080, night: 1260 };
                const targetMins = scheduleMins[task.medicineSchedule] || scheduleMins.morning;
                
                if (Math.abs(currentMins - targetMins) < 1) {
                    triggerReminder(task, true);
                }
            });
        }

        function triggerReminder(task, isRecurring = false) {
            const dl = new Date(task.deadline);
            document.getElementById('reminder-title').textContent = task.title;
            document.getElementById('reminder-message').textContent = isRecurring ? 'Time to take your medicine!' : 'Task deadline approaching!';
            document.getElementById('reminder-deadline').textContent = `Due: ${dl.toLocaleString()}`;
            document.getElementById('reminder-popup').classList.remove('hidden');
            playSound('reminder');
            
            if ('Notification' in window && Notification.permission === 'granted') {
                new Notification('QuadTask Reminder', { body: task.title });
            } else if ('Notification' in window && Notification.permission !== 'denied') {
                Notification.requestPermission();
            }
        }

        function snoozeReminder() {
            document.getElementById('reminder-popup').classList.add('hidden');
        }

        function dismissReminder() {
            document.getElementById('reminder-popup').classList.add('hidden');
        }

        // LOGS
        function addLog(msg, type) {
            state.logs.unshift({ id: Date.now().toString(), msg, type, user: state.user.name, time: new Date().toISOString() });
            const dot = state.mode === 'personal' ? 'personal-notification-dot' : 'team-notification-dot';
            document.getElementById(dot)?.classList.remove('hidden');
        }

        function openActivityPanel() {
            document.getElementById('activity-panel').classList.add('active');
            const container = document.getElementById('activity-list');
            if (!state.logs.length) {
                container.innerHTML = '<p class="text-center" style="color: var(--popup-text-muted);">No activity yet</p>';
                return;
            }
            container.innerHTML = state.logs.slice(0, 30).map(l => {
                const t = new Date(l.time).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                return `<div class="p-2 rounded" style="background: var(--popup-input-bg);"><p class="text-sm" style="color: var(--popup-text);">${l.msg}</p><p class="text-xs" style="color: var(--popup-text-muted);">${l.user} • ${t}</p></div>`;
            }).join('');
            const dot = state.mode === 'personal' ? 'personal-notification-dot' : 'team-notification-dot';
            document.getElementById(dot)?.classList.add('hidden');
        }

        function closeActivityPanel() { document.getElementById('activity-panel').classList.remove('active'); }

        // PROFILE
        function openProfilePanel() {
            document.getElementById('profile-panel').classList.add('active');
            showPeriod('today');
        }

        function showPeriod(period) {
            ['today', 'week', 'month'].forEach(p => {
                const btn = document.getElementById(`btn-${p}`);
                btn.classList.toggle('btn-primary', p === period);
                btn.classList.toggle('btn-secondary', p !== period);
            });
            
            const now = new Date();
            let startDate;
            if (period === 'today') startDate = new Date(now.setHours(0,0,0,0));
            else if (period === 'week') startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            else startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            
            const periodTasks = state.tasks.filter(t => new Date(t.created) >= startDate);
            const total = periodTasks.length;
            const done = periodTasks.filter(t => t.completed).length;
            const pending = total - done;
            
            document.getElementById('perf-total').textContent = total;
            document.getElementById('perf-completed').textContent = done;
            document.getElementById('perf-pending').textContent = pending;
            
            renderPerformanceChart(total, done, pending);
            renderQuadrantPerformance();
        }

        function renderPerformanceChart(total, done, pending) {
            const container = document.getElementById('performance-chart');
            const max = Math.max(total, 1);
            container.innerHTML = `
                <div class="flex items-end justify-center gap-6 h-32">
                    <div class="text-center">
                        <div class="w-12 chart-bar animate-bar" style="height: ${(total/max)*100}px; background: var(--gradient-main);"></div>
                        <p class="text-xs mt-1">Total</p>
                        <p class="font-bold">${total}</p>
                    </div>
                    <div class="text-center">
                        <div class="w-12 chart-bar animate-bar" style="height: ${(done/max)*100}px; background: #06b6d4; animation-delay: 0.1s;"></div>
                        <p class="text-xs mt-1">Done</p>
                        <p class="font-bold">${done}</p>
                    </div>
                    <div class="text-center">
                        <div class="w-12 chart-bar animate-bar" style="height: ${(pending/max)*100}px; background: #ec4899; animation-delay: 0.2s;"></div>
                        <p class="text-xs mt-1">Pending</p>
                        <p class="font-bold">${pending}</p>
                    </div>
                </div>`;
        }

        function renderQuadrantPerformance() {
            const container = document.getElementById('quadrant-performance');
            const qNames = { q1: 'Urgent & Important', q2: 'Important Not Urgent', q3: 'Urgent Not Important', q4: 'Neither' };
            const qColors = { q1: '#ef4444', q2: '#3b82f6', q3: '#f59e0b', q4: '#22c55e' };
            
            container.innerHTML = ['q1', 'q2', 'q3', 'q4'].map(q => {
                const qTasks = state.tasks.filter(t => t.quadrant === q);
                const total = qTasks.length;
                const done = qTasks.filter(t => t.completed).length;
                const pct = total > 0 ? Math.round((done/total)*100) : 0;
                return `
                    <div class="flex items-center gap-2">
                        <span class="text-xs w-8 h-8 rounded flex items-center justify-center" style="background: ${qColors[q]}20; color: ${qColors[q]};">${q.replace('q','Q')}</span>
                        <div class="flex-1">
                            <div class="progress-bar">
                                <div class="progress-bar-fill" style="width: ${pct}%; background: ${qColors[q]};"></div>
                            </div>
                        </div>
                        <span class="text-xs font-medium">${done}/${total}</span>
                    </div>`;
            }).join('');
        }

        function closeProfilePanel() { document.getElementById('profile-panel').classList.remove('active'); }

        function openMemberPanel(name) {
            alert(`Member: ${name}\nPerformance stats coming soon!`);
        }

        // SAVE
        function save() {
            if (state.mode === 'personal') {
                state.user.tasks = state.tasks;
                state.user.logs = state.logs;
                localStorage.setItem('qt-personal', JSON.stringify(state.user));
            } else {
                state.team.tasks = state.tasks;
                state.team.logs = state.logs;
                let teams = JSON.parse(localStorage.getItem('qt-teams') || '[]');
                const idx = teams.findIndex(t => t.id === state.team.id);
                if (idx !== -1) { teams[idx] = state.team; localStorage.setItem('qt-teams', JSON.stringify(teams)); }
            }
        }

        function deleteAccount() {
            if (state.mode === 'personal') localStorage.removeItem('qt-personal');
            else {
                let teams = JSON.parse(localStorage.getItem('qt-teams') || '[]');
                teams = teams.filter(t => t.id !== state.team.id);
                localStorage.setItem('qt-teams', JSON.stringify(teams));
            }
            closeProfilePanel();
            showPage('mode-page');
        }

        function logout() {
            state.user = null;
            state.team = null;
            state.tasks = [];
            state.logs = [];
            state.editing = null;
            state.reminderIntervals.forEach(i => clearInterval(i));
            if (state.mode === 'collaborative') { showPage('team-control-page'); loadTeams(); }
            else showPage('mode-page');
        }
